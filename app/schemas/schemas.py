from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime


# Author schemas
class AuthorBase(BaseModel):
    name: str
    biography: Optional[str] = None


class AuthorCreate(AuthorBase):
    pass


class AuthorUpdate(AuthorBase):
    name: Optional[str] = None


class Author(AuthorBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# Publisher schemas
class PublisherBase(BaseModel):
    name: str
    address: Optional[str] = None
    website: Optional[str] = None


class PublisherCreate(PublisherBase):
    pass


class PublisherUpdate(PublisherBase):
    name: Optional[str] = None


class Publisher(PublisherBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# Genre schemas
class GenreBase(BaseModel):
    name: str
    description: Optional[str] = None


class GenreCreate(GenreBase):
    pass


class GenreUpdate(GenreBase):
    name: Optional[str] = None


class Genre(GenreBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# Book schemas
class BookBase(BaseModel):
    title: str
    isbn: Optional[str] = None
    description: Optional[str] = None
    price: float
    quantity: int = 0
    cover_image: Optional[str] = None
    publishing_date: Optional[datetime] = None
    author_id: int
    publisher_id: int
    genre_id: int


class BookCreate(BookBase):
    pass


class BookUpdate(BaseModel):
    title: Optional[str] = None
    isbn: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    quantity: Optional[int] = None
    cover_image: Optional[str] = None
    publishing_date: Optional[datetime] = None
    author_id: Optional[int] = None
    publisher_id: Optional[int] = None
    genre_id: Optional[int] = None


class Book(BookBase):
    id: int
    created_at: datetime
    updated_at: datetime
    author: Author
    publisher: Publisher
    genre: Genre

    class Config:
        from_attributes = True


class BookSummary(BaseModel):
    id: int
    title: str
    price: float
    cover_image: Optional[str] = None
    author: Author
    genre: Genre

    class Config:
        from_attributes = True


# User schemas
class UserBase(BaseModel):
    email: EmailStr
    username: str
    full_name: Optional[str] = None


class UserCreate(UserBase):
    password: str


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    username: Optional[str] = None
    full_name: Optional[str] = None
    password: Optional[str] = None


class User(UserBase):
    id: int
    is_admin: bool
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# Authentication schemas
class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    username: Optional[str] = None


# Cart schemas
class CartItemBase(BaseModel):
    book_id: int
    quantity: int = 1


class CartItemCreate(CartItemBase):
    pass


class CartItemUpdate(BaseModel):
    quantity: int


class CartItem(CartItemBase):
    id: int
    user_id: int
    book: BookSummary
    created_at: datetime

    class Config:
        from_attributes = True


# Order schemas
class OrderItemBase(BaseModel):
    book_id: int
    quantity: int
    price: float


class OrderItem(OrderItemBase):
    id: int
    book: BookSummary

    class Config:
        from_attributes = True


class OrderBase(BaseModel):
    shipping_address: str


class OrderCreate(OrderBase):
    pass


class Order(OrderBase):
    id: int
    order_number: str
    total_amount: float
    status: str
    user_id: int
    created_at: datetime
    updated_at: datetime
    order_items: List[OrderItem]

    class Config:
        from_attributes = True


# Review schemas
class ReviewBase(BaseModel):
    rating: int  # 1-5
    comment: Optional[str] = None
    book_id: int


class ReviewCreate(ReviewBase):
    pass


class ReviewUpdate(BaseModel):
    rating: Optional[int] = None
    comment: Optional[str] = None


class Review(ReviewBase):
    id: int
    user_id: int
    user: User
    created_at: datetime

    class Config:
        from_attributes = True


# Search schemas
class BookSearchResult(BaseModel):
    books: List[BookSummary]
    total: int
    page: int
    per_page: int
