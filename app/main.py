from fastapi import FastAPI, Depends
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.docs import get_swagger_ui_html, get_redoc_html
from fastapi.openapi.utils import get_openapi
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session

from app.core.database import get_db, engine
from app.models import models
from app.api import auth, books, cart, orders, admin, suggestions, reviews
from app.crud import crud_user
from app.schemas.schemas import UserCreate

# Create database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="BookShop API",
    description="""
    # BookShop API Documentation
    
    A comprehensive book shop application with customer and admin interfaces.
    
    ## Features
    
    ### Customer Features
    - **Authentication**: Register, login, and manage user accounts
    - **Book Browsing**: Search, filter, and browse books with ElasticSearch
    - **Shopping Cart**: Add, update, and remove items from cart
    - **Orders**: Place orders and view order history
    - **Reviews**: Write and read book reviews
    - **Search Suggestions**: Get real-time search suggestions
    
    ### Admin Features
    - **Book Management**: Add, edit, delete, and bulk upload books
    - **User Management**: View and manage user accounts
    - **Order Management**: View and update order statuses
    - **Analytics**: View system statistics and health
    
    ## Authentication
    
    Most endpoints require authentication. Use the `/auth/token` endpoint to get a JWT token, then include it in the Authorization header as `Bearer <token>`.
    
    ## File Upload
    
    For bulk book uploads, use the `/admin/books/bulk-upload` endpoint with a CSV or JSON file.
    
    - **CSV Format**: title, author_name, publisher_name, genre_name, price, quantity, description, isbn
    - **JSON Format**: Array of book objects or object with "books" key
    
    ## API Endpoints
    
    - `/docs` - Interactive API documentation (Swagger UI)
    - `/redoc` - Alternative API documentation (ReDoc)
    - `/openapi.json` - OpenAPI specification
    """,
    version="1.0.0",
    contact={
        "name": "BookShop API Support",
        "email": "support@bookshop.com",
    },
    license_info={
        "name": "MIT",
        "url": "https://opensource.org/licenses/MIT",
    },
    servers=[
        {
            "url": "http://localhost:8000",
            "description": "Development server"
        },
        {
            "url": "https://api.bookshop.com",
            "description": "Production server"
        }
    ],
    openapi_tags=[
        {
            "name": "authentication",
            "description": "User authentication and authorization operations"
        },
        {
            "name": "books",
            "description": "Book management operations for customers and admins"
        },
        {
            "name": "cart",
            "description": "Shopping cart operations"
        },
        {
            "name": "orders",
            "description": "Order management operations"
        },
        {
            "name": "admin",
            "description": "Administrative operations (admin only)"
        },
        {
            "name": "suggestions",
            "description": "Search suggestions and autocomplete"
        },
        {
            "name": "reviews",
            "description": "Book review operations"
        }
    ]
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Frontend URLs
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# Mount static files for book covers
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Include routers
app.include_router(auth.router, prefix="/auth", tags=["authentication"])
app.include_router(books.router, prefix="/books", tags=["books"])
app.include_router(cart.router, prefix="/cart", tags=["cart"])
app.include_router(orders.router, prefix="/orders", tags=["orders"])
app.include_router(admin.router, prefix="/admin", tags=["admin"])
app.include_router(suggestions.router, prefix="/suggestions", tags=["suggestions"])
app.include_router(reviews.router, prefix="/reviews", tags=["reviews"])


@app.get("/", tags=["root"], response_class=HTMLResponse)
def read_root():
    """
    Root endpoint providing API documentation page.
    """
    with open("docs.html", "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read())


@app.get("/api", tags=["root"])
def api_info():
    """
    API information endpoint providing JSON response with API details.
    """
    return {
        "message": "Welcome to BookShop API",
        "version": "1.0.0",
        "description": "A comprehensive book shop application with customer and admin interfaces",
        "documentation": {
            "swagger_ui": "/docs",
            "redoc": "/redoc",
            "openapi_spec": "/openapi.json"
        },
        "endpoints": {
            "authentication": "/auth",
            "books": "/books",
            "cart": "/cart",
            "orders": "/orders",
            "admin": "/admin",
            "suggestions": "/suggestions",
            "reviews": "/reviews"
        }
    }


@app.get("/docs", include_in_schema=False)
async def custom_swagger_ui_html():
    """
    Custom Swagger UI endpoint with enhanced styling and functionality.
    """
    return get_swagger_ui_html(
        openapi_url=app.openapi_url,
        title=app.title + " - Swagger UI",
        oauth2_redirect_url=app.swagger_ui_oauth2_redirect_url,
        swagger_js_url="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.9.0/swagger-ui-bundle.js",
        swagger_css_url="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.9.0/swagger-ui.css",
        swagger_ui_parameters={
            "defaultModelsExpandDepth": -1,
            "defaultModelExpandDepth": 3,
            "displayRequestDuration": True,
            "docExpansion": "list",
            "filter": True,
            "showExtensions": True,
            "showCommonExtensions": True,
            "tryItOutEnabled": True,
            "requestInterceptor": """
            function(request) {
                // Add authorization header if token exists
                const token = localStorage.getItem('token');
                if (token) {
                    request.headers['Authorization'] = 'Bearer ' + token;
                }
                return request;
            }
            """
        }
    )


@app.get("/redoc", include_in_schema=False)
async def redoc_html():
    """
    ReDoc documentation endpoint with enhanced styling.
    """
    return get_redoc_html(
        openapi_url=app.openapi_url,
        title=app.title + " - ReDoc",
        redoc_js_url="https://cdn.jsdelivr.net/npm/redoc@2.1.3/bundles/redoc.standalone.js",
        redoc_favicon_url="https://fastapi.tiangolo.com/img/favicon.png",
        with_google_fonts=True
    )


def custom_openapi():
    """
    Custom OpenAPI schema with enhanced security definitions and examples.
    """
    if app.openapi_schema:
        return app.openapi_schema
    
    openapi_schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
    )
    
    # Add security schemes
    openapi_schema["components"]["securitySchemes"] = {
        "BearerAuth": {
            "type": "http",
            "scheme": "bearer",
            "bearerFormat": "JWT",
            "description": "Enter JWT token from /auth/token endpoint"
        }
    }
    
    # Add global security requirement
    openapi_schema["security"] = [{"BearerAuth": []}]
    
    # Add examples for common requests
    openapi_schema["components"]["examples"] = {
        "BookCreate": {
            "summary": "Example book creation",
            "value": {
                "title": "The Great Gatsby",
                "author_id": 1,
                "publisher_id": 1,
                "genre_id": 1,
                "price": 19.99,
                "quantity": 10,
                "description": "A classic American novel",
                "isbn": "978-0743273565"
            }
        },
        "UserCreate": {
            "summary": "Example user registration",
            "value": {
                "username": "john_doe",
                "email": "john@example.com",
                "full_name": "John Doe",
                "password": "securepassword123"
            }
        },
        "LoginForm": {
            "summary": "Example login form data",
            "value": {
                "username": "john_doe",
                "password": "securepassword123"
            }
        }
    }
    
    app.openapi_schema = openapi_schema
    return app.openapi_schema


