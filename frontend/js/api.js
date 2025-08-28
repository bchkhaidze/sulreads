// API Configuration
const API_BASE_URL = window.location.hostname === 'localhost' ? 'http://localhost:8000' : '/api';

class API {
    constructor() {
        this.token = localStorage.getItem('token');
    }

    setToken(token) {
        this.token = token;
        localStorage.setItem('token', token);
    }

    clearToken() {
        this.token = null;
        localStorage.removeItem('token');
    }

    getHeaders() {
        const headers = {
            'Content-Type': 'application/json',
        };
        
        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }
        
        return headers;
    }

    async request(endpoint, options = {}) {
        const url = `${API_BASE_URL}${endpoint}`;
        const config = {
            headers: this.getHeaders(),
            ...options,
        };

        try {
            const response = await fetch(url, config);
            
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.detail || `HTTP error! status: ${response.status}`);
            }
            
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                return await response.json();
            }
            
            return response;
        } catch (error) {
            console.error('API request failed:', error);
            throw error;
        }
    }

    // Authentication
    async register(userData) {
        return this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData),
        });
    }

    async login(formData) {
        const response = await fetch(`${API_BASE_URL}/auth/token`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams(formData),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Login failed');
        }

        return response.json();
    }

    // Books
    async getBooks(page = 1, limit = 20) {
        const skip = (page - 1) * limit;
        return this.request(`/books/?skip=${skip}&limit=${limit}`);
    }

    async searchBooks(query, filters = {}) {
        const params = new URLSearchParams();
        
        if (query) params.append('q', query);
        if (filters.author) params.append('author', filters.author);
        if (filters.genre) params.append('genre', filters.genre);
        if (filters.publisher) params.append('publisher', filters.publisher);
        if (filters.page) params.append('page', filters.page);
        if (filters.per_page) params.append('per_page', filters.per_page);

        return this.request(`/books/search?${params.toString()}`);
    }

    async getBook(bookId) {
        return this.request(`/books/${bookId}`);
    }

    // Cart
    async getCart() {
        return this.request('/cart/');
    }

    async addToCart(bookId, quantity = 1) {
        return this.request('/cart/add', {
            method: 'POST',
            body: JSON.stringify({ book_id: bookId, quantity }),
        });
    }

    async updateCartItem(bookId, quantity) {
        return this.request(`/cart/${bookId}`, {
            method: 'PUT',
            body: JSON.stringify({ quantity }),
        });
    }

    async removeFromCart(bookId) {
        return this.request(`/cart/${bookId}`, {
            method: 'DELETE',
        });
    }

    async clearCart() {
        return this.request('/cart/', {
            method: 'DELETE',
        });
    }

    async getCartTotal() {
        return this.request('/cart/total');
    }

    // Orders
    async createOrder(orderData) {
        return this.request('/orders/', {
            method: 'POST',
            body: JSON.stringify(orderData),
        });
    }

    async getMyOrders() {
        return this.request('/orders/my-orders');
    }

    async getOrder(orderId) {
        return this.request(`/orders/${orderId}`);
    }

    // Admin - Books
    async createBook(bookData) {
        return this.request('/books/', {
            method: 'POST',
            body: JSON.stringify(bookData),
        });
    }

    async updateBook(bookId, bookData) {
        return this.request(`/books/${bookId}`, {
            method: 'PUT',
            body: JSON.stringify(bookData),
        });
    }

    async deleteBook(bookId) {
        return this.request(`/books/${bookId}`, {
            method: 'DELETE',
        });
    }

    // Admin - Management
    async getAuthors() {
        return this.request('/books/authors/');
    }

    async createAuthor(authorData) {
        return this.request('/admin/authors/', {
            method: 'POST',
            body: JSON.stringify(authorData),
        });
    }

    async getPublishers() {
        return this.request('/books/publishers/');
    }

    async createPublisher(publisherData) {
        return this.request('/admin/publishers/', {
            method: 'POST',
            body: JSON.stringify(publisherData),
        });
    }

    async getGenres() {
        return this.request('/books/genres/');
    }

    async createGenre(genreData) {
        return this.request('/admin/genres/', {
            method: 'POST',
            body: JSON.stringify(genreData),
        });
    }

    async getUsers() {
        return this.request('/admin/users/');
    }

    async getAllOrders() {
        return this.request('/orders/');
    }

    async updateOrderStatus(orderId, status) {
        return this.request(`/orders/${orderId}/status?status=${status}`, {
            method: 'PUT',
        });
    }

    async getAnalytics() {
        return this.request('/admin/analytics/overview');
    }

    async bulkUploadBooks(file) {
        console.log('=== API DEBUG ===');
        console.log('File in API call:', file);
        console.log('File name:', file ? file.name : 'No file');
        console.log('File size:', file ? file.size : 'No file');
        
        const formData = new FormData();
        formData.append('file', file);
        
        console.log('FormData created, calling fetch...');

        return fetch(`${API_BASE_URL}/admin/books/bulk-upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.token}`,
            },
            body: formData,
        }).then(response => {
            console.log('Response status:', response.status);
            console.log('Response ok:', response.ok);
            
            if (!response.ok) {
                throw new Error('Upload failed');
            }
            return response.json();
        });
    }

    // Search suggestions
    async getSearchSuggestions(query, limit = 10) {
        const params = new URLSearchParams();
        params.append('q', query);
        params.append('limit', limit);

        return this.request(`/suggestions/search-suggestions?${params.toString()}`);
    }

    // Reviews
    async getBookReviews(bookId, skip = 0, limit = 20) {
        return this.request(`/reviews/book/${bookId}?skip=${skip}&limit=${limit}`);
    }

    async getBookReviewStats(bookId) {
        return this.request(`/reviews/book/${bookId}/stats`);
    }

    async createReview(reviewData) {
        return this.request('/reviews/', {
            method: 'POST',
            body: JSON.stringify(reviewData),
        });
    }

    async getMyReviews(skip = 0, limit = 20) {
        return this.request(`/reviews/my-reviews?skip=${skip}&limit=${limit}`);
    }

    async updateReview(reviewId, reviewData) {
        return this.request(`/reviews/${reviewId}`, {
            method: 'PUT',
            body: JSON.stringify(reviewData),
        });
    }

    async deleteReview(reviewId) {
        return this.request(`/reviews/${reviewId}`, {
            method: 'DELETE',
        });
    }

    async getUserReviewForBook(bookId) {
        return this.request(`/reviews/book/${bookId}/user-review`);
    }
}

// Global API instance
const api = new API();
