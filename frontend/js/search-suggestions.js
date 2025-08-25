class SearchSuggestions {
    constructor() {
        this.isVisible = false;
        this.currentInput = null;
        this.suggestions = [];
        this.selectedIndex = -1;
        this.debounceTimer = null;
        this.init();
    }

    init() {
        this.createSuggestionsContainer();
        this.bindEvents();
    }

    createSuggestionsContainer() {
        // Create suggestions dropdown
        this.container = document.createElement('div');
        this.container.id = 'searchSuggestions';
        this.container.className = 'search-suggestions';
        this.container.style.cssText = `
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            background: white;
            border: 1px solid #e2e8f0;
            border-top: none;
            border-radius: 0 0 8px 8px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            max-height: 300px;
            overflow-y: auto;
            z-index: 1000;
            display: none;
        `;

        document.body.appendChild(this.container);
    }

    bindEvents() {
        // Main search input
        const mainSearchInput = document.getElementById('searchInput');
        if (mainSearchInput) {
            this.bindInputEvents(mainSearchInput);
        }

        // Hero search input
        const heroSearchInput = document.querySelector('.hero-search input');
        if (heroSearchInput) {
            this.bindInputEvents(heroSearchInput);
        }

        // Global click to hide suggestions
        document.addEventListener('click', (e) => {
            if (!this.container.contains(e.target) && 
                !e.target.classList.contains('search-input')) {
                this.hide();
            }
        });

        // Escape key to hide suggestions
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isVisible) {
                this.hide();
            }
        });
    }

    bindInputEvents(input) {
        input.classList.add('search-input');

        input.addEventListener('input', (e) => {
            this.handleInput(e.target);
        });

        input.addEventListener('keydown', (e) => {
            this.handleKeydown(e);
        });

        input.addEventListener('focus', (e) => {
            if (e.target.value.trim().length > 0) {
                this.handleInput(e.target);
            }
        });

        // Make parent container relative for positioning
        const parent = input.parentElement;
        if (parent && getComputedStyle(parent).position === 'static') {
            parent.style.position = 'relative';
        }
    }

    handleInput(input) {
        const query = input.value.trim();
        
        // Clear previous timer
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
        }

        if (query.length === 0) {
            this.hide();
            return;
        }

        // Debounce API calls
        this.debounceTimer = setTimeout(async () => {
            await this.fetchSuggestions(query, input);
        }, 300);
    }

    handleKeydown(e) {
        if (!this.isVisible) return;

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                this.navigateDown();
                break;
            case 'ArrowUp':
                e.preventDefault();
                this.navigateUp();
                break;
            case 'Enter':
                e.preventDefault();
                this.selectCurrent();
                break;
            case 'Tab':
                this.hide();
                break;
        }
    }

    async fetchSuggestions(query, input) {
        try {
            const response = await api.getSearchSuggestions(query, 8);
            this.suggestions = response.suggestions || [];
            this.currentInput = input;
            this.selectedIndex = -1;
            this.render();
            this.show();
        } catch (error) {
            console.error('Failed to fetch suggestions:', error);
            this.hide();
        }
    }

    render() {
        if (this.suggestions.length === 0) {
            this.container.innerHTML = `
                <div class="suggestion-item no-results">
                    <i class="fas fa-search" style="color: #94a3b8; margin-right: 8px;"></i>
                    <span style="color: #64748b;">${t('no_suggestions_found', 'No suggestions found')}</span>
                </div>
            `;
            return;
        }

        // Group suggestions by category
        const grouped = this.groupSuggestionsByCategory();
        
        let html = '';
        
        Object.keys(grouped).forEach(category => {
            if (grouped[category].length > 0) {
                html += `
                    <div class="suggestion-category">
                        <div class="suggestion-category-header">${t(category.toLowerCase(), category)}</div>
                        ${grouped[category].map((suggestion, index) => `
                            <div class="suggestion-item" data-index="${this.suggestions.indexOf(suggestion)}">
                                <i class="${this.getIconForType(suggestion.type)}" style="color: #667eea; margin-right: 8px;"></i>
                                <span class="suggestion-text">${this.highlightMatch(suggestion.text)}</span>
                                <span class="suggestion-type">${suggestion.category}</span>
                            </div>
                        `).join('')}
                    </div>
                `;
            }
        });

        this.container.innerHTML = html;

        // Bind click events
        this.container.querySelectorAll('.suggestion-item').forEach(item => {
            if (!item.classList.contains('no-results')) {
                item.addEventListener('click', () => {
                    const index = parseInt(item.dataset.index);
                    this.selectSuggestion(index);
                });

                item.addEventListener('mouseenter', () => {
                    this.selectedIndex = parseInt(item.dataset.index);
                    this.updateSelection();
                });
            }
        });
    }

    groupSuggestionsByCategory() {
        const grouped = {};
        
        this.suggestions.forEach(suggestion => {
            const category = suggestion.category || 'Other';
            if (!grouped[category]) {
                grouped[category] = [];
            }
            grouped[category].push(suggestion);
        });

        return grouped;
    }

    getIconForType(type) {
        const icons = {
            'book': 'fas fa-book',
            'author': 'fas fa-user',
            'genre': 'fas fa-tags',
            'publisher': 'fas fa-building'
        };
        return icons[type] || 'fas fa-search';
    }

    highlightMatch(text) {
        if (!this.currentInput) return text;
        
        const query = this.currentInput.value.trim();
        if (!query) return text;

        const regex = new RegExp(`(${query})`, 'gi');
        return text.replace(regex, '<strong>$1</strong>');
    }

    navigateDown() {
        if (this.selectedIndex < this.suggestions.length - 1) {
            this.selectedIndex++;
            this.updateSelection();
        }
    }

    navigateUp() {
        if (this.selectedIndex > -1) {
            this.selectedIndex--;
            this.updateSelection();
        }
    }

    updateSelection() {
        // Remove previous selection
        this.container.querySelectorAll('.suggestion-item.selected').forEach(item => {
            item.classList.remove('selected');
        });

        // Add selection to current item
        if (this.selectedIndex >= 0) {
            const selectedItem = this.container.querySelector(`[data-index="${this.selectedIndex}"]`);
            if (selectedItem) {
                selectedItem.classList.add('selected');
                selectedItem.scrollIntoView({ block: 'nearest' });
            }
        }
    }

    selectCurrent() {
        if (this.selectedIndex >= 0 && this.selectedIndex < this.suggestions.length) {
            this.selectSuggestion(this.selectedIndex);
        } else if (this.currentInput) {
            // No selection, just perform search with current input
            this.performSearch(this.currentInput.value.trim());
        }
    }

    selectSuggestion(index) {
        if (index >= 0 && index < this.suggestions.length) {
            const suggestion = this.suggestions[index];
            
            if (this.currentInput) {
                this.currentInput.value = suggestion.text;
                this.performSearch(suggestion.text, suggestion.type);
            }
            
            this.hide();
        }
    }

    performSearch(query, type = null) {
        if (!query.trim()) return;

        // Update main search input if we're not already using it
        const mainSearchInput = document.getElementById('searchInput');
        if (mainSearchInput && this.currentInput !== mainSearchInput) {
            mainSearchInput.value = query;
        }

        // Perform the search
        if (window.app) {
            // Set appropriate filters based on suggestion type
            if (type === 'author') {
                app.currentFilters = { author: query };
                app.currentQuery = '';
            } else if (type === 'genre') {
                app.currentFilters = { genre: query };
                app.currentQuery = '';
                // Update genre filter dropdown
                const genreFilter = document.getElementById('genreFilter');
                if (genreFilter) {
                    genreFilter.value = query;
                }
            } else if (type === 'publisher') {
                app.currentFilters = { publisher: query };
                app.currentQuery = '';
            } else {
                // For books or general search
                app.currentQuery = query;
                app.currentFilters = {};
            }
            
            app.currentPage = 1;
            app.loadBooks();

            // Scroll to books section if we're on hero search
            if (this.currentInput && this.currentInput.closest('.hero-search')) {
                document.querySelector('.books-section').scrollIntoView({ 
                    behavior: 'smooth' 
                });
            }
        }
    }

    show() {
        if (this.suggestions.length > 0 && this.currentInput) {
            this.positionContainer();
            this.container.style.display = 'block';
            this.isVisible = true;
        }
    }

    hide() {
        this.container.style.display = 'none';
        this.isVisible = false;
        this.selectedIndex = -1;
        this.currentInput = null;
    }

    positionContainer() {
        if (!this.currentInput) return;

        const inputRect = this.currentInput.getBoundingClientRect();
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;

        this.container.style.position = 'absolute';
        this.container.style.top = `${inputRect.bottom + scrollTop}px`;
        this.container.style.left = `${inputRect.left + scrollLeft}px`;
        this.container.style.width = `${inputRect.width}px`;
    }
}

