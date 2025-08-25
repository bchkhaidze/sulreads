from sqlalchemy.orm import Session, joinedload
from app.models.models import Review, User, Book
from app.schemas.schemas import ReviewCreate, ReviewUpdate
from typing import List, Optional


def get_review(db: Session, review_id: int) -> Optional[Review]:
    return db.query(Review).options(
        joinedload(Review.user),
        joinedload(Review.book)
    ).filter(Review.id == review_id).first()


def get_book_reviews(db: Session, book_id: int, skip: int = 0, limit: int = 20) -> List[Review]:
    return db.query(Review).options(
        joinedload(Review.user)
    ).filter(Review.book_id == book_id).offset(skip).limit(limit).all()


def get_user_reviews(db: Session, user_id: int, skip: int = 0, limit: int = 20) -> List[Review]:
    return db.query(Review).options(
        joinedload(Review.book)
    ).filter(Review.user_id == user_id).offset(skip).limit(limit).all()


def get_user_review_for_book(db: Session, user_id: int, book_id: int) -> Optional[Review]:
    return db.query(Review).filter(
        Review.user_id == user_id,
        Review.book_id == book_id
    ).first()


def create_review(db: Session, user_id: int, review: ReviewCreate) -> Review:
    # Check if user already reviewed this book
    existing_review = get_user_review_for_book(db, user_id, review.book_id)
    if existing_review:
        raise ValueError("User has already reviewed this book")
    
    db_review = Review(
        user_id=user_id,
        book_id=review.book_id,
        rating=review.rating,
        comment=review.comment
    )
    db.add(db_review)
    db.commit()
    db.refresh(db_review)
    return get_review(db, db_review.id)


def update_review(db: Session, db_review: Review, review_update: ReviewUpdate) -> Review:
    update_data = review_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_review, field, value)
    
    db.commit()
    db.refresh(db_review)
    return get_review(db, db_review.id)


def delete_review(db: Session, review_id: int) -> bool:
    review = db.query(Review).filter(Review.id == review_id).first()
    if review:
        db.delete(review)
        db.commit()
        return True
    return False


def get_book_average_rating(db: Session, book_id: int) -> float:
    from sqlalchemy import func
    
    result = db.query(func.avg(Review.rating)).filter(Review.book_id == book_id).scalar()
    return float(result) if result else 0.0


def get_book_review_count(db: Session, book_id: int) -> int:
    return db.query(Review).filter(Review.book_id == book_id).count()
