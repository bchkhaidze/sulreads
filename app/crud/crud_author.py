from sqlalchemy.orm import Session
from app.models.models import Author
from app.schemas.schemas import AuthorCreate, AuthorUpdate
from typing import List, Optional


def get_author(db: Session, author_id: int) -> Optional[Author]:
    return db.query(Author).filter(Author.id == author_id).first()


def get_authors(db: Session, skip: int = 0, limit: int = 100) -> List[Author]:
    return db.query(Author).offset(skip).limit(limit).all()


def get_author_by_name(db: Session, name: str) -> Optional[Author]:
    return db.query(Author).filter(Author.name == name).first()


def create_author(db: Session, author: AuthorCreate) -> Author:
    db_author = Author(**author.dict())
    db.add(db_author)
    db.commit()
    db.refresh(db_author)
    return db_author


def update_author(db: Session, db_author: Author, author_update: AuthorUpdate) -> Author:
    update_data = author_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_author, field, value)
    
    db.commit()
    db.refresh(db_author)
    return db_author


def delete_author(db: Session, author_id: int) -> bool:
    author = db.query(Author).filter(Author.id == author_id).first()
    if author:
        db.delete(author)
        db.commit()
        return True
    return False
