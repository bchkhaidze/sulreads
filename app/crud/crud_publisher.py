from sqlalchemy.orm import Session
from app.models.models import Publisher
from app.schemas.schemas import PublisherCreate, PublisherUpdate
from typing import List, Optional


def get_publisher(db: Session, publisher_id: int) -> Optional[Publisher]:
    return db.query(Publisher).filter(Publisher.id == publisher_id).first()


def get_publishers(db: Session, skip: int = 0, limit: int = 100) -> List[Publisher]:
    return db.query(Publisher).offset(skip).limit(limit).all()


def get_publisher_by_name(db: Session, name: str) -> Optional[Publisher]:
    return db.query(Publisher).filter(Publisher.name == name).first()


def create_publisher(db: Session, publisher: PublisherCreate) -> Publisher:
    db_publisher = Publisher(**publisher.dict())
    db.add(db_publisher)
    db.commit()
    db.refresh(db_publisher)
    return db_publisher


def update_publisher(db: Session, db_publisher: Publisher, publisher_update: PublisherUpdate) -> Publisher:
    update_data = publisher_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_publisher, field, value)
    
    db.commit()
    db.refresh(db_publisher)
    return db_publisher


def delete_publisher(db: Session, publisher_id: int) -> bool:
    publisher = db.query(Publisher).filter(Publisher.id == publisher_id).first()
    if publisher:
        db.delete(publisher)
        db.commit()
        return True
    return False
