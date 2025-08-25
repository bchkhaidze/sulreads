from sqlalchemy.orm import Session
from app.models.models import Genre
from app.schemas.schemas import GenreCreate, GenreUpdate
from typing import List, Optional


def get_genre(db: Session, genre_id: int) -> Optional[Genre]:
    return db.query(Genre).filter(Genre.id == genre_id).first()


def get_genres(db: Session, skip: int = 0, limit: int = 100) -> List[Genre]:
    return db.query(Genre).offset(skip).limit(limit).all()


def get_genre_by_name(db: Session, name: str) -> Optional[Genre]:
    return db.query(Genre).filter(Genre.name == name).first()


def create_genre(db: Session, genre: GenreCreate) -> Genre:
    db_genre = Genre(**genre.dict())
    db.add(db_genre)
    db.commit()
    db.refresh(db_genre)
    return db_genre


def update_genre(db: Session, db_genre: Genre, genre_update: GenreUpdate) -> Genre:
    update_data = genre_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_genre, field, value)
    
    db.commit()
    db.refresh(db_genre)
    return db_genre


def delete_genre(db: Session, genre_id: int) -> bool:
    genre = db.query(Genre).filter(Genre.id == genre_id).first()
    if genre:
        db.delete(genre)
        db.commit()
        return True
    return False
