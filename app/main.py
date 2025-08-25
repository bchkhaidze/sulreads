from fastapi import FastAPI, Depends
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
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
    description="A comprehensive book shop application with customer and admin interfaces",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://frontend:3000"],  # Frontend URLs
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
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


@app.get("/")
def read_root():
    return {
        "message": "Welcome to BookShop API",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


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
