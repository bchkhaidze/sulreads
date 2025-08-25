from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.core.dependencies import get_current_active_user
from app.crud import crud_cart, crud_book
from app.schemas.schemas import CartItem, CartItemCreate, CartItemUpdate

router = APIRouter()


@router.get("/", response_model=List[CartItem])
def get_cart(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    """Get current user's cart items"""
    return crud_cart.get_cart_items(db, user_id=current_user.id)


@router.post("/add", response_model=CartItem)
def add_to_cart(
    cart_item: CartItemCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    """Add item to cart"""
    
    # Verify book exists and has sufficient stock
    book = crud_book.get_book(db, cart_item.book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    
    if book.quantity < cart_item.quantity:
        raise HTTPException(
            status_code=400, 
            detail=f"Insufficient stock. Only {book.quantity} available"
        )
    
    return crud_cart.add_to_cart(db, user_id=current_user.id, cart_item=cart_item)


@router.put("/{book_id}", response_model=CartItem)
def update_cart_item(
    book_id: int,
    cart_item_update: CartItemUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    """Update cart item quantity"""
    
    # Get cart item
    cart_item = crud_cart.get_cart_item(db, current_user.id, book_id)
    if not cart_item:
        raise HTTPException(status_code=404, detail="Item not in cart")
    
    # Verify stock availability
    book = crud_book.get_book(db, book_id)
    if book.quantity < cart_item_update.quantity:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient stock. Only {book.quantity} available"
        )
    
    return crud_cart.update_cart_item(db, cart_item, cart_item_update)


@router.delete("/{book_id}")
def remove_from_cart(
    book_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    """Remove item from cart"""
    if not crud_cart.remove_from_cart(db, current_user.id, book_id):
        raise HTTPException(status_code=404, detail="Item not in cart")
    
    return {"message": "Item removed from cart"}


@router.delete("/")
def clear_cart(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    """Clear all items from cart"""
    crud_cart.clear_cart(db, current_user.id)
    return {"message": "Cart cleared"}


@router.get("/total")
def get_cart_total(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    """Get cart total amount"""
    total = crud_cart.get_cart_total(db, current_user.id)
    return {"total": total}
