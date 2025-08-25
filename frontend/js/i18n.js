class I18nManager {
    constructor() {
        this.currentLanguage = localStorage.getItem('language') || 'en';
        this.translations = {};
        this.init();
    }

    async init() {
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            await new Promise(resolve => {
                document.addEventListener('DOMContentLoaded', resolve);
            });
        }
        
        // Load translation files
        await this.loadTranslations();
        this.updateUI();
        this.bindEvents();
    }

    async loadTranslations() {
        try {
            // Load both language files
            await Promise.all([
                this.loadScript('js/lang/en.js'),
                this.loadScript('js/lang/ge.js')
            ]);
            
            // Wait longer for scripts to execute and set global variables
            await new Promise(resolve => setTimeout(resolve, 500));
            
            // Set translations
            this.translations = {
                en: window.en || {},
                ge: window.ge || {}
            };
            
            console.log('Loaded translations:', this.translations);
            
            // Fallback English translations if Georgian not loaded
            if (!this.translations.ge || Object.keys(this.translations.ge).length === 0) {
                this.translations.ge = this.translations.en;
            }
            
            // If still no translations, use fallback
            if (!this.translations.en || Object.keys(this.translations.en).length === 0) {
                console.log('Using fallback translations');
                this.createFallbackTranslations();
            }
            
        } catch (error) {
            console.error('Failed to load translations:', error);
            // Create basic fallback translations
            this.createFallbackTranslations();
        }
        
        // Always ensure we have translations
        if (!this.translations.en || Object.keys(this.translations.en).length === 0) {
            console.log('No translations loaded, using embedded fallback');
            this.createFallbackTranslations();
        }
    }

    createFallbackTranslations() {
        this.translations = {
            en: {
                "bookshop": "BookShop",
                "search_placeholder": "Search books, authors, genres...",
                "hero_title": "Discover Your Next Great Read",
                "hero_subtitle": "Explore thousands of books from bestselling authors and emerging voices",
                "hero_search_placeholder": "What are you looking for?",
                "search_books": "Search Books",
                "featured_books": "Featured Books",
                "all_genres": "All Genres",
                "sort_by_title": "Sort by Title",
                "sort_by_price": "Sort by Price",
                "sort_by_author": "Sort by Author",
                "login": "Login",
                "register": "Register",
                "logout": "Logout",
                "cart": "Cart",
                "shopping_cart": "Shopping Cart",
                "proceed_checkout": "Proceed to Checkout",
                "admin_panel": "Admin Panel"
            },
            ge: {
                "bookshop": "წიგნების მაღაზია",
                "search_placeholder": "მოძებნეთ წიგნები, ავტორები, ჟანრები...",
                "hero_title": "აღმოაჩინეთ თქვენი შემდეგი საუკეთესო კითხვა",
                "hero_subtitle": "შეისწავლეთ ათასობით წიგნი ბესტსელერ ავტორებისა და ახალი ხმების მხრიდან",
                "hero_search_placeholder": "რას ეძებთ?",
                "search_books": "წიგნების ძებნა",
                "featured_books": "გამორჩეული წიგნები",
                "all_genres": "ყველა ჟანრი",
                "sort_by_title": "დახარისხება სათაურით",
                "sort_by_price": "დახარისხება ფასით",
                "sort_by_author": "დახარისხება ავტორით",
                "login": "შესვლა",
                "register": "რეგისტრაცია",
                "logout": "გასვლა",
                "cart": "კალათა",
                "shopping_cart": "სავაჭრო კალათა",
                "proceed_checkout": "გადახდისკენ",
                "admin_panel": "ადმინისტრატორის პანელი"
            }
        };
    }

    loadScript(src) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    bindEvents() {
        // Add language switcher to navigation
        this.addLanguageSwitcher();
        
        // Fallback: try to add language switcher again after a short delay
        setTimeout(() => {
            if (!document.getElementById('languageSelect')) {
                console.log('Retrying to add language switcher...');
                this.addLanguageSwitcher();
            }
        }, 1000);
        
        // Retry UI update after a delay to ensure translations are loaded
        setTimeout(() => {
            console.log('Retrying UI update...');
            this.updateUI();
        }, 2000);
    }

    addLanguageSwitcher() {
        // Check if language switcher already exists
        const languageSelect = document.getElementById('languageSelect');
        
        if (!languageSelect) {
            console.error('Language select element not found');
            return;
        }
        
        // Set the current language
        languageSelect.value = this.currentLanguage;
        
        // Bind change event
        languageSelect.addEventListener('change', (e) => {
            this.changeLanguage(e.target.value);
        });
        
        console.log('Language switcher initialized successfully');
    }

    changeLanguage(language) {
        this.currentLanguage = language;
        localStorage.setItem('language', language);
        this.updateUI();
        
        // Reload any dynamic content that needs translation
        if (window.app) {
            app.loadBooks();
        }
    }

    t(key, defaultText = null) {
        const translations = this.translations[this.currentLanguage];
        if (translations && translations[key]) {
            return translations[key];
        }
        
        // Fallback to English if current language doesn't have the key
        if (this.currentLanguage !== 'en' && this.translations.en && this.translations.en[key]) {
            return this.translations.en[key];
        }
        
        // Return default text or the key itself
        return defaultText || key;
    }

    updateUI() {
        // Update static text elements
        this.updateStaticTexts();
        
        // Update placeholders
        this.updatePlaceholders();
        
        // Update dynamic content
        this.updateDynamicContent();
    }

    updateStaticTexts() {
        const elementsToTranslate = [
            // Navigation
            { selector: '.nav-logo span', key: 'bookshop' },
            { selector: '#loginBtn', key: 'login' },
            { selector: '#registerBtn', key: 'register' },
            { selector: '#logoutBtn', key: 'logout' },
            { selector: '#adminBtn', key: 'admin_panel' },
            
            // Hero section
            { selector: '.hero-content h1', key: 'hero_title' },
            { selector: '.hero-content p', key: 'hero_subtitle' },
            { selector: '.hero-search button', key: 'search_books' },
            
            // Books section
            { selector: '#sectionTitle', key: 'featured_books' },
            
            // Cart
            { selector: '.cart-header h3', key: 'shopping_cart' },
            { selector: '#checkoutBtn', key: 'proceed_checkout' },
            
            // Filter options
            { selector: '#genreFilter option[value=""]', key: 'all_genres' },
            { selector: '#sortFilter option[value="title"]', key: 'sort_by_title' },
            { selector: '#sortFilter option[value="price"]', key: 'sort_by_price' },
            { selector: '#sortFilter option[value="author"]', key: 'sort_by_author' }
        ];

        elementsToTranslate.forEach(({ selector, key }) => {
            const element = document.querySelector(selector);
            if (element) {
                const translatedText = this.t(key);
                if (translatedText && translatedText !== key) {
                    element.textContent = translatedText;
                    console.log(`Updated ${selector} with: ${translatedText}`);
                }
            }
        });
    }

    updatePlaceholders() {
        const placeholdersToTranslate = [
            { selector: '#searchInput', key: 'search_placeholder' },
            { selector: '.hero-search input', key: 'hero_search_placeholder' }
        ];

        placeholdersToTranslate.forEach(({ selector, key }) => {
            const element = document.querySelector(selector);
            if (element) {
                element.placeholder = this.t(key);
            }
        });
    }

    updateDynamicContent() {
        // Update cart content if visible
        if (window.cartManager) {
            cartManager.updateCartUI();
        }
    }

    // Helper method for translating dynamic content
    translateElement(element, key, defaultText = null) {
        if (element) {
            element.textContent = this.t(key, defaultText);
        }
    }

    // Method to get direction (for RTL languages if needed in future)
    getDirection() {
        return 'ltr'; // Both English and Georgian are LTR
    }

    // Method to format numbers according to locale
    formatNumber(number) {
        // Georgian uses the same number format as English
        return number.toLocaleString('en-US');
    }

    // Method to format currency
    formatCurrency(amount) {
        const symbol = this.currentLanguage === 'ge' ? '₾' : '$';
        return `${symbol}${this.formatNumber(amount.toFixed(2))}`;
    }

    // Method to format dates
    formatDate(date) {
        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        const locale = this.currentLanguage === 'ge' ? 'ka-GE' : 'en-US';
        return new Date(date).toLocaleDateString(locale, options);
    }
}

// Global i18n instance
const i18n = new I18nManager();

// Helper function for easy access
function t(key, defaultText = null) {
    return i18n.t(key, defaultText);
}
