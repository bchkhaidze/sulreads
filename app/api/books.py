from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.core.dependencies import get_current_admin_user, get_current_active_user
from app.crud import crud_book, crud_author, crud_publisher
from app.schemas.schemas import Book, BookCreate, BookUpdate, BookSummary, BookSearchResult
from app.services.elasticsearch_service import elasticsearch_service
import os
import uuid
import io
from PIL import Image

router = APIRouter()


@router.get("/", response_model=List[BookSummary])
def get_books(
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db)
):
    """Get all books with pagination"""
    books = crud_book.get_books(db, skip=skip, limit=limit)
    return books


@router.get("/search", response_model=BookSearchResult)
def search_books(
    q: Optional[str] = Query(None, description="Search query"),
    author: Optional[str] = Query(None, description="Author name"),
    genre: Optional[str] = Query(None, description="Genre name"),
    publisher: Optional[str] = Query(None, description="Publisher name"),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(20, ge=1, le=100, description="Items per page"),
    db: Session = Depends(get_db)
):
    """Search books using ElasticSearch or database fallback"""
    
    # Try ElasticSearch first
    if elasticsearch_service.is_available():
        result = elasticsearch_service.search_books(
            query=q,
            author=author,
            genre=genre,
            publisher=publisher,
            page=page,
            per_page=per_page
        )
        
        # Convert ElasticSearch results to database objects
        if result["books"]:
            book_ids = [book["id"] for book in result["books"]]
            books = []
            for book_id in book_ids:
                book = crud_book.get_book(db, book_id)
                if book:
                    books.append(book)
            
            return BookSearchResult(
                books=books,
                total=result["total"],
                page=page,
                per_page=per_page
            )
    
    # Fallback to database search
    skip = (page - 1) * per_page
    books = crud_book.search_books_db(
        db,
        query=q,
        skip=skip,
        limit=per_page
    )
    
    total = crud_book.get_books_count(db)
    
    return BookSearchResult(
        books=books,
        total=total,
        page=page,
        per_page=per_page
    )


@router.get("/{book_id}", response_model=Book)
def get_book(book_id: int, db: Session = Depends(get_db)):
    """Get a specific book by ID"""
    book = crud_book.get_book(db, book_id=book_id)
    if book is None:
        raise HTTPException(status_code=404, detail="Book not found")
    return book


@router.post("/", response_model=Book)
def create_book(
    book: BookCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    """Create a new book (admin only)"""
    
    # Verify that author, publisher, and genre exist
    if not crud_author.get_author(db, book.author_id):
        raise HTTPException(status_code=400, detail="Author not found")
    
    from app.crud import crud_genre
    if not crud_genre.get_genre(db, book.genre_id):
        raise HTTPException(status_code=400, detail="Genre not found")
    
    if not crud_publisher.get_publisher(db, book.publisher_id):
        raise HTTPException(status_code=400, detail="Publisher not found")
    
    db_book = crud_book.create_book(db=db, book=book)
    
    # Index in ElasticSearch
    elasticsearch_service.index_book(db_book)
    
    return db_book


@router.put("/{book_id}", response_model=Book)
def update_book(
    book_id: int,
    book_update: BookUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    """Update a book (admin only)"""
    db_book = crud_book.get_book(db, book_id=book_id)
    if db_book is None:
        raise HTTPException(status_code=404, detail="Book not found")
    
    updated_book = crud_book.update_book(db=db, db_book=db_book, book_update=book_update)
    
    # Update in ElasticSearch
    elasticsearch_service.index_book(updated_book)
    
    return updated_book


@router.delete("/{book_id}")
def delete_book(
    book_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    """Delete a book (admin only)"""
    if not crud_book.delete_book(db, book_id=book_id):
        raise HTTPException(status_code=404, detail="Book not found")
    
    # Remove from ElasticSearch
    elasticsearch_service.delete_book(book_id)
    
    return {"message": "Book deleted successfully"}


@router.post("/upload-cover/{book_id}")
async def upload_book_cover(
    book_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    """Upload cover image for a book (admin only)"""
    
    # Verify book exists
    book = crud_book.get_book(db, book_id=book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    
    # Validate file type
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    # Generate unique filename
    file_extension = file.filename.split(".")[-1] if "." in file.filename else "jpg"
    filename = f"{uuid.uuid4()}.{file_extension}"
    file_path = f"uploads/covers/{filename}"
    
    # Save file
    os.makedirs("uploads/covers", exist_ok=True)
    
    try:
        # Read and process image
        contents = await file.read()
        
        # Optional: Resize image using PIL
        with Image.open(io.BytesIO(contents)) as img:
            # Resize to standard cover size
            img.thumbnail((400, 600), Image.Resampling.LANCZOS)
            img.save(file_path, optimize=True, quality=85)
        
        # Update book with cover image path
        book_update = BookUpdate(cover_image=file_path)
        updated_book = crud_book.update_book(db=db, db_book=book, book_update=book_update)
        
        # Update in ElasticSearch
        elasticsearch_service.index_book(updated_book)
        
        return {"filename": filename, "path": file_path}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to upload image: {str(e)}")


@router.get("/low-stock/", response_model=List[BookSummary])
def get_low_stock_books(
    threshold: int = Query(10, description="Stock threshold"),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    """Get books with low stock (admin only)"""
    return crud_book.get_low_stock_books(db, threshold=threshold)


@router.get("/genres/")
async def get_genres(db: Session = Depends(get_db)):
    """Get all genres for filtering"""
    from app.crud import crud_genre
    genres = crud_genre.get_genres(db)
    return genres


@router.get("/authors/")
async def get_authors(db: Session = Depends(get_db)):
    """Get all authors for filtering"""
    from app.crud import crud_author
    authors = crud_author.get_authors(db)
    return authors


@router.get("/publishers/")
async def get_publishers(db: Session = Depends(get_db)):
    """Get all publishers for filtering"""
    from app.crud import crud_publisher
    publishers = crud_publisher.get_publishers(db)
    return publishers
