from elasticsearch import Elasticsearch
from app.core.config import settings
from app.models.models import Book
from typing import List, Dict, Any
import logging

logger = logging.getLogger(__name__)


class ElasticsearchService:
    def __init__(self):
        self.es = None
        self.index_name = "books"
        try:
            self.es = Elasticsearch([settings.elasticsearch_url])
            self._create_index()
        except Exception as e:
            logger.warning(f"ElasticSearch connection failed: {e}")
    
    def _create_index(self):
        """Create the books index with mapping"""
        if not self.es:
            return
            
        mapping = {
            "mappings": {
                "properties": {
                    "id": {"type": "integer"},
                    "title": {
                        "type": "text",
                        "analyzer": "standard",
                        "fields": {
                            "keyword": {"type": "keyword"}
                        }
                    },
                    "title_suggest": {"type": "completion"},
                    "description": {
                        "type": "text",
                        "analyzer": "standard"
                    },
                    "isbn": {"type": "keyword"},
                    "price": {"type": "float"},
                    "quantity": {"type": "integer"},
                    "cover_image": {"type": "keyword"},
                    "publishing_date": {"type": "date"},
                    "author": {
                        "type": "object",
                        "properties": {
                            "id": {"type": "integer"},
                            "name": {
                                "type": "text",
                                "analyzer": "standard",
                                "fields": {
                                    "keyword": {"type": "keyword"}
                                }
                            }
                        }
                    },
                    "author_suggest": {"type": "completion"},
                    "publisher": {
                        "type": "object",
                        "properties": {
                            "id": {"type": "integer"},
                            "name": {
                                "type": "text",
                                "analyzer": "standard",
                                "fields": {
                                    "keyword": {"type": "keyword"}
                                }
                            }
                        }
                    },
                    "publisher_suggest": {"type": "completion"},
                    "genre": {
                        "type": "object",
                        "properties": {
                            "id": {"type": "integer"},
                            "name": {
                                "type": "text",
                                "analyzer": "standard",
                                "fields": {
                                    "keyword": {"type": "keyword"}
                                }
                            }
                        }
                    },
                    "genre_suggest": {"type": "completion"}
                }
            }
        }
        
        try:
            if not self.es.indices.exists(index=self.index_name):
                self.es.indices.create(index=self.index_name, body=mapping)
                logger.info(f"Created ElasticSearch index: {self.index_name}")
        except Exception as e:
            logger.error(f"Failed to create ElasticSearch index: {e}")
    
    def index_book(self, book: Book):
        """Index a single book"""
        if not self.es:
            return False
            
        doc = {
            "id": book.id,
            "title": book.title,
            "title_suggest": book.title,
            "description": book.description,
            "isbn": book.isbn,
            "price": book.price,
            "quantity": book.quantity,
            "cover_image": book.cover_image,
            "publishing_date": book.publishing_date.isoformat() if book.publishing_date else None,
            "author": {
                "id": book.author.id,
                "name": book.author.name
            },
            "author_suggest": book.author.name,
            "publisher": {
                "id": book.publisher.id,
                "name": book.publisher.name
            },
            "publisher_suggest": book.publisher.name,
            "genre": {
                "id": book.genre.id,
                "name": book.genre.name
            },
            "genre_suggest": book.genre.name
        }
        
        try:
            self.es.index(index=self.index_name, id=book.id, body=doc)
            return True
        except Exception as e:
            logger.error(f"Failed to index book {book.id}: {e}")
            return False
    
    def bulk_index_books(self, books: List[Book]):
        """Bulk index multiple books"""
        if not self.es or not books:
            return False
            
        actions = []
        for book in books:
            doc = {
                "id": book.id,
                "title": book.title,
                "title_suggest": book.title,
                "description": book.description,
                "isbn": book.isbn,
                "price": book.price,
                "quantity": book.quantity,
                "cover_image": book.cover_image,
                "publishing_date": book.publishing_date.isoformat() if book.publishing_date else None,
                "author": {
                    "id": book.author.id,
                    "name": book.author.name
                },
                "author_suggest": book.author.name,
                "publisher": {
                    "id": book.publisher.id,
                    "name": book.publisher.name
                },
                "publisher_suggest": book.publisher.name,
                "genre": {
                    "id": book.genre.id,
                    "name": book.genre.name
                },
                "genre_suggest": book.genre.name
            }
            
            actions.append({
                "_index": self.index_name,
                "_id": book.id,
                "_source": doc
            })
        
        try:
            from elasticsearch.helpers import bulk
            bulk(self.es, actions)
            return True
        except Exception as e:
            logger.error(f"Failed to bulk index books: {e}")
            return False
    
    def search_books(
        self, 
        query: str = None, 
        author: str = None,
        genre: str = None,
        publisher: str = None,
        page: int = 1,
        per_page: int = 20
    ) -> Dict[str, Any]:
        """Search books with various filters"""
        if not self.es:
            return {"books": [], "total": 0}
        
        # Build the search query
        must_queries = []
        
        if query:
            must_queries.append({
                "multi_match": {
                    "query": query,
                    "fields": [
                        "title^2",
                        "description",
                        "author.name^1.5",
                        "publisher.name",
                        "genre.name",
                        "isbn"
                    ],
                    "type": "best_fields",
                    "fuzziness": "AUTO"
                }
            })
        
        if author:
            must_queries.append({
                "match": {
                    "author.name": author
                }
            })
        
        if genre:
            must_queries.append({
                "match": {
                    "genre.name": genre
                }
            })
            
        if publisher:
            must_queries.append({
                "match": {
                    "publisher.name": publisher
                }
            })
        
        search_body = {
            "query": {
                "bool": {
                    "must": must_queries if must_queries else [{"match_all": {}}]
                }
            },
            "from": (page - 1) * per_page,
            "size": per_page,
            "sort": [
                "_score",
                {"title.keyword": {"order": "asc"}}
            ]
        }
        
        try:
            response = self.es.search(index=self.index_name, body=search_body)
            
            books = []
            for hit in response["hits"]["hits"]:
                books.append(hit["_source"])
            
            return {
                "books": books,
                "total": response["hits"]["total"]["value"],
                "page": page,
                "per_page": per_page
            }
        except Exception as e:
            logger.error(f"ElasticSearch query failed: {e}")
            return {"books": [], "total": 0}
    
    def delete_book(self, book_id: int):
        """Delete a book from the index"""
        if not self.es:
            return False
            
        try:
            self.es.delete(index=self.index_name, id=book_id)
            return True
        except Exception as e:
            logger.error(f"Failed to delete book {book_id} from index: {e}")
            return False
    
    def is_available(self) -> bool:
        """Check if ElasticSearch is available"""
        if not self.es:
            return False
        try:
            return self.es.ping()
        except:
            return False


# Global instance
elasticsearch_service = ElasticsearchService()
