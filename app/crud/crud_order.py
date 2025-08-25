from sqlalchemy.orm import Session, joinedload
from app.models.models import Order, OrderItem, CartItem, Book
from app.schemas.schemas import OrderCreate
from typing import List, Optional
import uuid
from datetime import datetime


def get_order(db: Session, order_id: int) -> Optional[Order]:
    return db.query(Order).options(
        joinedload(Order.order_items).joinedload(OrderItem.book).joinedload(Book.author),
        joinedload(Order.order_items).joinedload(OrderItem.book).joinedload(Book.genre)
    ).filter(Order.id == order_id).first()


def get_user_orders(db: Session, user_id: int, skip: int = 0, limit: int = 20) -> List[Order]:
    return db.query(Order).options(
        joinedload(Order.order_items).joinedload(OrderItem.book).joinedload(Book.author),
        joinedload(Order.order_items).joinedload(OrderItem.book).joinedload(Book.genre)
    ).filter(Order.user_id == user_id).offset(skip).limit(limit).all()


def get_all_orders(db: Session, skip: int = 0, limit: int = 20) -> List[Order]:
    return db.query(Order).options(
        joinedload(Order.order_items).joinedload(OrderItem.book),
        joinedload(Order.user)
    ).offset(skip).limit(limit).all()


def create_order_from_cart(db: Session, user_id: int, order_data: OrderCreate) -> Optional[Order]:
    # Get cart items
    cart_items = db.query(CartItem).options(
        joinedload(CartItem.book)
    ).filter(CartItem.user_id == user_id).all()
    
    if not cart_items:
        return None
    
    # Calculate total amount
    total_amount = sum(item.quantity * item.book.price for item in cart_items)
    
    # Create order
    order_number = f"ORD-{datetime.now().strftime('%Y%m%d')}-{str(uuid.uuid4())[:8].upper()}"
    
    db_order = Order(
        order_number=order_number,
        user_id=user_id,
        total_amount=total_amount,
        shipping_address=order_data.shipping_address,
        status="pending"
    )
    db.add(db_order)
    db.flush()  # Get the order ID
    
    # Create order items from cart items
    for cart_item in cart_items:
        # Check stock availability
        if cart_item.book.quantity < cart_item.quantity:
            db.rollback()
            return None  # Insufficient stock
        
        order_item = OrderItem(
            order_id=db_order.id,
            book_id=cart_item.book_id,
            quantity=cart_item.quantity,
            price=cart_item.book.price
        )
        db.add(order_item)
        
        # Update book stock
        cart_item.book.quantity -= cart_item.quantity
    
    # Clear cart
    for cart_item in cart_items:
        db.delete(cart_item)
    
    db.commit()
    db.refresh(db_order)
    return get_order(db, db_order.id)


def update_order_status(db: Session, order_id: int, status: str) -> Optional[Order]:
    order = db.query(Order).filter(Order.id == order_id).first()
    if order:
        order.status = status
        db.commit()
        db.refresh(order)
        return get_order(db, order.id)
    return None


def get_orders_by_status(db: Session, status: str, skip: int = 0, limit: int = 20) -> List[Order]:
    return db.query(Order).options(
        joinedload(Order.order_items).joinedload(OrderItem.book),
        joinedload(Order.user)
    ).filter(Order.status == status).offset(skip).limit(limit).all()
