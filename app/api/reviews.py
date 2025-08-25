from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.core.dependencies import get_current_active_user
from app.crud import crud_review, crud_book
from app.schemas.schemas import Review, ReviewCreate, ReviewUpdate

router = APIRouter()


@router.get("/book/{book_id}", response_model=List[Review])
def get_book_reviews(
    book_id: int,
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db)
):
    """Get all reviews for a specific book"""
    # Verify book exists
    book = crud_book.get_book(db, book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    
    return crud_review.get_book_reviews(db, book_id=book_id, skip=skip, limit=limit)


@router.get("/book/{book_id}/stats")
def get_book_review_stats(
    book_id: int,
    db: Session = Depends(get_db)
):
    """Get review statistics for a book"""
    # Verify book exists
    book = crud_book.get_book(db, book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    
    average_rating = crud_review.get_book_average_rating(db, book_id)
    review_count = crud_review.get_book_review_count(db, book_id)
    
    return {
        "average_rating": round(average_rating, 1),
        "review_count": review_count
    }


@router.post("/", response_model=Review)
def create_review(
    review: ReviewCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    """Create a new review"""
    
    # Verify book exists
    book = crud_book.get_book(db, review.book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    
    # Validate rating
    if review.rating < 1 or review.rating > 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")
    
    try:
        return crud_review.create_review(db=db, user_id=current_user.id, review=review)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/my-reviews", response_model=List[Review])
def get_my_reviews(
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    """Get current user's reviews"""
    return crud_review.get_user_reviews(db, user_id=current_user.id, skip=skip, limit=limit)


@router.put("/{review_id}", response_model=Review)
def update_review(
    review_id: int,
    review_update: ReviewUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    """Update a review (only by the review author)"""
    
    review = crud_review.get_review(db, review_id=review_id)
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    
    # Check if user owns this review
    if review.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to update this review")
    
    # Validate rating if provided
    if review_update.rating is not None and (review_update.rating < 1 or review_update.rating > 5):
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")
    
    return crud_review.update_review(db=db, db_review=review, review_update=review_update)


@router.delete("/{review_id}")
def delete_review(
    review_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    """Delete a review (only by the review author or admin)"""
    
    review = crud_review.get_review(db, review_id=review_id)
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    
    # Check if user owns this review or is admin
    if review.user_id != current_user.id and not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Not authorized to delete this review")
    
    if not crud_review.delete_review(db, review_id=review_id):
        raise HTTPException(status_code=404, detail="Review not found")
    
    return {"message": "Review deleted successfully"}


@router.get("/book/{book_id}/user-review", response_model=Review)
def get_user_review_for_book(
    book_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    """Get current user's review for a specific book"""
    
    # Verify book exists
    book = crud_book.get_book(db, book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    
    review = crud_review.get_user_review_for_book(db, current_user.id, book_id)
    if not review:
        raise HTTPException(status_code=404, detail="User has not reviewed this book")
    
    return review
