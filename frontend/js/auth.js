class AuthManager {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    init() {
        const token = localStorage.getItem('token');
        if (token) {
            // Decode JWT to get user info (simple base64 decode)
            try {
                const payload = JSON.parse(atob(token.split('.')[1]));
                this.currentUser = { username: payload.sub };
                this.updateUI();
            } catch (error) {
                this.logout();
            }
        }
        
        this.bindEvents();
    }

    bindEvents() {
        document.getElementById('loginBtn').addEventListener('click', () => {
            this.showLoginModal();
        });

        document.getElementById('registerBtn').addEventListener('click', () => {
            this.showRegisterModal();
        });

        document.getElementById('logoutBtn').addEventListener('click', () => {
            this.logout();
        });
    }

    showLoginModal() {
        const modalBody = document.getElementById('modalBody');
        modalBody.innerHTML = `
            <h2 style="margin-bottom: 20px;">Login</h2>
            <form id="loginForm">
                <div class="form-group">
                    <label for="loginUsername">Username:</label>
                    <input type="text" id="loginUsername" name="username" required>
                </div>
                <div class="form-group">
                    <label for="loginPassword">Password:</label>
                    <input type="password" id="loginPassword" name="password" required>
                </div>
                <button type="submit" class="btn btn-primary" style="width: 100%;">Login</button>
            </form>
            <p style="margin-top: 16px; text-align: center;">
                Don't have an account? 
                <a href="#" id="switchToRegister" style="color: #667eea;">Register here</a>
            </p>
        `;

        document.getElementById('loginForm').addEventListener('submit', (e) => {
            this.handleLogin(e);
        });

        document.getElementById('switchToRegister').addEventListener('click', (e) => {
            e.preventDefault();
            this.showRegisterModal();
        });

        this.showModal();
    }

    showRegisterModal() {
        const modalBody = document.getElementById('modalBody');
        modalBody.innerHTML = `
            <h2 style="margin-bottom: 20px;">Register</h2>
            <form id="registerForm">
                <div class="form-group">
                    <label for="registerEmail">Email:</label>
                    <input type="email" id="registerEmail" name="email" required>
                </div>
                <div class="form-group">
                    <label for="registerUsername">Username:</label>
                    <input type="text" id="registerUsername" name="username" required>
                </div>
                <div class="form-group">
                    <label for="registerFullName">Full Name:</label>
                    <input type="text" id="registerFullName" name="full_name">
                </div>
                <div class="form-group">
                    <label for="registerPassword">Password:</label>
                    <input type="password" id="registerPassword" name="password" required>
                </div>
                <div class="form-group">
                    <label for="registerConfirmPassword">Confirm Password:</label>
                    <input type="password" id="registerConfirmPassword" name="confirmPassword" required>
                </div>
                <button type="submit" class="btn btn-primary" style="width: 100%;">Register</button>
            </form>
            <p style="margin-top: 16px; text-align: center;">
                Already have an account? 
                <a href="#" id="switchToLogin" style="color: #667eea;">Login here</a>
            </p>
        `;

        document.getElementById('registerForm').addEventListener('submit', (e) => {
            this.handleRegister(e);
        });

        document.getElementById('switchToLogin').addEventListener('click', (e) => {
            e.preventDefault();
            this.showLoginModal();
        });

        this.showModal();
    }

    async handleLogin(event) {
        event.preventDefault();
        
        const formData = new FormData(event.target);
        const loginData = {
            username: formData.get('username'),
            password: formData.get('password'),
        };

        try {
            this.showLoading();
            const response = await api.login(loginData);
            
            api.setToken(response.access_token);
            this.currentUser = { username: loginData.username };
            
            this.updateUI();
            this.hideModal();
            this.showSuccessMessage('Logged in successfully!');
            
            // Refresh cart and check admin status
            await cartManager.loadCart();
            await this.checkAdminStatus();
            
            // If user is admin, show admin panel directly
            if (this.currentUser.isAdmin) {
                this.showAdminPanel();
            }
            
        } catch (error) {
            this.showErrorMessage(error.message);
        } finally {
            this.hideLoading();
        }
    }

    async handleRegister(event) {
        event.preventDefault();
        
        const formData = new FormData(event.target);
        const password = formData.get('password');
        const confirmPassword = formData.get('confirmPassword');

        if (password !== confirmPassword) {
            this.showErrorMessage('Passwords do not match');
            return;
        }

        const registerData = {
            email: formData.get('email'),
            username: formData.get('username'),
            full_name: formData.get('full_name'),
            password: password,
        };

        try {
            this.showLoading();
            await api.register(registerData);
            
            this.showSuccessMessage('Registration successful! Please login.');
            this.showLoginModal();
            
        } catch (error) {
            this.showErrorMessage(error.message);
        } finally {
            this.hideLoading();
        }
    }

    logout() {
        api.clearToken();
        this.currentUser = null;
        this.updateUI();
        cartManager.clearCartUI();
        this.showSuccessMessage('Logged out successfully!');
        
        // Hide admin section if visible and show customer view
        document.getElementById('adminSection').style.display = 'none';
        document.getElementById('heroSection').style.display = 'block';
        document.getElementById('booksSection').style.display = 'block';
        
        // Reload books
        if (window.app) {
            app.loadBooks();
        }
    }

    updateUI() {
        const authButtons = document.getElementById('authButtons');
        const userMenu = document.getElementById('userMenu');
        const userGreeting = document.getElementById('userGreeting');

        if (this.currentUser) {
            authButtons.style.display = 'none';
            userMenu.style.display = 'flex';
            userGreeting.textContent = `Hello, ${this.currentUser.username}!`;
            
            this.checkAdminStatus();
        } else {
            authButtons.style.display = 'flex';
            userMenu.style.display = 'none';
        }
    }

    async checkAdminStatus() {
        try {
            // Try to access admin endpoint to check if user is admin
            const analytics = await api.getAnalytics();
            this.currentUser.isAdmin = true;
            this.showAdminButton();
            return true;
        } catch (error) {
            this.currentUser.isAdmin = false;
            return false;
        }
    }

    showAdminButton() {
        // Add admin button if not exists
        let adminBtn = document.getElementById('adminBtn');
        if (!adminBtn) {
            adminBtn = document.createElement('button');
            adminBtn.id = 'adminBtn';
            adminBtn.className = 'btn btn-secondary';
            adminBtn.textContent = 'Admin Panel';
            adminBtn.style.marginRight = '10px';
            
            adminBtn.addEventListener('click', () => {
                this.showAdminPanel();
            });
            
            document.getElementById('userMenu').insertBefore(adminBtn, document.getElementById('logoutBtn'));
        }
    }

    showAdminPanel() {
        document.getElementById('heroSection').style.display = 'none';
        document.getElementById('booksSection').style.display = 'none';
        document.getElementById('adminSection').style.display = 'block';
        
        // Load admin data
        if (window.adminManager) {
            adminManager.loadDashboard();
        }
    }

    showCustomerView() {
        document.getElementById('adminSection').style.display = 'none';
        document.getElementById('heroSection').style.display = 'block';
        document.getElementById('booksSection').style.display = 'block';
        
        // Reload books
        if (window.app) {
            app.loadBooks();
        }
    }

    isLoggedIn() {
        return !!this.currentUser;
    }

    isAdmin() {
        return this.currentUser && this.currentUser.isAdmin;
    }

    showModal() {
        document.getElementById('modal').style.display = 'block';
    }

    hideModal() {
        document.getElementById('modal').style.display = 'none';
    }

    showLoading() {
        document.getElementById('loading').style.display = 'flex';
    }

    hideLoading() {
        document.getElementById('loading').style.display = 'none';
    }

    showSuccessMessage(message) {
        // Simple toast notification
        const toast = document.createElement('div');
        toast.className = 'toast success';
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #10b981;
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            z-index: 1000;
            animation: slideIn 0.3s ease;
        `;
        toast.textContent = message;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 3000);
    }

    showErrorMessage(message) {
        const toast = document.createElement('div');
        toast.className = 'toast error';
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #ef4444;
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            z-index: 1000;
            animation: slideIn 0.3s ease;
        `;
        toast.textContent = message;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 5000);
    }
}

// Global auth manager instance
const authManager = new AuthManager();
