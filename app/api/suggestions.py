from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from typing import List
from app.core.database import get_db
from app.models.models import Book, Author, Genre, Publisher
from app.services.elasticsearch_service import elasticsearch_service

router = APIRouter()


@router.get("/search-suggestions")
def get_search_suggestions(
    q: str = Query(..., min_length=1, description="Search query"),
    limit: int = Query(10, ge=1, le=20, description="Maximum number of suggestions"),
    db: Session = Depends(get_db)
):
    """Get search suggestions for autocomplete"""
    
    suggestions = []
    
    # Try ElasticSearch first for better suggestions
    if elasticsearch_service.is_available():
        suggestions = get_elasticsearch_suggestions(q, limit)
    else:
        # Fallback to database suggestions
        suggestions = get_database_suggestions(db, q, limit)
    
    return {"suggestions": suggestions}


def get_elasticsearch_suggestions(query: str, limit: int) -> List[dict]:
    """Get suggestions from ElasticSearch"""
    try:
        # Search for partial matches anywhere in the text
        search_body = {
            "query": {
                "multi_match": {
                    "query": query,
                    "fields": [
                        "title^2",
                        "author.name^1.5",
                        "genre.name",
                        "publisher.name"
                    ],
                    "type": "best_fields",
                    "fuzziness": "AUTO"
                }
            },
            "size": limit * 2,  # Get more results to filter
            "_source": ["title", "author.name", "genre.name", "publisher.name"]
        }
        
        response = elasticsearch_service.es.search(
            index=elasticsearch_service.index_name,
            body=search_body
        )
        
        suggestions = []
        seen = set()  # To avoid duplicates
        
        # Process search results to extract suggestions
        for hit in response.get("hits", {}).get("hits", []):
            source = hit["_source"]
            
            # Add book title suggestions
            if "title" in source and source["title"] not in seen:
                suggestions.append({
                    "text": source["title"],
                    "type": "book",
                    "category": "Books"
                })
                seen.add(source["title"])
            
            # Add author suggestions
            if "author" in source and "name" in source["author"] and source["author"]["name"] not in seen:
                suggestions.append({
                    "text": source["author"]["name"],
                    "type": "author",
                    "category": "Authors"
                })
                seen.add(source["author"]["name"])
            
            # Add genre suggestions
            if "genre" in source and "name" in source["genre"] and source["genre"]["name"] not in seen:
                suggestions.append({
                    "text": source["genre"]["name"],
                    "type": "genre",
                    "category": "Genres"
                })
                seen.add(source["genre"]["name"])
            
            # Add publisher suggestions
            if "publisher" in source and "name" in source["publisher"] and source["publisher"]["name"] not in seen:
                suggestions.append({
                    "text": source["publisher"]["name"],
                    "type": "publisher",
                    "category": "Publishers"
                })
                seen.add(source["publisher"]["name"])
        
        # Remove duplicates and limit results
        seen = set()
        unique_suggestions = []
        for suggestion in suggestions:
            if suggestion["text"] not in seen:
                seen.add(suggestion["text"])
                unique_suggestions.append(suggestion)
                if len(unique_suggestions) >= limit:
                    break
        
        return unique_suggestions
        
    except Exception as e:
        print(f"ElasticSearch suggestions error: {e}")
        return []


def get_database_suggestions(db: Session, query: str, limit: int) -> List[dict]:
    """Get suggestions from database (fallback)"""
    suggestions = []
    query_lower = query.lower()
    
    try:
        # Book title suggestions
        book_suggestions = db.query(Book.title).filter(
            func.lower(Book.title).like(f"{query_lower}%")
        ).limit(limit // 3).all()
        
        for book in book_suggestions:
            suggestions.append({
                "text": book.title,
                "type": "book",
                "category": "Books"
            })
        
        # Author suggestions
        author_suggestions = db.query(Author.name).filter(
            func.lower(Author.name).like(f"{query_lower}%")
        ).limit(limit // 3).all()
        
        for author in author_suggestions:
            suggestions.append({
                "text": author.name,
                "type": "author",
                "category": "Authors"
            })
        
        # Genre suggestions
        genre_suggestions = db.query(Genre.name).filter(
            func.lower(Genre.name).like(f"{query_lower}%")
        ).limit(limit // 3).all()
        
        for genre in genre_suggestions:
            suggestions.append({
                "text": genre.name,
                "type": "genre",
                "category": "Genres"
            })
        
        # Publisher suggestions
        publisher_suggestions = db.query(Publisher.name).filter(
            func.lower(Publisher.name).like(f"{query_lower}%")
        ).limit(limit // 3).all()
        
        for publisher in publisher_suggestions:
            suggestions.append({
                "text": publisher.name,
                "type": "publisher",
                "category": "Publishers"
            })
        
        return suggestions[:limit]
        
    except Exception as e:
        print(f"Database suggestions error: {e}")
        return []
