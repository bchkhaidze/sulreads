class BookShopApp {
    constructor() {
        console.log('BookShopApp constructor called');
        this.currentPage = 1;
        this.booksPerPage = 20;
        this.currentQuery = '';
        this.currentFilters = {};
        this.init();
    }

    init() {
        console.log('Initializing BookShopApp...');
        try {
            this.bindEvents();
            console.log('Events bound successfully');
            this.loadInitialData();
            console.log('Initial data loading started');
        } catch (error) {
            console.error('Error in init:', error);
        }
    }

    bindEvents() {
        console.log('Binding events...');
        
        // Search functionality
        const searchInput = document.getElementById('searchInput');
        const searchBtn = document.getElementById('searchBtn');
        
        if (searchInput) {
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.performSearch();
                }
            });
            console.log('Search input event bound');
        }

        if (searchBtn) {
            searchBtn.addEventListener('click', () => {
                this.performSearch();
            });
            console.log('Search button event bound');
        }

        // Hero search
        const heroSearchInput = document.querySelector('.hero-search input');
        const heroSearchBtn = document.querySelector('.hero-search button');
        
        if (heroSearchInput) {
            heroSearchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.performHeroSearch();
                }
            });
            console.log('Hero search input event bound');
        }

        if (heroSearchBtn) {
            heroSearchBtn.addEventListener('click', () => {
                this.performHeroSearch();
            });
            console.log('Hero search button event bound');
        }

        // Filters
        const genreFilter = document.getElementById('genreFilter');
        const authorFilter = document.getElementById('authorFilter');
        const publisherFilter = document.getElementById('publisherFilter');
        const sortFilter = document.getElementById('sortFilter');

        if (genreFilter) {
            genreFilter.addEventListener('change', (e) => {
                this.currentFilters.genre = e.target.value;
                this.loadBooks();
            });
            console.log('Genre filter event bound');
        }

        if (authorFilter) {
            authorFilter.addEventListener('change', (e) => {
                this.currentFilters.author = e.target.value;
                this.loadBooks();
            });
            console.log('Author filter event bound');
        }

        if (publisherFilter) {
            publisherFilter.addEventListener('change', (e) => {
                this.currentFilters.publisher = e.target.value;
                this.loadBooks();
            });
            console.log('Publisher filter event bound');
        }

        if (sortFilter) {
            sortFilter.addEventListener('change', (e) => {
                this.currentFilters.sort = e.target.value;
                this.loadBooks();
            });
            console.log('Sort filter event bound');
        }

        // Modal close
        const closeModal = document.getElementById('closeModal');
        const modal = document.getElementById('modal');
        
        if (closeModal) {
            closeModal.addEventListener('click', () => {
                if (typeof authManager !== 'undefined') {
                    authManager.hideModal();
                }
            });
            console.log('Close modal event bound');
        }

        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target.id === 'modal' && typeof authManager !== 'undefined') {
                    authManager.hideModal();
                }
            });
            console.log('Modal click outside event bound');
        }
        
        console.log('All events bound successfully');
    }

    async loadInitialData() {
        try {
            console.log('Loading initial data...');
            
            // Check if authManager is available
            if (typeof authManager !== 'undefined') {
                authManager.showLoading();
            }
            
            // Load books
            console.log('Loading books...');
            await this.loadBooks();
            
            // Load filters
            console.log('Loading filters...');
            await Promise.all([
                this.loadGenresFilter(),
                this.loadAuthorsFilter(),
                this.loadPublishersFilter()
            ]);
            
            console.log('Initial data loaded successfully');
        } catch (error) {
            console.error('Failed to load initial data:', error);
        } finally {
            if (typeof authManager !== 'undefined') {
                authManager.hideLoading();
            }
        }
    }

    async loadBooks(page = 1) {
        try {
            console.log('loadBooks called with page:', page);
            console.log('Current query:', this.currentQuery);
            console.log('Current filters:', this.currentFilters);
            this.currentPage = page;
            
            let books;
            let total = 0;
            
            if (this.currentQuery || Object.keys(this.currentFilters).length > 0) {
                console.log('Searching books with query:', this.currentQuery, 'filters:', this.currentFilters);
                // Search with filters
                const searchResult = await api.searchBooks(this.currentQuery, {
                    ...this.currentFilters,
                    page: page,
                    per_page: this.booksPerPage
                });
                console.log('Search result:', searchResult);
                books = searchResult.books;
                total = searchResult.total;
            } else {
                console.log('Loading all books...');
                // Load all books
                books = await api.getBooks(page, this.booksPerPage);
                console.log('Books loaded:', books);
                // For pagination, we'd need a separate API call to get total count
                total = books.length === this.booksPerPage ? page * this.booksPerPage + 1 : page * this.booksPerPage;
            }
            
            console.log('Rendering books:', books);
            this.renderBooks(books);
            this.renderPagination(total, page);
            
            // Update section title
            const sectionTitle = document.getElementById('sectionTitle');
            if (this.currentQuery) {
                sectionTitle.textContent = `Search Results for "${this.currentQuery}"`;
            } else {
                sectionTitle.textContent = 'Featured Books';
            }
            
        } catch (error) {
            console.error('Failed to load books:', error);
            if (typeof authManager !== 'undefined') {
                authManager.showErrorMessage('Failed to load books');
            }
        }
    }

    async loadGenresFilter() {
        try {
            console.log('Loading genres filter...');
            const genres = await api.getGenres();
            console.log('Genres loaded:', genres);
            
            const genreFilter = document.getElementById('genreFilter');
            if (!genreFilter) {
                console.error('Genre filter element not found');
                return;
            }
            
            // Clear existing options except "All Genres"
            genreFilter.innerHTML = '<option value="">All Genres</option>';
            
            if (Array.isArray(genres)) {
                genres.forEach(genre => {
                    const option = document.createElement('option');
                    option.value = genre.name;
                    option.textContent = genre.name;
                    genreFilter.appendChild(option);
                });
                console.log(`Added ${genres.length} genres to filter`);
            } else {
                console.error('Genres is not an array:', genres);
            }
            
        } catch (error) {
            console.error('Failed to load genres:', error);
        }
    }

    async loadAuthorsFilter() {
        try {
            console.log('Loading authors filter...');
            const authors = await api.getAuthors();
            console.log('Authors loaded:', authors);
            
            const authorFilter = document.getElementById('authorFilter');
            if (!authorFilter) {
                console.error('Author filter element not found');
                return;
            }
            
            // Clear existing options except "All Authors"
            authorFilter.innerHTML = '<option value="">All Authors</option>';
            
            if (Array.isArray(authors)) {
                authors.forEach(author => {
                    const option = document.createElement('option');
                    option.value = author.name;
                    option.textContent = author.name;
                    authorFilter.appendChild(option);
                });
                console.log(`Added ${authors.length} authors to filter`);
            } else {
                console.error('Authors is not an array:', authors);
            }
            
        } catch (error) {
            console.error('Failed to load authors:', error);
        }
    }

    async loadPublishersFilter() {
        try {
            console.log('Loading publishers filter...');
            const publishers = await api.getPublishers();
            console.log('Publishers loaded:', publishers);
            
            const publisherFilter = document.getElementById('publisherFilter');
            if (!publisherFilter) {
                console.error('Publisher filter element not found');
                return;
            }
            
            // Clear existing options except "All Publishers"
            publisherFilter.innerHTML = '<option value="">All Publishers</option>';
            
            if (Array.isArray(publishers)) {
                publishers.forEach(publisher => {
                    const option = document.createElement('option');
                    option.value = publisher.name;
                    option.textContent = publisher.name;
                    publisherFilter.appendChild(option);
                });
                console.log(`Added ${publishers.length} publishers to filter`);
            } else {
                console.error('Publishers is not an array:', publishers);
            }
            
        } catch (error) {
            console.error('Failed to load publishers:', error);
        }
    }

    renderBooks(books) {
        console.log('Rendering books:', books);
        const booksGrid = document.getElementById('booksGrid');
        
        if (!booksGrid) {
            console.error('Books grid element not found');
            return;
        }
        
        if (!Array.isArray(books)) {
            console.error('Books is not an array:', books);
            booksGrid.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; color: #64748b;">
                    <i class="fas fa-exclamation-triangle" style="font-size: 48px; margin-bottom: 16px;"></i>
                    <h3 style="margin-bottom: 8px;">Error loading books</h3>
                    <p>Please refresh the page and try again</p>
                </div>
            `;
            return;
        }
        
        if (books.length === 0) {
            booksGrid.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; color: #64748b;">
                    <i class="fas fa-search" style="font-size: 48px; margin-bottom: 16px;"></i>
                    <h3 style="margin-bottom: 8px;">No books found</h3>
                    <p>Try adjusting your search or filters</p>
                </div>
            `;
            return;
        }

        try {
            booksGrid.innerHTML = books.map(book => `
                <div class="book-card" onclick="app.showBookDetails(${book.id})">
                    <div class="book-cover">
                        ${book.cover_image 
                            ? `<img src="${API_BASE_URL}/${book.cover_image}" alt="${book.title}">` 
                            : '<i class="fas fa-book"></i>'
                        }
                    </div>
                    <div class="book-info">
                        <div class="book-title">${book.title}</div>
                        <div class="book-author">by ${book.author ? book.author.name : 'Unknown Author'}</div>
                        <div class="book-genre">${book.genre ? book.genre.name : 'Unknown Genre'}</div>
                        <div class="book-price">$${(book.price || 0).toFixed(2)}</div>
                        <div class="book-actions">
                            <button class="btn btn-primary" onclick="event.stopPropagation(); cartManager.addToCart(${book.id})">
                                <i class="fas fa-cart-plus"></i> Add to Cart
                            </button>
                            <button class="btn btn-secondary" onclick="event.stopPropagation(); app.showBookDetails(${book.id})">
                                <i class="fas fa-eye"></i> View
                            </button>
                        </div>
                    </div>
                </div>
            `).join('');
            console.log(`Rendered ${books.length} books successfully`);
        } catch (error) {
            console.error('Error rendering books:', error);
            booksGrid.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; color: #64748b;">
                    <i class="fas fa-exclamation-triangle" style="font-size: 48px; margin-bottom: 16px;"></i>
                    <h3 style="margin-bottom: 8px;">Error rendering books</h3>
                    <p>Please refresh the page and try again</p>
                </div>
            `;
        }
    }

    renderPagination(total, currentPage) {
        const pagination = document.getElementById('pagination');
        const totalPages = Math.ceil(total / this.booksPerPage);
        
        if (totalPages <= 1) {
            pagination.innerHTML = '';
            return;
        }

        let paginationHTML = '';
        
        // Previous button
        if (currentPage > 1) {
            paginationHTML += `
                <button onclick="app.loadBooks(${currentPage - 1})" style="margin-right: 8px;">
                    <i class="fas fa-chevron-left"></i> Previous
                </button>
            `;
        }

        // Page numbers
        const startPage = Math.max(1, currentPage - 2);
        const endPage = Math.min(totalPages, currentPage + 2);

        for (let page = startPage; page <= endPage; page++) {
            paginationHTML += `
                <button onclick="app.loadBooks(${page})" 
                    class="${page === currentPage ? 'active' : ''}">
                    ${page}
                </button>
            `;
        }

        // Next button
        if (currentPage < totalPages) {
            paginationHTML += `
                <button onclick="app.loadBooks(${currentPage + 1})" style="margin-left: 8px;">
                    Next <i class="fas fa-chevron-right"></i>
                </button>
            `;
        }

        pagination.innerHTML = paginationHTML;
    }

    performSearch() {
        console.log('performSearch called');
        const searchInput = document.getElementById('searchInput');
        if (!searchInput) {
            console.error('Search input not found');
            return;
        }
        const query = searchInput.value.trim();
        console.log('Search query:', query);
        this.currentQuery = query;
        this.currentPage = 1;
        this.loadBooks();
    }

    performHeroSearch() {
        const heroSearchInput = document.querySelector('.hero-search input');
        const query = heroSearchInput.value.trim();
        
        // Update main search input
        document.getElementById('searchInput').value = query;
        
        this.currentQuery = query;
        this.currentPage = 1;
        this.loadBooks();
        
        // Scroll to books section
        document.querySelector('.books-section').scrollIntoView({ 
            behavior: 'smooth' 
        });
    }

    async showBookDetails(bookId) {
        try {
            authManager.showLoading();
            const [book, reviewStats] = await Promise.all([
                api.getBook(bookId),
                api.getBookReviewStats(bookId)
            ]);
            
            const modalBody = document.getElementById('modalBody');
            modalBody.innerHTML = `
                <div style="display: flex; gap: 20px; max-width: 800px;">
                    <div style="flex-shrink: 0;">
                        <div style="width: 200px; height: 300px; background: #f1f5f9; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 48px; color: #94a3b8;">
                            ${book.cover_image 
                                ? `<img src="${API_BASE_URL}/${book.cover_image}" alt="${book.title}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px;">` 
                                : '<i class="fas fa-book"></i>'
                            }
                        </div>
                    </div>
                    <div style="flex: 1;">
                        <h2 style="margin-bottom: 12px; color: #1e293b;">${book.title}</h2>
                        <p style="margin-bottom: 8px; color: #64748b;"><strong>${t('author')}:</strong> ${book.author.name}</p>
                        <p style="margin-bottom: 8px; color: #64748b;"><strong>${t('publisher')}:</strong> ${book.publisher.name}</p>
                        <p style="margin-bottom: 8px; color: #64748b;"><strong>${t('genre')}:</strong> ${book.genre.name}</p>
                        ${book.isbn ? `<p style="margin-bottom: 8px; color: #64748b;"><strong>${t('isbn')}:</strong> ${book.isbn}</p>` : ''}
                        ${book.publishing_date ? `<p style="margin-bottom: 8px; color: #64748b;"><strong>${t('published')}:</strong> ${i18n.formatDate(book.publishing_date)}</p>` : ''}
                        <p style="margin-bottom: 16px; color: #64748b;"><strong>${t('stock')}:</strong> ${book.quantity} ${t('available')}</p>
                        
                        <!-- Rating and Reviews -->
                        <div style="margin-bottom: 16px;">
                            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 8px;">
                                <div class="rating-display">
                                    ${this.generateStarRating(reviewStats.average_rating)}
                                </div>
                                <span style="color: #64748b; font-size: 14px;">
                                    ${reviewStats.average_rating.toFixed(1)} (${reviewStats.review_count} ${t('reviews')})
                                </span>
                            </div>
                            ${authManager.isLoggedIn() ? `
                                <button class="btn btn-secondary" onclick="app.showWriteReviewModal(${book.id})" style="font-size: 12px; padding: 6px 12px;">
                                    <i class="fas fa-star"></i> ${t('write_review')}
                                </button>
                            ` : ''}
                        </div>
                        
                        <div style="font-size: 24px; font-weight: 600; color: #059669; margin-bottom: 16px;">
                            ${i18n.formatCurrency(book.price)}
                        </div>
                        
                        ${book.description ? `
                            <div style="margin-bottom: 20px;">
                                <h4 style="margin-bottom: 8px;">${t('description')}</h4>
                                <p style="color: #64748b; line-height: 1.6;">${book.description}</p>
                            </div>
                        ` : ''}
                        
                        <div style="display: flex; gap: 12px; margin-top: 20px;">
                            <button class="btn btn-primary" onclick="cartManager.addToCart(${book.id}); authManager.hideModal();" ${book.quantity === 0 ? 'disabled' : ''}>
                                <i class="fas fa-cart-plus"></i> 
                                ${book.quantity === 0 ? t('out_of_stock') : t('add_to_cart')}
                            </button>
                            <button class="btn btn-secondary" onclick="app.showBookReviews(${book.id})">
                                <i class="fas fa-comments"></i> ${t('reviews')}
                            </button>
                            <button class="btn btn-secondary" onclick="authManager.hideModal()">
                                ${t('close')}
                            </button>
                        </div>
                    </div>
                </div>
            `;
            
            authManager.showModal();
            
        } catch (error) {
            console.error('Failed to load book details:', error);
            authManager.showErrorMessage('Failed to load book details');
        } finally {
            authManager.hideLoading();
        }
    }

    generateStarRating(rating, interactive = false, size = 'normal') {
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 >= 0.5;
        const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
        
        const starSize = size === 'small' ? '14px' : '16px';
        const color = '#fbbf24'; // Yellow color for stars
        
        let html = '';
        
        // Full stars
        for (let i = 0; i < fullStars; i++) {
            html += `<i class="fas fa-star" style="color: ${color}; font-size: ${starSize}; margin-right: 2px;"></i>`;
        }
        
        // Half star
        if (hasHalfStar) {
            html += `<i class="fas fa-star-half-alt" style="color: ${color}; font-size: ${starSize}; margin-right: 2px;"></i>`;
        }
        
        // Empty stars
        for (let i = 0; i < emptyStars; i++) {
            html += `<i class="far fa-star" style="color: #d1d5db; font-size: ${starSize}; margin-right: 2px;"></i>`;
        }
        
        return html;
    }

    async showBookReviews(bookId) {
        try {
            authManager.showLoading();
            const reviews = await api.getBookReviews(bookId, 0, 10);
            
            const modalBody = document.getElementById('modalBody');
            modalBody.innerHTML = `
                <div style="max-width: 600px;">
                    <h2 style="margin-bottom: 20px;">${t('reviews')}</h2>
                    
                    ${reviews.length === 0 ? `
                        <div style="text-align: center; padding: 40px 0; color: #64748b;">
                            <i class="fas fa-comments" style="font-size: 48px; margin-bottom: 16px;"></i>
                            <p>No reviews yet</p>
                            <p style="font-size: 14px;">Be the first to review this book!</p>
                        </div>
                    ` : reviews.map(review => `
                        <div class="review-item" style="border-bottom: 1px solid #f1f5f9; padding: 16px 0;">
                            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 8px;">
                                <div>
                                    <strong>${review.user.username}</strong>
                                    <div class="rating-display" style="margin-top: 4px;">
                                        ${this.generateStarRating(review.rating, false, 'small')}
                                    </div>
                                </div>
                                <span style="color: #94a3b8; font-size: 12px;">
                                    ${i18n.formatDate(review.created_at)}
                                </span>
                            </div>
                            ${review.comment ? `
                                <p style="color: #64748b; line-height: 1.6; margin-top: 8px;">
                                    ${review.comment}
                                </p>
                            ` : ''}
                        </div>
                    `).join('')}
                    
                    <div style="margin-top: 20px; display: flex; gap: 12px;">
                        ${authManager.isLoggedIn() ? `
                            <button class="btn btn-primary" onclick="app.showWriteReviewModal(${bookId})">
                                <i class="fas fa-star"></i> ${t('write_review')}
                            </button>
                        ` : ''}
                        <button class="btn btn-secondary" onclick="authManager.hideModal()">
                            ${t('close')}
                        </button>
                    </div>
                </div>
            `;
            
            authManager.showModal();
            
        } catch (error) {
            console.error('Failed to load reviews:', error);
            authManager.showErrorMessage('Failed to load reviews');
        } finally {
            authManager.hideLoading();
        }
    }

    async showWriteReviewModal(bookId) {
        const modalBody = document.getElementById('modalBody');
        
        modalBody.innerHTML = `
            <h2 style="margin-bottom: 20px;">${t('write_review')}</h2>
            <form id="reviewForm">
                <div class="form-group">
                    <label for="rating">${t('rating')}:</label>
                    <div class="rating-input" style="margin-top: 8px;">
                        ${[1, 2, 3, 4, 5].map(star => `
                            <i class="star-input far fa-star" data-rating="${star}" 
                               style="font-size: 24px; color: #d1d5db; cursor: pointer; margin-right: 4px;"></i>
                        `).join('')}
                    </div>
                    <input type="hidden" id="rating" name="rating" required>
                </div>
                
                <div class="form-group">
                    <label for="comment">${t('comment')} (${t('optional')}):</label>
                    <textarea id="comment" name="comment" rows="4" 
                        placeholder="${t('share_your_thoughts', 'Share your thoughts about this book...')}"></textarea>
                </div>
                
                <div style="display: flex; gap: 12px; margin-top: 20px;">
                    <button type="button" class="btn btn-secondary" style="flex: 1;" onclick="authManager.hideModal()">
                        ${t('cancel')}
                    </button>
                    <button type="submit" class="btn btn-primary" style="flex: 1;">
                        ${t('submit_review')}
                    </button>
                </div>
            </form>
        `;

        // Bind rating input events
        const stars = modalBody.querySelectorAll('.star-input');
        const ratingInput = modalBody.querySelector('#rating');
        
        stars.forEach(star => {
            star.addEventListener('click', () => {
                const rating = parseInt(star.dataset.rating);
                ratingInput.value = rating;
                
                // Update star display
                stars.forEach((s, index) => {
                    if (index < rating) {
                        s.className = 'star-input fas fa-star';
                        s.style.color = '#fbbf24';
                    } else {
                        s.className = 'star-input far fa-star';
                        s.style.color = '#d1d5db';
                    }
                });
            });
            
            star.addEventListener('mouseenter', () => {
                const rating = parseInt(star.dataset.rating);
                stars.forEach((s, index) => {
                    if (index < rating) {
                        s.style.color = '#fbbf24';
                    } else {
                        s.style.color = '#d1d5db';
                    }
                });
            });
        });

        modalBody.addEventListener('mouseleave', () => {
            const currentRating = parseInt(ratingInput.value) || 0;
            stars.forEach((s, index) => {
                if (index < currentRating) {
                    s.style.color = '#fbbf24';
                } else {
                    s.style.color = '#d1d5db';
                }
            });
        });

        // Bind form submission
        modalBody.querySelector('#reviewForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(e.target);
            const rating = parseInt(formData.get('rating'));
            
            if (!rating) {
                authManager.showErrorMessage('Please select a rating');
                return;
            }
            
            const reviewData = {
                book_id: bookId,
                rating: rating,
                comment: formData.get('comment') || null
            };

            try {
                authManager.showLoading();
                await api.createReview(reviewData);
                authManager.hideModal();
                authManager.showSuccessMessage('Review submitted successfully!');
            } catch (error) {
                authManager.showErrorMessage(error.message);
            } finally {
                authManager.hideLoading();
            }
        });

        authManager.showModal();
    }

    clearSearch() {
        document.getElementById('searchInput').value = '';
        this.currentQuery = '';
        this.currentFilters = {};
        
        // Reset filters
        document.getElementById('genreFilter').value = '';
        document.getElementById('sortFilter').value = 'title';
        
        this.loadBooks();
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM Content Loaded - initializing BookShopApp');
    console.log('BookShopApp class available:', typeof BookShopApp);
    console.log('API available:', typeof api !== 'undefined');
    console.log('AuthManager available:', typeof authManager !== 'undefined');
    
    try {
        // Initialize app immediately, don't wait for i18n
        window.app = new BookShopApp();
        console.log('BookShopApp initialized successfully');
    } catch (error) {
        console.error('Failed to initialize BookShopApp:', error);
        console.error('Error details:', error.message);
        console.error('Error stack:', error.stack);
    }
});

// Also try to initialize after a short delay as fallback
setTimeout(() => {
    if (!window.app) {
        console.log('Initializing BookShopApp (fallback)');
        try {
            window.app = new BookShopApp();
            console.log('BookShopApp initialized (fallback)');
        } catch (error) {
            console.error('Failed to initialize BookShopApp (fallback):', error);
        }
    }
}, 1000);

// Final fallback
setTimeout(() => {
    if (!window.app) {
        console.log('Initializing BookShopApp (final fallback)');
        try {
            window.app = new BookShopApp();
            console.log('BookShopApp initialized (final fallback)');
        } catch (error) {
            console.error('Failed to initialize BookShopApp (final fallback):', error);
        }
    }
}, 3000);

// Add some CSS animations
const appStyle = document.createElement('style');
appStyle.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    .toast {
        animation: slideIn 0.3s ease;
    }
    
    .book-card {
        transition: all 0.3s ease;
    }
    
    .book-card:hover {
        transform: translateY(-4px);
    }
    
    .btn {
        transition: all 0.2s ease;
    }
    
    .btn:hover {
        transform: translateY(-1px);
    }
`;
document.head.appendChild(appStyle);

// Simple test to verify JavaScript is working
console.log('App.js loaded successfully');
if (typeof window !== 'undefined') {
    console.log('Window object available');
    if (typeof fetch !== 'undefined') {
        console.log('Fetch API available');
    } else {
        console.log('Fetch API not available');
    }
}

// Add a visible test to the page
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM Content Loaded - adding test content');
    const booksGrid = document.getElementById('booksGrid');
    if (booksGrid) {
        booksGrid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 20px; color: #64748b;">
                <div style="margin-bottom: 10px;">
                    <i class="fas fa-spinner fa-spin" style="font-size: 24px; color: #667eea;"></i>
                </div>
                <div style="margin-bottom: 5px; font-weight: 600;">Loading books...</div>
                <div style="font-size: 12px; color: #94a3b8;">JavaScript is working! Testing app initialization...</div>
                <div style="margin-top: 10px;">
                    <button onclick="testSearch()" style="padding: 8px 16px; background: #667eea; color: white; border: none; border-radius: 4px; cursor: pointer; margin-right: 10px;">
                        Test Search
                    </button>
                    <button onclick="testApp()" style="padding: 8px 16px; background: #059669; color: white; border: none; border-radius: 4px; cursor: pointer;">
                        Test App
                    </button>
                </div>
            </div>
        `;
        console.log('Added loading message to books grid');
    } else {
        console.error('Books grid element not found for test content');
    }
});

// Test function
function testSearch() {
    console.log('Test search function called');
    if (window.app) {
        console.log('App is available, testing search...');
        window.app.performSearch();
    } else {
        console.error('App is not available');
        alert('App is not initialized!');
    }
}

// Test app function
function testApp() {
    console.log('Test app function called');
    console.log('Window.app:', window.app);
    console.log('API available:', typeof api !== 'undefined');
    console.log('AuthManager available:', typeof authManager !== 'undefined');
    
    if (window.app) {
        alert('App is initialized! Check console for details.');
    } else {
        alert('App is NOT initialized! Check console for details.');
    }
}
