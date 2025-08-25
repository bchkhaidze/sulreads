from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.core.dependencies import get_current_active_user, get_current_admin_user
from app.crud import crud_order
from app.schemas.schemas import Order, OrderCreate
from app.services.payment_service import process_payment

router = APIRouter()


@router.post("/", response_model=Order)
def create_order(
    order_data: OrderCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    """Create order from cart items"""
    
    order = crud_order.create_order_from_cart(db, current_user.id, order_data)
    if not order:
        raise HTTPException(
            status_code=400,
            detail="Cannot create order. Cart is empty or insufficient stock."
        )
    
    # Process payment (mock service)
    payment_result = process_payment(order.total_amount, "mock_card")
    
    if payment_result["success"]:
        # Update order status to confirmed
        order = crud_order.update_order_status(db, order.id, "confirmed")
    else:
        # Payment failed, update status
        order = crud_order.update_order_status(db, order.id, "payment_failed")
        raise HTTPException(
            status_code=400,
            detail="Payment failed. Order cancelled."
        )
    
    return order


@router.get("/my-orders", response_model=List[Order])
def get_my_orders(
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    """Get current user's orders"""
    return crud_order.get_user_orders(db, current_user.id, skip, limit)


@router.get("/{order_id}", response_model=Order)
def get_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    """Get specific order details"""
    order = crud_order.get_order(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Users can only view their own orders, admins can view all
    if not current_user.is_admin and order.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this order")
    
    return order


# Admin routes
@router.get("/", response_model=List[Order])
def get_all_orders(
    skip: int = 0,
    limit: int = 20,
    status: str = Query(None, description="Filter by order status"),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    """Get all orders (admin only)"""
    if status:
        return crud_order.get_orders_by_status(db, status, skip, limit)
    return crud_order.get_all_orders(db, skip, limit)


@router.put("/{order_id}/status")
def update_order_status(
    order_id: int,
    status: str = Query(..., description="New order status"),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    """Update order status (admin only)"""
    
    valid_statuses = ["pending", "confirmed", "shipped", "delivered", "cancelled", "payment_failed"]
    if status not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status. Must be one of: {', '.join(valid_statuses)}"
        )
    
    order = crud_order.update_order_status(db, order_id, status)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    return {"message": f"Order status updated to {status}"}
