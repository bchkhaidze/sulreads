from sqlalchemy.orm import Session, joinedload
from sqlalchemy import and_, or_, text
from app.models.models import Book, Author, Publisher, Genre
from app.schemas.schemas import BookCreate, BookUpdate
from typing import List, Optional


def get_book(db: Session, book_id: int) -> Optional[Book]:
    return db.query(Book).options(
        joinedload(Book.author),
        joinedload(Book.publisher),
        joinedload(Book.genre)
    ).filter(Book.id == book_id).first()


def get_books(db: Session, skip: int = 0, limit: int = 20) -> List[Book]:
    return db.query(Book).options(
        joinedload(Book.author),
        joinedload(Book.publisher),
        joinedload(Book.genre)
    ).offset(skip).limit(limit).all()


def get_books_count(db: Session) -> int:
    return db.query(Book).count()


def create_book(db: Session, book: BookCreate) -> Book:
    db_book = Book(**book.dict())
    db.add(db_book)
    db.commit()
    db.refresh(db_book)
    return get_book(db, db_book.id)


def update_book(db: Session, db_book: Book, book_update: BookUpdate) -> Book:
    update_data = book_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_book, field, value)
    
    db.commit()
    db.refresh(db_book)
    return get_book(db, db_book.id)


def delete_book(db: Session, book_id: int) -> bool:
    book = db.query(Book).filter(Book.id == book_id).first()
    if book:
        try:
            # Use raw SQL to delete related records to avoid SQLAlchemy session issues
            # Delete cart items
            db.execute(text("DELETE FROM cart_items WHERE book_id = :book_id"), {"book_id": book_id})
            
            # Delete order items
            db.execute(text("DELETE FROM order_items WHERE book_id = :book_id"), {"book_id": book_id})
            
            # Delete reviews
            db.execute(text("DELETE FROM reviews WHERE book_id = :book_id"), {"book_id": book_id})
            
            # Finally delete the book
            db.delete(book)
            db.commit()
            return True
        except Exception as e:
            db.rollback()
            print(f"Error deleting book {book_id}: {e}")
            return False
    return False


def search_books_db(
    db: Session, 
    query: str = None, 
    author_id: int = None,
    genre_id: int = None,
    publisher_id: int = None,
    skip: int = 0, 
    limit: int = 20
) -> List[Book]:
    """Search books in database (fallback when ElasticSearch is not available)"""
    db_query = db.query(Book).options(
        joinedload(Book.author),
        joinedload(Book.publisher),
        joinedload(Book.genre)
    )
    
    conditions = []
    
    if query:
        search_conditions = [
            Book.title.ilike(f"%{query}%"),
            Book.description.ilike(f"%{query}%"),
            Book.isbn.ilike(f"%{query}%")
        ]
        conditions.append(or_(*search_conditions))
    
    if author_id:
        conditions.append(Book.author_id == author_id)
    
    if genre_id:
        conditions.append(Book.genre_id == genre_id)
        
    if publisher_id:
        conditions.append(Book.publisher_id == publisher_id)
    
    if conditions:
        db_query = db_query.filter(and_(*conditions))
    
    return db_query.offset(skip).limit(limit).all()


def get_low_stock_books(db: Session, threshold: int = 10) -> List[Book]:
    """Get books with low stock for admin dashboard"""
    return db.query(Book).options(
        joinedload(Book.author),
        joinedload(Book.genre)
    ).filter(Book.quantity <= threshold).all()


def update_book_stock(db: Session, book_id: int, quantity_change: int) -> Optional[Book]:
    """Update book stock quantity"""
    book = db.query(Book).filter(Book.id == book_id).first()
    if book and book.quantity + quantity_change >= 0:
        book.quantity += quantity_change
        db.commit()
        db.refresh(book)
        return book
    return None
