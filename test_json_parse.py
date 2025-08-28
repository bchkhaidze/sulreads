import json

def test_json_parsing():
    """Test parsing the sample_data.json file to see what's being uploaded"""
    
    print("=== Testing JSON Parsing for Bulk Upload ===\n")
    
    # Read the JSON file
    with open('sample_data.json', 'r', encoding='utf-8') as f:
        json_data = json.load(f)
    
    print(f"JSON data type: {type(json_data)}")
    print(f"JSON keys: {list(json_data.keys()) if isinstance(json_data, dict) else 'Not a dict'}")
    
    # Simulate the bulk upload parsing logic
    if isinstance(json_data, list):
        books_data = json_data
        print(f"\nDirect array of books found: {len(books_data)} books")
    elif isinstance(json_data, dict) and 'books' in json_data:
        books_data = json_data['books']
        print(f"\nNested structure found: {len(books_data)} books in 'books' key")
    else:
        print("\n❌ Invalid JSON format!")
        return
    
    print(f"\n=== Processing {len(books_data)} books ===\n")
    
    # Show the first few books
    for idx, book_data in enumerate(books_data[:3]):  # Show first 3 books
        print(f"Book {idx + 1}:")
        print(f"  Title: {book_data.get('title', 'MISSING')}")
        print(f"  Author: {book_data.get('author_name', 'MISSING')}")
        print(f"  Publisher: {book_data.get('publisher_name', 'MISSING')}")
        print(f"  Genre: {book_data.get('genre_name', 'MISSING')}")
        print(f"  Price: {book_data.get('price', 'MISSING')} (type: {type(book_data.get('price'))})")
        print(f"  Quantity: {book_data.get('quantity', 'MISSING')} (type: {type(book_data.get('quantity'))})")
        print(f"  Description: {book_data.get('description', 'MISSING')[:50]}...")
        print(f"  ISBN: {book_data.get('isbn', 'MISSING')}")
        print()
    
    # Validate required fields for all books
    print("=== Validation Results ===")
    required_fields = ['title', 'author_name', 'publisher_name', 'genre_name', 'price']
    errors = []
    
    for idx, book_data in enumerate(books_data):
        for field in required_fields:
            if field not in book_data:
                errors.append(f"Book {idx + 1}: Missing field '{field}'")
            elif field == 'price':
                if book_data[field] is None or book_data[field] == '':
                    errors.append(f"Book {idx + 1}: Missing price value")
            else:
                if not book_data[field] or str(book_data[field]).strip() == '':
                    errors.append(f"Book {idx + 1}: Empty field '{field}'")
    
    if errors:
        print("❌ Validation errors found:")
        for error in errors[:10]:  # Show first 10 errors
            print(f"  {error}")
        if len(errors) > 10:
            print(f"  ... and {len(errors) - 10} more errors")
    else:
        print("✅ All books pass validation!")
    
    print(f"\nTotal books to process: {len(books_data)}")

if __name__ == "__main__":
    test_json_parsing()