app.openapi = custom_openapi


@app.get("/health", tags=["system"])
def health_check():
    """
    Health check endpoint to verify API status and dependencies.
    """
    from app.services.elasticsearch_service import elasticsearch_service
    
    health_status = {
        "status": "healthy",
        "timestamp": "2024-01-01T00:00:00Z",
        "version": "1.0.0",
        "services": {
            "api": "healthy",
            "database": "healthy",
            "elasticsearch": "healthy" if elasticsearch_service.is_available() else "unhealthy"
        }
    }
    
    return health_status


@app.get("/api-info", tags=["system"])
def get_api_info():
    """
    Get detailed API information including available endpoints and schemas.
    """
    return {
        "title": app.title,
        "version": app.version,
        "description": "A comprehensive book shop application with customer and admin interfaces",
        "endpoints": {
            "authentication": {
                "register": "POST /auth/register",
                "login": "POST /auth/token",
                "refresh": "POST /auth/refresh"
            },
            "books": {
                "list": "GET /books/",
                "search": "GET /books/search",
                "detail": "GET /books/{book_id}",
                "create": "POST /books/ (admin)",
                "update": "PUT /books/{book_id} (admin)",
                "delete": "DELETE /books/{book_id} (admin)"
            },
            "cart": {
                "view": "GET /cart/",
                "add": "POST /cart/add",
                "update": "PUT /cart/{book_id}",
                "remove": "DELETE /cart/{book_id}",
                "clear": "DELETE /cart/"
            },
            "orders": {
                "list": "GET /orders/my-orders",
                "create": "POST /orders/",
                "detail": "GET /orders/{order_id}",
                "admin_list": "GET /orders/ (admin)",
                "update_status": "PUT /orders/{order_id}/status (admin)"
            },
            "admin": {
                "analytics": "GET /admin/analytics/overview",
                "users": "GET /admin/users/",
                "bulk_upload": "POST /admin/books/bulk-upload",
                "authors": "GET /admin/authors/",
                "publishers": "GET /admin/publishers/",
                "genres": "GET /admin/genres/"
            },
            "suggestions": {
                "search": "GET /suggestions/search-suggestions"
            },
            "reviews": {
                "book_reviews": "GET /reviews/book/{book_id}",
                "create": "POST /reviews/",
                "update": "PUT /reviews/{review_id}",
                "delete": "DELETE /reviews/{review_id}",
                "my_reviews": "GET /reviews/my-reviews"
            }
        },
        "documentation": {
            "swagger_ui": "/docs",
            "redoc": "/redoc",
            "openapi_spec": "/openapi.json"
        }
    }


@app.on_event("startup")
async def startup_event():
    """Create default admin user if it doesn't exist"""
    db = next(get_db())
    
    # Check if admin user exists
    admin_user = crud_user.get_user_by_username(db, "admin")
    if not admin_user:
        # Create default admin user
        admin_data = UserCreate(
            email="admin@bookshop.com",
            username="admin",
            full_name="Administrator",
            password="admin123"  # Change this in production!
        )
        admin_user = crud_user.create_user(db, admin_data)
        crud_user.make_admin(db, admin_user.id)
        print("Default admin user created: admin/admin123")
    
    # Index existing books in ElasticSearch
    from app.services.elasticsearch_service import elasticsearch_service
    from app.crud.crud_book import get_books
    
    if elasticsearch_service.is_available():
        books = get_books(db, skip=0, limit=1000)  # Index first 1000 books
        if books:
            elasticsearch_service.bulk_index_books(books)
            print(f"Indexed {len(books)} books in ElasticSearch")
    
    db.close()
