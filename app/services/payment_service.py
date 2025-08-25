"""
Mock payment service
In a real application, this would integrate with payment providers like Stripe, PayPal, etc.
"""
import random
import time
from typing import Dict, Any


def process_payment(amount: float, payment_method: str) -> Dict[str, Any]:
    """
    Mock payment processing function
    Always returns success for demonstration purposes
    """
    
    # Simulate processing time
    time.sleep(0.5)
    
    # Mock payment ID
    payment_id = f"pay_{int(time.time())}_{random.randint(1000, 9999)}"
    
    # For demo purposes, always succeed
    # In real implementation, this would:
    # 1. Validate payment method
    # 2. Process payment with payment provider
    # 3. Handle various error scenarios
    # 4. Return appropriate response
    
    return {
        "success": True,
        "payment_id": payment_id,
        "amount": amount,
        "currency": "USD",
        "status": "completed",
        "message": "Payment processed successfully"
    }


def refund_payment(payment_id: str, amount: float) -> Dict[str, Any]:
    """
    Mock refund processing function
    """
    
    # Simulate processing time
    time.sleep(0.3)
    
    refund_id = f"ref_{int(time.time())}_{random.randint(1000, 9999)}"
    
    return {
        "success": True,
        "refund_id": refund_id,
        "payment_id": payment_id,
        "amount": amount,
        "status": "refunded",
        "message": "Refund processed successfully"
    }
