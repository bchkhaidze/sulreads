class AdminManager {
    constructor() {
        this.currentTab = 'books';
        this.init();
    }

    init() {
        this.bindEvents();
    }

    bindEvents() {
        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });
    }

    switchTab(tab) {
        // Update active tab
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        const tabBtn = document.querySelector(`[data-tab="${tab}"]`);
        if (tabBtn) {
            tabBtn.classList.add('active');
        }
        
        this.currentTab = tab;
        this.loadTabContent(tab);
    }

    async loadDashboard() {
        // Always load books tab by default
        this.currentTab = 'books';
        this.loadTabContent('books');
    }

    async loadTabContent(tab) {
        const content = document.getElementById('adminContent');
        
        try {
            authManager.showLoading();
            
            switch (tab) {
                case 'books':
                    await this.loadBooksTab(content);
                    break;
                case 'orders':
                    await this.loadOrdersTab(content);
                    break;
                case 'users':
                    await this.loadUsersTab(content);
                    break;
                case 'analytics':
                    await this.loadAnalyticsTab(content);
                    break;
            }
        } catch (error) {
            content.innerHTML = `<p style="color: #ef4444;">Error loading ${tab}: ${error.message}</p>`;
        } finally {
            authManager.hideLoading();
        }
    }

    async loadBooksTab(content) {
        const [books, authors, publishers, genres] = await Promise.all([
            api.getBooks(1, 50),
            api.getAuthors(),
            api.getPublishers(),
            api.getGenres()
        ]);

        // Store books data for bulk operations
        this.books = books;

        content.innerHTML = `
            <div class="admin-section-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <h3>Books Management</h3>
                <div style="display: flex; gap: 12px;">
                    <button class="btn btn-secondary" onclick="adminManager.showBulkUploadModal()">
                        <i class="fas fa-upload"></i> Bulk Upload
                    </button>
                    <button class="btn btn-danger" onclick="adminManager.deleteSelectedBooks()" id="deleteSelectedBtn" style="display: none;">
                        <i class="fas fa-trash"></i> Delete Selected
                    </button>
                    <button class="btn btn-primary" onclick="adminManager.showAddBookModal()">
                        <i class="fas fa-plus"></i> Add Book
                    </button>
                </div>
            </div>

            <div class="books-table" style="background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
                <table style="width: 100%; border-collapse: collapse;">
                    <thead style="background: #f8fafc;">
                        <tr>
                            <th style="padding: 12px; text-align: center; border-bottom: 1px solid #e2e8f0; width: 40px;">
                                <input type="checkbox" id="selectAllBooks" onchange="adminManager.toggleSelectAll(this.checked)">
                            </th>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Title</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Author</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Genre</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Price</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Stock</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${books.map(book => `
                            <tr style="border-bottom: 1px solid #f1f5f9;" data-book-id="${book.id}">
                                <td style="padding: 12px; text-align: center;">
                                    <input type="checkbox" class="book-checkbox" value="${book.id}" onchange="adminManager.updateDeleteButton()">
                                </td>
                                <td style="padding: 12px;">
                                    <div style="font-weight: 500;">${book.title}</div>
                                    <div style="font-size: 12px; color: #64748b;">${book.isbn || 'No ISBN'}</div>
                                </td>
                                <td style="padding: 12px;">${book.author.name}</td>
                                <td style="padding: 12px;">
                                    <span class="book-genre">${book.genre.name}</span>
                                </td>
                                <td style="padding: 12px;">$${book.price.toFixed(2)}</td>
                                <td style="padding: 12px;">
                                    <span style="color: ${book.quantity < 10 ? '#ef4444' : '#059669'}">
                                        ${book.quantity}
                                        ${book.quantity < 10 ? ' (Low)' : ''}
                                    </span>
                                </td>
                                <td style="padding: 12px;">
                                    <div style="display: flex; gap: 8px;">
                                        <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px;" 
                                            onclick="adminManager.editBook(${book.id})">
                                            <i class="fas fa-edit"></i>
                                        </button>
                                        <button class="btn" style="padding: 4px 8px; font-size: 12px; background: #ef4444; color: white;" 
                                            onclick="adminManager.deleteBook(${book.id})">
                                            <i class="fas fa-trash"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;

        // Store data for modals
        this.authors = authors;
        this.publishers = publishers;
        this.genres = genres;
    }

    async loadOrdersTab(content) {
        const orders = await api.getAllOrders();

        content.innerHTML = `
            <div class="admin-section-header" style="margin-bottom: 20px;">
                <h3>Orders Management</h3>
            </div>

            <div class="orders-table" style="background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
                <table style="width: 100%; border-collapse: collapse;">
                    <thead style="background: #f8fafc;">
                        <tr>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Order #</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Customer</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Total</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Status</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Date</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${orders.map(order => `
                            <tr style="border-bottom: 1px solid #f1f5f9;">
                                <td style="padding: 12px; font-weight: 500;">${order.order_number}</td>
                                <td style="padding: 12px;">${order.user.username}</td>
                                <td style="padding: 12px;">$${order.total_amount.toFixed(2)}</td>
                                <td style="padding: 12px;">
                                    <select onchange="adminManager.updateOrderStatus(${order.id}, this.value)" 
                                        style="padding: 4px 8px; border: 1px solid #e2e8f0; border-radius: 4px;">
                                        <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
                                        <option value="confirmed" ${order.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                                        <option value="shipped" ${order.status === 'shipped' ? 'selected' : ''}>Shipped</option>
                                        <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Delivered</option>
                                        <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                                    </select>
                                </td>
                                <td style="padding: 12px;">${new Date(order.created_at).toLocaleDateString()}</td>
                                <td style="padding: 12px;">
                                    <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px;" 
                                        onclick="adminManager.viewOrder(${order.id})">
                                        <i class="fas fa-eye"></i> View
                                    </button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    async loadUsersTab(content) {
        const users = await api.getUsers();

        content.innerHTML = `
            <div class="admin-section-header" style="margin-bottom: 20px;">
                <h3>Users Management</h3>
            </div>

            <div class="users-table" style="background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
                <table style="width: 100%; border-collapse: collapse;">
                    <thead style="background: #f8fafc;">
                        <tr>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Username</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Email</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Full Name</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Status</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Admin</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0;">Joined</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${users.map(user => `
                            <tr style="border-bottom: 1px solid #f1f5f9;">
                                <td style="padding: 12px; font-weight: 500;">${user.username}</td>
                                <td style="padding: 12px;">${user.email}</td>
                                <td style="padding: 12px;">${user.full_name || '-'}</td>
                                <td style="padding: 12px;">
                                    <span style="color: ${user.is_active ? '#059669' : '#ef4444'}">
                                        ${user.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                </td>
                                <td style="padding: 12px;">
                                    <span style="color: ${user.is_admin ? '#667eea' : '#64748b'}">
                                        ${user.is_admin ? 'Yes' : 'No'}
                                    </span>
                                </td>
                                <td style="padding: 12px;">${new Date(user.created_at).toLocaleDateString()}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    async loadAnalyticsTab(content) {
        const analytics = await api.getAnalytics();

        content.innerHTML = `
            <div class="admin-section-header" style="margin-bottom: 20px;">
                <h3>Analytics Overview</h3>
            </div>

            <div class="admin-stats">
                <div class="stat-card">
                    <div class="stat-value">${analytics.total_books}</div>
                    <div class="stat-label">Total Books</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${analytics.total_users}</div>
                    <div class="stat-label">Total Users</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${analytics.low_stock_books}</div>
                    <div class="stat-label">Low Stock Books</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value" style="color: ${analytics.elasticsearch_status ? '#10b981' : '#ef4444'}">
                        ${analytics.elasticsearch_status ? 'Online' : 'Offline'}
                    </div>
                    <div class="stat-label">ElasticSearch</div>
                </div>
            </div>

            <div style="background: white; padding: 24px; border-radius: 8px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
                <h4 style="margin-bottom: 16px;">System Status</h4>
                <div style="display: grid; gap: 12px;">
                    <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">
                        <span>Database Connection:</span>
                        <span style="color: #10b981;">✓ Connected</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">
                        <span>ElasticSearch:</span>
                        <span style="color: ${analytics.elasticsearch_status ? '#10b981' : '#ef4444'}">
                            ${analytics.elasticsearch_status ? '✓ Connected' : '✗ Disconnected'}
                        </span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 8px 0;">
                        <span>API Status:</span>
                        <span style="color: #10b981;">✓ Operational</span>
                    </div>
                </div>
            </div>
        `;
    }

    showAddBookModal() {
        const modalBody = document.getElementById('modalBody');
        
        // Store the add book modal content for restoration
        this.addBookModalContent = `
            <h2 style="margin-bottom: 20px;">Add New Book</h2>
            <form id="addBookForm">
                <div class="form-group">
                    <label for="bookTitle">Title:</label>
                    <input type="text" id="bookTitle" name="title" required>
                </div>
                
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
                    <div class="form-group">
                        <label for="bookAuthor">Author:</label>
                        <div style="display: flex; gap: 8px;">
                            <select id="bookAuthor" name="author_id" required style="flex: 1;">
                                <option value="">Select Author</option>
                                ${this.authors.map(author => 
                                    `<option value="${author.id}">${author.name}</option>`
                                ).join('')}
                            </select>
                            <button type="button" class="btn btn-secondary" onclick="adminManager.showAddAuthorModal()" style="padding: 8px 12px; font-size: 12px;">
                                <i class="fas fa-plus"></i>
                            </button>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label for="bookGenre">Genre:</label>
                        <div style="display: flex; gap: 8px;">
                            <select id="bookGenre" name="genre_id" required style="flex: 1;">
                                <option value="">Select Genre</option>
                                ${this.genres.map(genre => 
                                    `<option value="${genre.id}">${genre.name}</option>`
                                ).join('')}
                            </select>
                            <button type="button" class="btn btn-secondary" onclick="adminManager.showAddGenreModal()" style="padding: 8px 12px; font-size: 12px;">
                                <i class="fas fa-plus"></i>
                            </button>
                        </div>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="bookPublisher">Publisher:</label>
                    <div style="display: flex; gap: 8px;">
                        <select id="bookPublisher" name="publisher_id" required style="flex: 1;">
                            <option value="">Select Publisher</option>
                            ${this.publishers.map(publisher => 
                                `<option value="${publisher.id}">${publisher.name}</option>`
                            ).join('')}
                        </select>
                        <button type="button" class="btn btn-secondary" onclick="adminManager.showAddPublisherModal()" style="padding: 8px 12px; font-size: 12px;">
                            <i class="fas fa-plus"></i>
                        </button>
                    </div>
                </div>
                
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
                    <div class="form-group">
                        <label for="bookPrice">Price:</label>
                        <input type="number" id="bookPrice" name="price" step="0.01" min="0" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="bookQuantity">Quantity:</label>
                        <input type="number" id="bookQuantity" name="quantity" min="0" value="0" required>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="bookISBN">ISBN:</label>
                    <input type="text" id="bookISBN" name="isbn">
                </div>
                
                <div class="form-group">
                    <label for="bookDescription">Description:</label>
                    <textarea id="bookDescription" name="description" rows="3"></textarea>
                </div>
                
                <div style="display: flex; gap: 12px; margin-top: 20px;">
                    <button type="button" class="btn btn-secondary" style="flex: 1;" onclick="authManager.hideModal()">
                        Cancel
                    </button>
                    <button type="submit" class="btn btn-primary" style="flex: 1;">
                        Add Book
                    </button>
                </div>
            </form>
        `;

        modalBody.innerHTML = this.addBookModalContent;
        this.bindAddBookFormEvents();
        authManager.showModal();
    }

    showBulkUploadModal() {
        const modalBody = document.getElementById('modalBody');
        
        modalBody.innerHTML = `
            <h2 style="margin-bottom: 20px;">Bulk Upload Books</h2>
            
            <div style="background: #f0f4ff; padding: 16px; border-radius: 8px; margin-bottom: 20px;">
                <h4 style="color: #667eea; margin-bottom: 8px;">
                    <i class="fas fa-info-circle"></i> Upload Instructions
                </h4>
                <p style="font-size: 14px; color: #64748b; margin-bottom: 8px;">
                    Upload a CSV or JSON file with the following columns:
                </p>
                <ul style="font-size: 14px; color: #64748b; margin-left: 20px;">
                    <li>title (required)</li>
                    <li>author_name (required)</li>
                    <li>publisher_name (required)</li>
                    <li>genre_name (required)</li>
                    <li>price (required)</li>
                    <li>quantity (optional, default: 0)</li>
                    <li>description (optional)</li>
                    <li>isbn (optional)</li>
                </ul>
            </div>
            
            <form id="bulkUploadForm">
                <div class="form-group">
                    <label for="uploadFile">Select File (CSV or JSON):</label>
                    <input type="file" id="uploadFile" name="file" accept=".csv,.json" required 
                        style="width: 100%; padding: 12px; border: 2px dashed #e2e8f0; border-radius: 8px; text-align: center;"
                        onchange="adminManager.previewFile(this)">
                </div>
                
                <div id="filePreview" style="display: none; margin-top: 16px;">
                    <h4 style="margin-bottom: 12px; color: #374151;">File Preview</h4>
                    <div id="previewContent" style="background: #f9fafb; padding: 12px; border-radius: 6px; max-height: 200px; overflow-y: auto; font-family: monospace; font-size: 12px;"></div>
                </div>
                
                <div style="display: flex; gap: 12px; margin-top: 20px;">
                    <button type="button" class="btn btn-secondary" style="flex: 1;" onclick="authManager.hideModal()">
                        Cancel
                    </button>
                    <button type="submit" class="btn btn-primary" style="flex: 1;">
                        Upload Books
                    </button>
                </div>
            </form>
        `;

        document.getElementById('bulkUploadForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(e.target);
            const file = formData.get('file');

            console.log('=== FRONTEND DEBUG ===');
            console.log('File object:', file);
            console.log('File name:', file ? file.name : 'No file');
            console.log('File size:', file ? file.size : 'No file');
            console.log('File type:', file ? file.type : 'No file');

            if (!file) {
                authManager.showErrorMessage('Please select a file');
                return;
            }

            try {
                authManager.showLoading();
                console.log('Calling api.bulkUploadBooks with file:', file);
                const result = await api.bulkUploadBooks(file);
                console.log('API response:', result);
                authManager.hideModal();
                authManager.showSuccessMessage(`Successfully uploaded ${result.created_count} books!`);
                
                if (result.error_count > 0) {
                    console.log('Upload errors:', result.errors);
                }
                
                this.loadBooksTab(document.getElementById('adminContent'));
            } catch (error) {
                console.error('Upload error:', error);
                authManager.showErrorMessage(error.message);
            } finally {
                authManager.hideLoading();
            }
        });

        authManager.showModal();
    }

    async updateOrderStatus(orderId, status) {
        try {
            await api.updateOrderStatus(orderId, status);
            authManager.showSuccessMessage('Order status updated successfully!');
        } catch (error) {
            authManager.showErrorMessage(error.message);
            // Reload to reset the dropdown
            this.loadOrdersTab(document.getElementById('adminContent'));
        }
    }

    async deleteBook(bookId) {
        if (!confirm('Are you sure you want to delete this book?')) {
            return;
        }

        try {
            authManager.showLoading();
            await api.deleteBook(bookId);
            authManager.showSuccessMessage('Book deleted successfully!');
            
            // Refresh the entire books tab to ensure UI is in sync with database
            await this.loadBooksTab(document.getElementById('adminContent'));
        } catch (error) {
            authManager.showErrorMessage(error.message);
        } finally {
            authManager.hideLoading();
        }
    }

    toggleSelectAll(checked) {
        const checkboxes = document.querySelectorAll('.book-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = checked;
        });
        this.updateDeleteButton();
    }

    updateDeleteButton() {
        const checkboxes = document.querySelectorAll('.book-checkbox:checked');
        const deleteBtn = document.getElementById('deleteSelectedBtn');
        
        if (checkboxes.length > 0) {
            deleteBtn.style.display = 'inline-block';
            deleteBtn.textContent = `Delete Selected (${checkboxes.length})`;
        } else {
            deleteBtn.style.display = 'none';
        }
    }

    async deleteSelectedBooks() {
        const checkboxes = document.querySelectorAll('.book-checkbox:checked');
        const selectedIds = Array.from(checkboxes).map(cb => parseInt(cb.value));
        
        if (selectedIds.length === 0) {
            authManager.showErrorMessage('No books selected for deletion');
            return;
        }

        const confirmMessage = selectedIds.length === 1 
            ? 'Are you sure you want to delete this book?' 
            : `Are you sure you want to delete ${selectedIds.length} books?`;

        if (!confirm(confirmMessage)) {
            return;
        }

        try {
            authManager.showLoading();
            
            // Delete books one by one
            for (const bookId of selectedIds) {
                await api.deleteBook(bookId);
            }
            
            authManager.showSuccessMessage(`Successfully deleted ${selectedIds.length} book(s)!`);
            
            // Refresh the entire books tab to ensure UI is in sync with database
            await this.loadBooksTab(document.getElementById('adminContent'));
            
        } catch (error) {
            authManager.showErrorMessage(`Error deleting books: ${error.message}`);
        } finally {
            authManager.hideLoading();
        }
    }

    showAddAuthorModal() {
        const modalBody = document.getElementById('modalBody');
        
        // Store the current modal content to restore it later
        const currentContent = modalBody.innerHTML;
        
        modalBody.innerHTML = `
            <h2 style="margin-bottom: 20px;">Add New Author</h2>
            <form id="addAuthorForm">
                <div class="form-group">
                    <label for="authorName">Author Name:</label>
                    <input type="text" id="authorName" name="name" required>
                </div>
                
                <div class="form-group">
                    <label for="authorBiography">Biography (optional):</label>
                    <textarea id="authorBiography" name="biography" rows="3" 
                        placeholder="Brief biography of the author..."></textarea>
                </div>
                
                <div style="display: flex; gap: 12px; margin-top: 20px;">
                    <button type="button" class="btn btn-secondary" style="flex: 1;" onclick="adminManager.restoreAddBookModal()">
                        Cancel
                    </button>
                    <button type="submit" class="btn btn-primary" style="flex: 1;">
                        Add Author
                    </button>
                </div>
            </form>
        `;

        document.getElementById('addAuthorForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(e.target);
            const authorData = {
                name: formData.get('name'),
                biography: formData.get('biography') || null
            };

            try {
                authManager.showLoading();
                const newAuthor = await api.createAuthor(authorData);
                
                // Add to authors list and update dropdown
                this.authors.push(newAuthor);
                this.updateAuthorDropdown();
                
                // Restore the add book modal instead of closing
                this.restoreAddBookModal();
                authManager.showSuccessMessage('Author added successfully!');
            } catch (error) {
                authManager.showErrorMessage(error.message);
            } finally {
                authManager.hideLoading();
            }
        });
    }

    showAddPublisherModal() {
        const modalBody = document.getElementById('modalBody');
        
        // Store the current modal content to restore it later
        const currentContent = modalBody.innerHTML;
        
        modalBody.innerHTML = `
            <h2 style="margin-bottom: 20px;">Add New Publisher</h2>
            <form id="addPublisherForm">
                <div class="form-group">
                    <label for="publisherName">Publisher Name:</label>
                    <input type="text" id="publisherName" name="name" required>
                </div>
                
                <div class="form-group">
                    <label for="publisherAddress">Address (optional):</label>
                    <textarea id="publisherAddress" name="address" rows="2" 
                        placeholder="Publisher address..."></textarea>
                </div>
                
                <div class="form-group">
                    <label for="publisherWebsite">Website (optional):</label>
                    <input type="url" id="publisherWebsite" name="website" 
                        placeholder="https://example.com">
                </div>
                
                <div style="display: flex; gap: 12px; margin-top: 20px;">
                    <button type="button" class="btn btn-secondary" style="flex: 1;" onclick="adminManager.restoreAddBookModal()">
                        Cancel
                    </button>
                    <button type="submit" class="btn btn-primary" style="flex: 1;">
                        Add Publisher
                    </button>
                </div>
            </form>
        `;

        document.getElementById('addPublisherForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(e.target);
            const publisherData = {
                name: formData.get('name'),
                address: formData.get('address') || null,
                website: formData.get('website') || null
            };

            try {
                authManager.showLoading();
                const newPublisher = await api.createPublisher(publisherData);
                
                // Add to publishers list and update dropdown
                this.publishers.push(newPublisher);
                this.updatePublisherDropdown();
                
                // Restore the add book modal instead of closing
                this.restoreAddBookModal();
                authManager.showSuccessMessage('Publisher added successfully!');
            } catch (error) {
                authManager.showErrorMessage(error.message);
            } finally {
                authManager.hideLoading();
            }
        });
    }

    showAddGenreModal() {
        const modalBody = document.getElementById('modalBody');
        
        // Store the current modal content to restore it later
        const currentContent = modalBody.innerHTML;
        
        modalBody.innerHTML = `
            <h2 style="margin-bottom: 20px;">Add New Genre</h2>
            <form id="addGenreForm">
                <div class="form-group">
                    <label for="genreName">Genre Name:</label>
                    <input type="text" id="genreName" name="name" required>
                </div>
                
                <div class="form-group">
                    <label for="genreDescription">Description (optional):</label>
                    <textarea id="genreDescription" name="description" rows="3" 
                        placeholder="Brief description of the genre..."></textarea>
                </div>
                
                <div style="display: flex; gap: 12px; margin-top: 20px;">
                    <button type="button" class="btn btn-secondary" style="flex: 1;" onclick="adminManager.restoreAddBookModal()">
                        Cancel
                    </button>
                    <button type="submit" class="btn btn-primary" style="flex: 1;">
                        Add Genre
                    </button>
                </div>
            </form>
        `;

        document.getElementById('addGenreForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(e.target);
            const genreData = {
                name: formData.get('name'),
                description: formData.get('description') || null
            };

            try {
                authManager.showLoading();
                const newGenre = await api.createGenre(genreData);
                
                // Add to genres list and update dropdown
                this.genres.push(newGenre);
                this.updateGenreDropdown();
                
                // Restore the add book modal instead of closing
                this.restoreAddBookModal();
                authManager.showSuccessMessage('Genre added successfully!');
            } catch (error) {
                authManager.showErrorMessage(error.message);
            } finally {
                authManager.hideLoading();
            }
        });
    }

    updateAuthorDropdown() {
        const dropdown = document.getElementById('bookAuthor');
        if (dropdown) {
            const selectedValue = dropdown.value;
            dropdown.innerHTML = '<option value="">Select Author</option>' +
                this.authors.map(author => 
                    `<option value="${author.id}" ${selectedValue == author.id ? 'selected' : ''}>${author.name}</option>`
                ).join('');
        }
    }

    updatePublisherDropdown() {
        const dropdown = document.getElementById('bookPublisher');
        if (dropdown) {
            const selectedValue = dropdown.value;
            dropdown.innerHTML = '<option value="">Select Publisher</option>' +
                this.publishers.map(publisher => 
                    `<option value="${publisher.id}" ${selectedValue == publisher.id ? 'selected' : ''}>${publisher.name}</option>`
                ).join('');
        }
    }

    updateGenreDropdown() {
        const dropdown = document.getElementById('bookGenre');
        if (dropdown) {
            const selectedValue = dropdown.value;
            dropdown.innerHTML = '<option value="">Select Genre</option>' +
                this.genres.map(genre => 
                    `<option value="${genre.id}" ${selectedValue == genre.id ? 'selected' : ''}>${genre.name}</option>`
                ).join('');
        }
    }

    restoreAddBookModal() {
        const modalBody = document.getElementById('modalBody');
        if (this.addBookModalContent) {
            modalBody.innerHTML = this.addBookModalContent;
            this.bindAddBookFormEvents();
        }
    }

    previewFile(input) {
        const file = input.files[0];
        if (!file) return;
        
        const previewDiv = document.getElementById('filePreview');
        const previewContent = document.getElementById('previewContent');
        
        if (file.name.endsWith('.json')) {
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    const jsonData = JSON.parse(e.target.result);
                    let booksData = [];
                    let structure = '';
                    
                    if (Array.isArray(jsonData)) {
                        booksData = jsonData;
                        structure = 'Direct array of books';
                    } else if (jsonData.books && Array.isArray(jsonData.books)) {
                        booksData = jsonData.books;
                        structure = 'Nested structure with "books" key';
                    } else {
                        previewContent.innerHTML = '❌ Invalid JSON structure. Expected array of books or object with "books" key.';
                        previewDiv.style.display = 'block';
                        return;
                    }
                    
                    let preview = `📁 File: ${file.name}\n`;
                    preview += `📊 Structure: ${structure}\n`;
                    preview += `📚 Books found: ${booksData.length}\n\n`;
                    
                    // Show first 3 books as preview
                    preview += '📖 Sample books:\n';
                    booksData.slice(0, 3).forEach((book, idx) => {
                        preview += `\n${idx + 1}. ${book.title || 'No title'}\n`;
                        preview += `   Author: ${book.author_name || 'No author'}\n`;
                        preview += `   Publisher: ${book.publisher_name || 'No publisher'}\n`;
                        preview += `   Genre: ${book.genre_name || 'No genre'}\n`;
                        preview += `   Price: $${book.price || 'No price'}\n`;
                        preview += `   Quantity: ${book.quantity || 0}\n`;
                    });
                    
                    if (booksData.length > 3) {
                        preview += `\n... and ${booksData.length - 3} more books`;
                    }
                    
                    previewContent.innerHTML = preview.replace(/\n/g, '<br>');
                    previewDiv.style.display = 'block';
                    
                } catch (error) {
                    previewContent.innerHTML = `❌ Error parsing JSON: ${error.message}`;
                    previewDiv.style.display = 'block';
                }
            };
            reader.readAsText(file);
        } else if (file.name.endsWith('.csv')) {
            const reader = new FileReader();
            reader.onload = function(e) {
                const lines = e.target.result.split('\n');
                const headers = lines[0].split(',');
                const dataLines = lines.slice(1).filter(line => line.trim());
                
                let preview = `📁 File: ${file.name}\n`;
                preview += `📊 Structure: CSV file\n`;
                preview += `📚 Books found: ${dataLines.length}\n\n`;
                preview += `📋 Headers: ${headers.join(', ')}\n\n`;
                
                // Show first 3 rows as preview
                preview += '📖 Sample data:\n';
                dataLines.slice(0, 3).forEach((line, idx) => {
                    const values = line.split(',');
                    preview += `\n${idx + 1}. ${values[0] || 'No title'}\n`;
                    if (values[1]) preview += `   Author: ${values[1]}\n`;
                    if (values[2]) preview += `   Publisher: ${values[2]}\n`;
                    if (values[3]) preview += `   Genre: ${values[3]}\n`;
                    if (values[4]) preview += `   Price: $${values[4]}\n`;
                });
                
                if (dataLines.length > 3) {
                    preview += `\n... and ${dataLines.length - 3} more rows`;
                }
                
                previewContent.innerHTML = preview.replace(/\n/g, '<br>');
                previewDiv.style.display = 'block';
            };
            reader.readAsText(file);
        }
    }

    bindAddBookFormEvents() {
        const form = document.getElementById('addBookForm');
        if (form) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                
                const formData = new FormData(e.target);
                const bookData = {
                    title: formData.get('title'),
                    author_id: parseInt(formData.get('author_id')),
                    publisher_id: parseInt(formData.get('publisher_id')),
                    genre_id: parseInt(formData.get('genre_id')),
                    price: parseFloat(formData.get('price')),
                    quantity: parseInt(formData.get('quantity')),
                    isbn: formData.get('isbn'),
                    description: formData.get('description'),
                };

                try {
                    authManager.showLoading();
                    await api.createBook(bookData);
                    authManager.hideModal();
                    authManager.showSuccessMessage('Book added successfully!');
                    this.loadBooksTab(document.getElementById('adminContent'));
                } catch (error) {
                    authManager.showErrorMessage(error.message);
                } finally {
                    authManager.hideLoading();
                }
            });
        }
    }
}

// Global admin manager instance
const adminManager = new AdminManager();
