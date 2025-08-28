from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
import pandas as pd
import json
import io
import logging
import sys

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

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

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


# Test endpoint
@router.get("/test")
def test_endpoint():
    return {"message": "Admin router is working"}

# Test file upload endpoint
@router.post("/test-upload")
async def test_upload(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        return {
            "filename": file.filename,
            "content_length": len(contents),
            "content_type": type(contents).__name__,
            "content_preview": str(contents[:200]),
            "file_size": file.size if hasattr(file, 'size') else 'Unknown'
        }
    except Exception as e:
        return {
            "error": str(e),
            "error_type": type(e).__name__
        }

# Bulk upload
@router.post("/books/bulk-upload", 
    summary="Bulk upload books from CSV or JSON file",
    description="""
    Upload multiple books at once using a CSV or JSON file.
    
    ## File Formats
    
    ### CSV Format
    Expected columns: title, author_name, publisher_name, genre_name, price, quantity, description, isbn
    
    Example CSV:
    ```csv
    title,author_name,publisher_name,genre_name,price,quantity,description,isbn
    The Great Gatsby,F. Scott Fitzgerald,Scribner,Fiction,19.99,10,A classic American novel,978-0743273565
    To Kill a Mockingbird,Harper Lee,Grand Central,Fiction,15.99,5,A powerful story of racial injustice,978-0446310789
    ```
    
    ### JSON Format
    Either an array of book objects or an object with a "books" key containing an array.
    
    Example JSON (array):
    ```json
    [
        {
            "title": "The Great Gatsby",
            "author_name": "F. Scott Fitzgerald",
            "publisher_name": "Scribner",
            "genre_name": "Fiction",
            "price": 19.99,
            "quantity": 10,
            "description": "A classic American novel",
            "isbn": "978-0743273565"
        }
    ]
    ```
    
    Example JSON (nested):
    ```json
    {
        "books": [
            {
                "title": "The Great Gatsby",
                "author_name": "F. Scott Fitzgerald",
                "publisher_name": "Scribner",
                "genre_name": "Fiction",
                "price": 19.99,
                "quantity": 10,
                "description": "A classic American novel",
                "isbn": "978-0743273565"
            }
        ]
    }
    ```
    
    ## Required Fields
    - title: Book title
    - author_name: Author name (will be created if doesn't exist)
    - publisher_name: Publisher name (will be created if doesn't exist)
    - genre_name: Genre name (will be created if doesn't exist)
    - price: Book price (numeric)
    
    ## Optional Fields
    - quantity: Stock quantity (default: 0)
    - description: Book description
    - isbn: ISBN number
    
    ## Response
    Returns a summary of the upload process including:
    - Number of books successfully created
    - Number of errors encountered
    - List of error messages (if any)
    """,
    response_description="Upload summary with success and error counts",
    responses={
        200: {
            "description": "Upload completed successfully",
            "content": {
                "application/json": {
                    "example": {
                        "message": "Successfully created 5 books",
                        "created_count": 5,
                        "error_count": 0,
                        "errors": []
                    }
                }
            }
        },
        400: {
            "description": "Invalid file format or data",
            "content": {
                "application/json": {
                    "example": {
                        "detail": "File must be CSV or JSON"
                    }
                }
            }
        },
        401: {
            "description": "Unauthorized - Admin access required"
        }
    }
)
async def bulk_upload_books(
    file: UploadFile = File(..., description="CSV or JSON file containing book data"),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    
    print("=== FUNCTION CALLED ===", flush=True)
    print(f"Function: bulk_upload_books", flush=True)
    print(f"File: {file.filename if file else 'No file'}", flush=True)
    print(f"File size: {file.size if hasattr(file, 'size') else 'Unknown'}", flush=True)
    
    logger.info("=== BULK UPLOAD START ===")
    logger.info(f"File: {file.filename}")
    logger.info(f"File size: {file.size if hasattr(file, 'size') else 'Unknown'}")
    
    if not file.filename.endswith(('.csv', '.json')):
        raise HTTPException(status_code=400, detail="File must be CSV or JSON")
    
    try:
        print("=== BULK UPLOAD FUNCTION START ===")
        print(f"File name: {file.filename}")
        print(f"File size: {file.size if hasattr(file, 'size') else 'Unknown'}")
        
        try:
            contents = await file.read()
            print(f"File contents length: {len(contents)}")
            print(f"File contents type: {type(contents)}")
            print(f"File contents preview: {contents[:200]}...")
            print(f"File name: {file.filename}")
        except Exception as e:
            print(f"Error reading file: {str(e)}")
            print(f"Error type: {type(e)}")
            import traceback
            print(f"Traceback: {traceback.format_exc()}")
            raise HTTPException(status_code=400, detail=f"Error reading file: {str(e)}")
        
        debug_info = []
        debug_info.append(f"File type: {file.filename}")
        debug_info.append(f"File size: {len(contents)} bytes")
        
        if file.filename.endswith('.csv'):
            # Parse CSV
            debug_info.append("=== PARSING CSV FILE ===")
            df = pd.read_csv(io.StringIO(contents.decode('utf-8')))
            books_data = df.to_dict('records')
            debug_info.append(f"CSV parsed, got {len(books_data)} records")
        else:
            # Parse JSON
            debug_info.append("=== PARSING JSON FILE ===")
            
            try:
                # First, let's see what we're actually getting
                debug_info.append(f"Contents type: {type(contents)}")
                debug_info.append(f"Contents length: {len(contents)}")
                debug_info.append(f"Contents preview: {contents[:500]}")
                
                # Try to decode
                decoded_contents = contents.decode('utf-8')
                debug_info.append(f"Decoded contents preview: {decoded_contents[:500]}")
                
                # Try to parse JSON
                json_data = json.loads(decoded_contents)
                debug_info.append(f"JSON data type: {type(json_data)}")
                debug_info.append(f"JSON data keys: {list(json_data.keys()) if isinstance(json_data, dict) else 'Not a dict'}")
                
                if isinstance(json_data, dict):
                    if 'books' in json_data:
                        books_data = json_data['books']
                        debug_info.append(f"Nested structure found: {len(books_data)} books")
                        debug_info.append(f"First book type: {type(books_data[0]) if books_data else 'No books'}")
                        debug_info.append(f"First book: {books_data[0] if books_data else 'No books'}")
                    else:
                        debug_info.append("No 'books' key found in JSON")
                        raise HTTPException(status_code=400, detail="Invalid JSON format. Expected object with 'books' key")
                elif isinstance(json_data, list):
                    books_data = json_data
                    debug_info.append(f"Direct array found: {len(books_data)} books")
                    debug_info.append(f"First book type: {type(books_data[0]) if books_data else 'No books'}")
                    debug_info.append(f"First book: {books_data[0] if books_data else 'No books'}")
                else:
                    debug_info.append(f"Unexpected JSON structure: {type(json_data)}")
                    raise HTTPException(status_code=400, detail="Invalid JSON format. Expected array of books or object with 'books' key")
                    
            except json.JSONDecodeError as e:
                debug_info.append(f"JSON decode error: {str(e)}")
                return {
                    "message": "JSON parsing debug info",
                    "debug_info": debug_info,
                    "error": f"Invalid JSON format: {str(e)}"
                }
            except Exception as e:
                debug_info.append(f"Unexpected error: {str(e)}")
                debug_info.append(f"Error type: {type(e)}")
                import traceback
                debug_info.append(f"Traceback: {traceback.format_exc()}")
                return {
                    "message": "JSON parsing debug info",
                    "debug_info": debug_info,
                    "error": f"Error parsing JSON: {str(e)}"
                }
            
            # Add more debugging info
            debug_info.append(f"Final books_data type: {type(books_data)}")
            debug_info.append(f"Final books_data length: {len(books_data) if books_data else 0}")
            if books_data and len(books_data) > 0:
                debug_info.append(f"First book_data type: {type(books_data[0])}")
                debug_info.append(f"First book_data: {books_data[0]}")
            
            # Return debug info for now
            return {
                "message": "JSON parsing debug info",
                "debug_info": debug_info,
                "parsed_count": len(books_data) if 'books_data' in locals() else 0,
                "books_data_sample": books_data[:2] if 'books_data' in locals() and books_data else []
            }
        
        # Add debug info for CSV processing too
        debug_info.append(f"Final books_data type: {type(books_data)}")
        debug_info.append(f"Final books_data length: {len(books_data) if books_data else 0}")
        if books_data and len(books_data) > 0:
            debug_info.append(f"First book_data type: {type(books_data[0])}")
            debug_info.append(f"First book_data: {books_data[0]}")
        
        # Return debug info for now
        return {
            "message": "File parsing debug info",
            "debug_info": debug_info,
            "parsed_count": len(books_data) if 'books_data' in locals() else 0,
            "books_data_sample": books_data[:2] if 'books_data' in locals() and books_data else []
        }
        
        # If we get here, it means we're processing files normally
        # For now, we return debug info above
        
        created_books = []
        errors = []
        
        logger.info(f"Processing {len(books_data)} books...")
        for idx, book_data in enumerate(books_data):
            logger.info(f"Processing book {idx + 1}")
            logger.info(f"Book data type: {type(book_data)}")
            logger.info(f"Book data: {book_data}")
            
            # Check if book_data is actually a dictionary
            if not isinstance(book_data, dict):
                logger.error(f"Book data is not a dictionary! Type: {type(book_data)}, Value: {book_data}")
                errors.append(f"Row {idx + 1}: Invalid data type - expected dictionary, got {type(book_data).__name__}")
                continue
                
            try:
                # Validate required fields
                required_fields = ['title', 'author_name', 'publisher_name', 'genre_name', 'price']
                for field in required_fields:
                    if field not in book_data:
                        raise ValueError(f"Missing required field: {field}")
                    if field == 'price':
                        # Price must be a valid number
                        if book_data[field] is None or book_data[field] == '':
                            raise ValueError(f"Missing required field: {field}")
                    else:
                        # Other required fields must not be empty strings
                        if not book_data[field] or str(book_data[field]).strip() == '':
                            raise ValueError(f"Missing required field: {field}")
                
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
                
                # Validate and convert price
                try:
                    price = float(book_data['price'])
                except (ValueError, TypeError):
                    raise ValueError(f"Invalid price value: {book_data['price']}")
                
                # Validate and convert quantity
                try:
                    quantity = int(book_data.get('quantity', 0))
                except (ValueError, TypeError):
                    quantity = 0
                
                # Create book
                book_create = BookCreate(
                    title=book_data['title'],
                    author_id=author.id,
                    publisher_id=publisher.id,
                    genre_id=genre.id,
                    price=price,
                    quantity=quantity,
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
