from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
import pandas as pd
import json
import io

from app.core.database import get_db
from app.core.dependencies import get_current_admin_user
from app.crud import crud_author, crud_publisher, crud_genre, crud_book, crud_user
from app.schemas.schemas import (
    Author, AuthorCreate, AuthorUpdate,
    Publisher, PublisherCreate, PublisherUpdate,
    Genre, GenreCreate, GenreUpdate,
    User, BookCreate
)
from app.services.elasticsearch_service import elasticsearch_service

router = APIRouter()

# Author management
@router.get("/authors/", response_model=List[Author])
def get_authors(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    return crud_author.get_authors(db, skip=skip, limit=limit)


@router.post("/authors/", response_model=Author)
def create_author(
    author: AuthorCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    # Check if author already exists
    if crud_author.get_author_by_name(db, author.name):
        raise HTTPException(status_code=400, detail="Author already exists")
    return crud_author.create_author(db=db, author=author)


@router.put("/authors/{author_id}", response_model=Author)
def update_author(
    author_id: int,
    author_update: AuthorUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    db_author = crud_author.get_author(db, author_id=author_id)
    if db_author is None:
        raise HTTPException(status_code=404, detail="Author not found")
    return crud_author.update_author(db=db, db_author=db_author, author_update=author_update)


# Publisher management
@router.get("/publishers/", response_model=List[Publisher])
def get_publishers(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    return crud_publisher.get_publishers(db, skip=skip, limit=limit)


@router.post("/publishers/", response_model=Publisher)
def create_publisher(
    publisher: PublisherCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    if crud_publisher.get_publisher_by_name(db, publisher.name):
        raise HTTPException(status_code=400, detail="Publisher already exists")
    return crud_publisher.create_publisher(db=db, publisher=publisher)


# Genre management
@router.get("/genres/", response_model=List[Genre])
def get_genres(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    return crud_genre.get_genres(db, skip=skip, limit=limit)


@router.post("/genres/", response_model=Genre)
def create_genre(
    genre: GenreCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    if crud_genre.get_genre_by_name(db, genre.name):
        raise HTTPException(status_code=400, detail="Genre already exists")
    return crud_genre.create_genre(db=db, genre=genre)


# User management
@router.get("/users/", response_model=List[User])
def get_users(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    return crud_user.get_users(db, skip=skip, limit=limit)


@router.put("/users/{user_id}/make-admin")
def make_user_admin(
    user_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    user = crud_user.make_admin(db, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": f"User {user.username} is now an admin"}


# Bulk upload
@router.post("/books/bulk-upload")
async def bulk_upload_books(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    """
    Bulk upload books from CSV or JSON file
    Expected CSV columns: title, author_name, publisher_name, genre_name, price, quantity, description, isbn
    """
    
    if not file.filename.endswith(('.csv', '.json')):
        raise HTTPException(status_code=400, detail="File must be CSV or JSON")
    
    try:
        contents = await file.read()
        
        if file.filename.endswith('.csv'):
            # Parse CSV
            df = pd.read_csv(io.StringIO(contents.decode('utf-8')))
            books_data = df.to_dict('records')
        else:
            # Parse JSON
            books_data = json.loads(contents.decode('utf-8'))
        
        created_books = []
        errors = []
        
        for idx, book_data in enumerate(books_data):
            try:
                # Get or create author
                author = crud_author.get_author_by_name(db, book_data['author_name'])
                if not author:
                    author = crud_author.create_author(db, AuthorCreate(name=book_data['author_name']))
                
                # Get or create publisher
                publisher = crud_publisher.get_publisher_by_name(db, book_data['publisher_name'])
                if not publisher:
                    publisher = crud_publisher.create_publisher(db, PublisherCreate(name=book_data['publisher_name']))
                
                # Get or create genre
                genre = crud_genre.get_genre_by_name(db, book_data['genre_name'])
                if not genre:
                    genre = crud_genre.create_genre(db, GenreCreate(name=book_data['genre_name']))
                
                # Create book
                book_create = BookCreate(
                    title=book_data['title'],
                    author_id=author.id,
                    publisher_id=publisher.id,
                    genre_id=genre.id,
                    price=float(book_data['price']),
                    quantity=int(book_data.get('quantity', 0)),
                    description=book_data.get('description', ''),
                    isbn=book_data.get('isbn', '')
                )
                
                book = crud_book.create_book(db, book_create)
                created_books.append(book)
                
                # Index in ElasticSearch
                elasticsearch_service.index_book(book)
                
            except Exception as e:
                errors.append(f"Row {idx + 1}: {str(e)}")
        
        return {
            "message": f"Successfully created {len(created_books)} books",
            "created_count": len(created_books),
            "error_count": len(errors),
            "errors": errors[:10]  # Return first 10 errors
        }
        
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to process file: {str(e)}")


# Analytics endpoints
@router.get("/analytics/overview")
def get_analytics_overview(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    """Get basic analytics overview"""
    
    total_books = crud_book.get_books_count(db)
    total_users = len(crud_user.get_users(db, limit=10000))
    low_stock_books = len(crud_book.get_low_stock_books(db, threshold=10))
    
    return {
        "total_books": total_books,
        "total_users": total_users,
        "low_stock_books": low_stock_books,
        "elasticsearch_status": elasticsearch_service.is_available()
    }
