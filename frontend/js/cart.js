class CartManager {
    constructor() {
        this.cart = [];
        this.isOpen = false;
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadCart();
    }

    bindEvents() {
        document.getElementById('cartBtn').addEventListener('click', () => {
            this.toggleCart();
        });

        document.getElementById('closeCart').addEventListener('click', () => {
            this.closeCart();
        });

        document.getElementById('checkoutBtn').addEventListener('click', () => {
            this.showCheckoutModal();
        });

        // Close cart when clicking outside
        document.addEventListener('click', (e) => {
            const cartSidebar = document.getElementById('cartSidebar');
            const cartBtn = document.getElementById('cartBtn');
            
            if (this.isOpen && !cartSidebar.contains(e.target) && !cartBtn.contains(e.target)) {
                this.closeCart();
            }
        });
    }

    async loadCart() {
        if (!authManager.isLoggedIn()) {
            this.clearCartUI();
            return;
        }

        try {
            const cartItems = await api.getCart();
            this.cart = cartItems;
            this.updateCartUI();
        } catch (error) {
            console.error('Failed to load cart:', error);
        }
    }

    async addToCart(bookId, quantity = 1) {
        if (!authManager.isLoggedIn()) {
            authManager.showLoginModal();
            return;
        }

        try {
            await api.addToCart(bookId, quantity);
            await this.loadCart();
            authManager.showSuccessMessage('Book added to cart!');
        } catch (error) {
            authManager.showErrorMessage(error.message);
        }
    }

    async updateQuantity(bookId, quantity) {
        if (quantity <= 0) {
            this.removeItem(bookId);
            return;
        }

        try {
            await api.updateCartItem(bookId, quantity);
            await this.loadCart();
        } catch (error) {
            authManager.showErrorMessage(error.message);
        }
    }

    async removeItem(bookId) {
        try {
            await api.removeFromCart(bookId);
            await this.loadCart();
            authManager.showSuccessMessage('Item removed from cart');
        } catch (error) {
            authManager.showErrorMessage(error.message);
        }
    }

    async clearCart() {
        try {
            await api.clearCart();
            await this.loadCart();
            authManager.showSuccessMessage('Cart cleared');
        } catch (error) {
            authManager.showErrorMessage(error.message);
        }
    }

    updateCartUI() {
        const cartCount = document.getElementById('cartCount');
        const cartItems = document.getElementById('cartItems');
        const cartTotal = document.getElementById('cartTotal');

        // Update cart count
        const totalItems = this.cart.reduce((sum, item) => sum + item.quantity, 0);
        cartCount.textContent = totalItems;

        // Update cart items
        if (this.cart.length === 0) {
            cartItems.innerHTML = `
                <div style="text-align: center; padding: 40px 0; color: #64748b;">
                    <i class="fas fa-shopping-cart" style="font-size: 48px; margin-bottom: 16px;"></i>
                    <p>Your cart is empty</p>
                    <p style="font-size: 14px;">Add some books to get started!</p>
                </div>
            `;
        } else {
            cartItems.innerHTML = this.cart.map(item => `
                <div class="cart-item" data-book-id="${item.book_id}">
                    <div class="cart-item-image">
                        ${item.book.cover_image 
                            ? `<img src="${API_BASE_URL}/${item.book.cover_image}" alt="${item.book.title}">` 
                            : '<i class="fas fa-book"></i>'
                        }
                    </div>
                    <div class="cart-item-info">
                        <div class="cart-item-title">${item.book.title}</div>
                        <div class="cart-item-price">$${item.book.price.toFixed(2)}</div>
                        <div class="cart-item-controls">
                            <div class="quantity-control">
                                <button class="quantity-btn" onclick="cartManager.updateQuantity(${item.book_id}, ${item.quantity - 1})">
                                    <i class="fas fa-minus"></i>
                                </button>
                                <span style="min-width: 30px; text-align: center;">${item.quantity}</span>
                                <button class="quantity-btn" onclick="cartManager.updateQuantity(${item.book_id}, ${item.quantity + 1})">
                                    <i class="fas fa-plus"></i>
                                </button>
                            </div>
                            <button class="remove-item" onclick="cartManager.removeItem(${item.book_id})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `).join('');
        }

        // Update total
        const total = this.cart.reduce((sum, item) => sum + (item.book.price * item.quantity), 0);
        cartTotal.textContent = total.toFixed(2);

        // Update checkout button
        const checkoutBtn = document.getElementById('checkoutBtn');
        checkoutBtn.disabled = this.cart.length === 0;
    }

    clearCartUI() {
        document.getElementById('cartCount').textContent = '0';
        document.getElementById('cartItems').innerHTML = `
            <div style="text-align: center; padding: 40px 0; color: #64748b;">
                <i class="fas fa-shopping-cart" style="font-size: 48px; margin-bottom: 16px;"></i>
                <p>Your cart is empty</p>
                <p style="font-size: 14px;">Please login to view your cart</p>
            </div>
        `;
        document.getElementById('cartTotal').textContent = '0.00';
        document.getElementById('checkoutBtn').disabled = true;
    }

    toggleCart() {
        if (this.isOpen) {
            this.closeCart();
        } else {
            this.openCart();
        }
    }

    openCart() {
        document.getElementById('cartSidebar').classList.add('open');
        this.isOpen = true;
    }

    closeCart() {
        document.getElementById('cartSidebar').classList.remove('open');
        this.isOpen = false;
    }

    showCheckoutModal() {
        if (!authManager.isLoggedIn()) {
            authManager.showLoginModal();
            return;
        }

        if (this.cart.length === 0) {
            authManager.showErrorMessage('Your cart is empty');
            return;
        }

        const modalBody = document.getElementById('modalBody');
        const total = this.cart.reduce((sum, item) => sum + (item.book.price * item.quantity), 0);

        modalBody.innerHTML = `
            <h2 style="margin-bottom: 20px;">Checkout</h2>
            
            <div style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px;">Order Summary</h3>
                <div style="background: #f8fafc; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
                    ${this.cart.map(item => `
                        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                            <span>${item.book.title} x ${item.quantity}</span>
                            <span>$${(item.book.price * item.quantity).toFixed(2)}</span>
                        </div>
                    `).join('')}
                    <hr style="margin: 12px 0; border: none; border-top: 1px solid #e2e8f0;">
                    <div style="display: flex; justify-content: space-between; font-weight: 600; font-size: 18px;">
                        <span>Total:</span>
                        <span>$${total.toFixed(2)}</span>
                    </div>
                </div>
            </div>

            <form id="checkoutForm">
                <div class="form-group">
                    <label for="shippingAddress">Shipping Address:</label>
                    <textarea id="shippingAddress" name="shipping_address" rows="3" required 
                        placeholder="Enter your full shipping address"></textarea>
                </div>
                
                <div style="background: #f0f4ff; padding: 16px; border-radius: 8px; margin-bottom: 20px;">
                    <h4 style="color: #667eea; margin-bottom: 8px;">
                        <i class="fas fa-info-circle"></i> Payment Information
                    </h4>
                    <p style="font-size: 14px; color: #64748b;">
                        This is a demo application. Payment will be processed using a mock service 
                        and will always succeed. No real payment will be charged.
                    </p>
                </div>
                
                <div style="display: flex; gap: 12px;">
                    <button type="button" class="btn btn-secondary" style="flex: 1;" onclick="authManager.hideModal()">
                        Cancel
                    </button>
                    <button type="submit" class="btn btn-primary" style="flex: 1;">
                        Place Order ($${total.toFixed(2)})
                    </button>
                </div>
            </form>
        `;

        document.getElementById('checkoutForm').addEventListener('submit', (e) => {
            this.handleCheckout(e);
        });

        authManager.showModal();
    }

    async handleCheckout(event) {
        event.preventDefault();
        
        const formData = new FormData(event.target);
        const orderData = {
            shipping_address: formData.get('shipping_address'),
        };

        try {
            authManager.showLoading();
            
            const order = await api.createOrder(orderData);
            
            authManager.hideModal();
            this.closeCart();
            await this.loadCart(); // Cart should be empty now
            
            this.showOrderConfirmation(order);
            
        } catch (error) {
            authManager.showErrorMessage(error.message);
        } finally {
            authManager.hideLoading();
        }
    }

    showOrderConfirmation(order) {
        const modalBody = document.getElementById('modalBody');
        
        modalBody.innerHTML = `
            <div style="text-align: center; padding: 20px 0;">
                <div style="color: #10b981; font-size: 64px; margin-bottom: 16px;">
                    <i class="fas fa-check-circle"></i>
                </div>
                <h2 style="color: #10b981; margin-bottom: 16px;">Order Placed Successfully!</h2>
                <p style="margin-bottom: 20px;">
                    Your order #${order.order_number} has been confirmed and is being processed.
                </p>
                <div style="background: #f8fafc; padding: 16px; border-radius: 8px; margin-bottom: 20px; text-align: left;">
                    <p><strong>Order Number:</strong> ${order.order_number}</p>
                    <p><strong>Total Amount:</strong> $${order.total_amount.toFixed(2)}</p>
                    <p><strong>Status:</strong> ${order.status}</p>
                    <p><strong>Items:</strong> ${order.order_items.length} book(s)</p>
                </div>
                <button class="btn btn-primary" onclick="authManager.hideModal()">
                    Continue Shopping
                </button>
            </div>
        `;
        
        authManager.showModal();
    }
}

// Global cart manager instance
const cartManager = new CartManager();