// Add CSS for suggestions
const style = document.createElement('style');
style.textContent = `
    .search-suggestions {
        font-family: 'Inter', sans-serif;
    }

    .suggestion-category-header {
        padding: 8px 16px;
        background: #f8fafc;
        color: #64748b;
        font-size: 12px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        border-bottom: 1px solid #f1f5f9;
    }

    .suggestion-item {
        padding: 12px 16px;
        cursor: pointer;
        display: flex;
        align-items: center;
        border-bottom: 1px solid #f8fafc;
        transition: background-color 0.2s;
    }

    .suggestion-item:hover,
    .suggestion-item.selected {
        background: #f0f4ff;
        color: #667eea;
    }

    .suggestion-item.no-results {
        cursor: default;
        color: #64748b;
    }

    .suggestion-item.no-results:hover {
        background: transparent;
        color: #64748b;
    }

    .suggestion-text {
        flex: 1;
        margin-right: 8px;
    }

    .suggestion-text strong {
        color: #667eea;
        font-weight: 600;
    }

    .suggestion-type {
        font-size: 11px;
        color: #94a3b8;
        background: #f1f5f9;
        padding: 2px 6px;
        border-radius: 4px;
    }

    .search-suggestions::-webkit-scrollbar {
        width: 6px;
    }

    .search-suggestions::-webkit-scrollbar-track {
        background: #f1f5f9;
    }

    .search-suggestions::-webkit-scrollbar-thumb {
        background: #cbd5e1;
        border-radius: 3px;
    }

    .search-suggestions::-webkit-scrollbar-thumb:hover {
        background: #94a3b8;
    }
`;
document.head.appendChild(style);

// Global search suggestions instance
let searchSuggestions;

// Initialize search suggestions when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    try {
        searchSuggestions = new SearchSuggestions();
        console.log('Search suggestions initialized');
    } catch (error) {
        console.error('Failed to initialize search suggestions:', error);
    }
});

// Fallback initialization
setTimeout(() => {
    if (!searchSuggestions) {
        try {
            searchSuggestions = new SearchSuggestions();
            console.log('Search suggestions initialized (fallback)');
        } catch (error) {
            console.error('Failed to initialize search suggestions (fallback):', error);
        }
    }
}, 500);

// Additional fallback
setTimeout(() => {
    if (!searchSuggestions) {
        try {
            searchSuggestions = new SearchSuggestions();
            console.log('Search suggestions initialized (final fallback)');
        } catch (error) {
            console.error('Failed to initialize search suggestions (final fallback):', error);
        }
    }
}, 2000);
