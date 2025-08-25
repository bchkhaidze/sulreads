from sqlalchemy.orm import Session, joinedload
from app.models.models import CartItem, Book
from app.schemas.schemas import CartItemCreate, CartItemUpdate
from typing import List, Optional


def get_cart_items(db: Session, user_id: int) -> List[CartItem]:
    return db.query(CartItem).options(
        joinedload(CartItem.book).joinedload(Book.author),
        joinedload(CartItem.book).joinedload(Book.genre)
    ).filter(CartItem.user_id == user_id).all()


def get_cart_item(db: Session, user_id: int, book_id: int) -> Optional[CartItem]:
    return db.query(CartItem).filter(
        CartItem.user_id == user_id,
        CartItem.book_id == book_id
    ).first()


def add_to_cart(db: Session, user_id: int, cart_item: CartItemCreate) -> CartItem:
    # Check if item already exists in cart
    existing_item = get_cart_item(db, user_id, cart_item.book_id)
    
    if existing_item:
        # Update quantity if item exists
        existing_item.quantity += cart_item.quantity
        db.commit()
        db.refresh(existing_item)
        return existing_item
    else:
        # Create new cart item
        db_cart_item = CartItem(
            user_id=user_id,
            book_id=cart_item.book_id,
            quantity=cart_item.quantity
        )
        db.add(db_cart_item)
        db.commit()
        db.refresh(db_cart_item)
        return db_cart_item


def update_cart_item(db: Session, db_cart_item: CartItem, cart_item_update: CartItemUpdate) -> CartItem:
    db_cart_item.quantity = cart_item_update.quantity
    db.commit()
    db.refresh(db_cart_item)
    return db_cart_item


def remove_from_cart(db: Session, user_id: int, book_id: int) -> bool:
    cart_item = get_cart_item(db, user_id, book_id)
    if cart_item:
        db.delete(cart_item)
        db.commit()
        return True
    return False


def clear_cart(db: Session, user_id: int) -> bool:
    cart_items = db.query(CartItem).filter(CartItem.user_id == user_id).all()
    for item in cart_items:
        db.delete(item)
    db.commit()
    return True


def get_cart_total(db: Session, user_id: int) -> float:
    cart_items = get_cart_items(db, user_id)
    total = sum(item.quantity * item.book.price for item in cart_items)
    return total
