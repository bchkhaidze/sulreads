#!/usr/bin/env python3
"""
Script to generate sample data with book cover images for the BookShop application.
This script creates sample authors, publishers, genres, and books with cover images.
"""

import asyncio
import aiohttp
import os
import json
from datetime import datetime, date
import uuid
from PIL import Image
import io

# Sample data
SAMPLE_DATA = {
    "authors": [
        {"name": "Harper Lee", "biography": "American novelist widely known for To Kill a Mockingbird."},
        {"name": "George Orwell", "biography": "English novelist and essayist, journalist and critic."},
        {"name": "Jane Austen", "biography": "English novelist known primarily for her six major novels."},
        {"name": "F. Scott Fitzgerald", "biography": "American novelist of the Jazz Age."},
        {"name": "J.K. Rowling", "biography": "British author, philanthropist, producer, and screenwriter."},
        {"name": "J.D. Salinger", "biography": "American writer known for his novel The Catcher in the Rye."},
        {"name": "William Golding", "biography": "British novelist, playwright, and poet."},
        {"name": "J.R.R. Tolkien", "biography": "English writer, poet, philologist, and academic."},
        {"name": "Ray Bradbury", "biography": "American author and screenwriter."},
        {"name": "Charlotte Brontë", "biography": "English novelist and poet."},
        {"name": "Emily Brontë", "biography": "English novelist and poet."},
        {"name": "C.S. Lewis", "biography": "British writer and lay theologian."},
        {"name": "Aldous Huxley", "biography": "English writer and philosopher."},
        {"name": "Herman Melville", "biography": "American novelist, short story writer, and poet."},
        {"name": "Leo Tolstoy", "biography": "Russian writer who is regarded as one of the greatest authors of all time."},
        {"name": "Fyodor Dostoevsky", "biography": "Russian novelist, philosopher, short story writer, essayist, and journalist."},
        {"name": "Oscar Wilde", "biography": "Irish poet and playwright."},
        {"name": "Bram Stoker", "biography": "Irish author best known for his 1897 Gothic horror novel Dracula."},
        {"name": "Mary Shelley", "biography": "English novelist who wrote the Gothic novel Frankenstein."},
        {"name": "Agatha Christie", "biography": "English writer known for her sixty-six detective novels."}
    ],
    
    "publishers": [
        {"name": "J.B. Lippincott & Co.", "address": "Philadelphia, PA", "website": "https://www.harpercollins.com"},
        {"name": "Secker & Warburg", "address": "London, UK", "website": "https://www.penguin.co.uk"},
        {"name": "T. Egerton", "address": "London, UK", "website": ""},
        {"name": "Charles Scribner's Sons", "address": "New York, NY", "website": ""},
        {"name": "Bloomsbury", "address": "London, UK", "website": "https://www.bloomsbury.com"},
        {"name": "Little, Brown and Company", "address": "Boston, MA", "website": "https://www.littlebrown.com"},
        {"name": "Faber & Faber", "address": "London, UK", "website": "https://www.faber.co.uk"},
        {"name": "George Allen & Unwin", "address": "London, UK", "website": ""},
        {"name": "Ballantine Books", "address": "New York, NY", "website": ""},
        {"name": "Smith, Elder & Co.", "address": "London, UK", "website": ""},
        {"name": "Thomas Cautley Newby", "address": "London, UK", "website": ""},
        {"name": "Geoffrey Bles", "address": "London, UK", "website": ""},
        {"name": "Chatto & Windus", "address": "London, UK", "website": ""},
        {"name": "Richard Bentley", "address": "London, UK", "website": ""},
        {"name": "The Russian Messenger", "address": "Moscow, Russia", "website": ""},
        {"name": "Ward, Lock & Co.", "address": "London, UK", "website": ""},
        {"name": "Archibald Constable and Company", "address": "Edinburgh, UK", "website": ""},
        {"name": "Lackington, Hughes, Harding, Mavor & Jones", "address": "London, UK", "website": ""},
        {"name": "William Collins", "address": "London, UK", "website": "https://www.harpercollins.com"},
        {"name": "Macmillan Publishers", "address": "London, UK", "website": "https://www.macmillan.com"}
    ],
    
    "genres": [
        {"name": "Fiction", "description": "Literary works that are products of imagination."},
        {"name": "Dystopian Fiction", "description": "Fiction that explores social and political structures in a dark, nightmare world."},
        {"name": "Romance", "description": "Genre focusing on romantic relationships."},
        {"name": "Literary Fiction", "description": "Fiction that focuses on character development and artistic expression."},
        {"name": "Fantasy", "description": "Fiction involving magical or supernatural elements."},
        {"name": "Adventure Fiction", "description": "Fiction featuring exciting journeys and quests."},
        {"name": "Science Fiction", "description": "Fiction dealing with advanced science and technology."},
        {"name": "Gothic Fiction", "description": "Fiction characterized by mystery, horror, and the supernatural."},
        {"name": "Historical Fiction", "description": "Fiction set in the past."},
        {"name": "Psychological Fiction", "description": "Fiction focusing on mental and emotional states."},
        {"name": "Horror", "description": "Fiction intended to frighten, unsettle, or create suspense."},
        {"name": "Mystery", "description": "Fiction dealing with puzzling crimes or unexplained events."},
        {"name": "Thriller", "description": "Fiction characterized by sustained suspense and excitement."},
        {"name": "Biography", "description": "Account of someone's life written by someone else."},
        {"name": "Non-Fiction", "description": "Literature based on facts and real events."}
    ],
    
    "books": [
        {
            "title": "To Kill a Mockingbird",
            "author_name": "Harper Lee",
            "publisher_name": "J.B. Lippincott & Co.",
            "genre_name": "Fiction",
            "price": 12.99,
            "quantity": 25,
            "description": "A gripping tale of racial injustice and childhood innocence in the American South.",
            "isbn": "978-0-06-112008-4",
            "publishing_date": "1960-07-11",
            "cover_url": "https://covers.openlibrary.org/b/isbn/9780061120084-L.jpg"
        },
        {
            "title": "1984",
            "author_name": "George Orwell",
            "publisher_name": "Secker & Warburg",
            "genre_name": "Dystopian Fiction",
            "price": 13.99,
            "quantity": 30,
            "description": "A dystopian social science fiction novel about totalitarianism and surveillance.",
            "isbn": "978-0-452-28423-4",
            "publishing_date": "1949-06-08",
            "cover_url": "https://covers.openlibrary.org/b/isbn/9780452284234-L.jpg"
        },
        {
            "title": "Pride and Prejudice",
            "author_name": "Jane Austen",
            "publisher_name": "T. Egerton",
            "genre_name": "Romance",
            "price": 11.99,
            "quantity": 20,
            "description": "A romantic novel of manners written by Jane Austen in 1813.",
            "isbn": "978-0-14-143951-8",
            "publishing_date": "1813-01-28",
            "cover_url": "https://covers.openlibrary.org/b/isbn/9780141439518-L.jpg"
        },
        {
            "title": "The Great Gatsby",
            "author_name": "F. Scott Fitzgerald",
            "publisher_name": "Charles Scribner's Sons",
            "genre_name": "Literary Fiction",
            "price": 14.99,
            "quantity": 15,
            "description": "A classic American novel set in the Jazz Age on prosperous Long Island.",
            "isbn": "978-0-7432-7356-5",
            "publishing_date": "1925-04-10",
            "cover_url": "https://covers.openlibrary.org/b/isbn/9780743273565-L.jpg"
        },
        {
            "title": "Harry Potter and the Philosopher's Stone",
            "author_name": "J.K. Rowling",
            "publisher_name": "Bloomsbury",
            "genre_name": "Fantasy",
            "price": 15.99,
            "quantity": 50,
            "description": "The first novel in the Harry Potter series and Rowling's debut novel.",
            "isbn": "978-0-7475-3269-9",
            "publishing_date": "1997-06-26",
            "cover_url": "https://covers.openlibrary.org/b/isbn/9780747532699-L.jpg"
        },
        {
            "title": "The Catcher in the Rye",
            "author_name": "J.D. Salinger",
            "publisher_name": "Little, Brown and Company",
            "genre_name": "Literary Fiction",
            "price": 13.50,
            "quantity": 18,
            "description": "A controversial novel originally published for adults, it has since become popular with adolescent readers.",
            "isbn": "978-0-316-76948-0",
            "publishing_date": "1951-07-16",
            "cover_url": "https://covers.openlibrary.org/b/isbn/9780316769488-L.jpg"
        },
        {
            "title": "Lord of the Flies",
            "author_name": "William Golding",
            "publisher_name": "Faber & Faber",
            "genre_name": "Adventure Fiction",
            "price": 12.50,
            "quantity": 22,
            "description": "A British allegorical novel about a group of British boys stuck on an uninhabited island.",
            "isbn": "978-0-571-05686-2",
            "publishing_date": "1954-09-17",
            "cover_url": "https://covers.openlibrary.org/b/isbn/9780571056866-L.jpg"
        },
        {
            "title": "The Hobbit",
            "author_name": "J.R.R. Tolkien",
            "publisher_name": "George Allen & Unwin",
            "genre_name": "Fantasy",
            "price": 16.99,
            "quantity": 35,
            "description": "A children's fantasy novel by English author J. R. R. Tolkien.",
            "isbn": "978-0-04-823147-4",
            "publishing_date": "1937-09-21",
            "cover_url": "https://covers.openlibrary.org/b/isbn/9780547928227-L.jpg"
        },
        {
            "title": "Fahrenheit 451",
            "author_name": "Ray Bradbury",
            "publisher_name": "Ballantine Books",
            "genre_name": "Science Fiction",
            "price": 13.25,
            "quantity": 28,
            "description": "A dystopian novel about a future American society where books are outlawed.",
            "isbn": "978-1-4516-7331-9",
            "publishing_date": "1953-10-19",
            "cover_url": "https://covers.openlibrary.org/b/isbn/9781451673319-L.jpg"
        },
        {
            "title": "Jane Eyre",
            "author_name": "Charlotte Brontë",
            "publisher_name": "Smith, Elder & Co.",
            "genre_name": "Gothic Fiction",
            "price": 14.50,
            "quantity": 16,
            "description": "A Bildungsroman following the experiences of its eponymous heroine.",
            "isbn": "978-0-14-144114-6",
            "publishing_date": "1847-10-16",
            "cover_url": "https://covers.openlibrary.org/b/isbn/9780141441146-L.jpg"
        },
        {
            "title": "Murder on the Orient Express",
            "author_name": "Agatha Christie",
            "publisher_name": "William Collins",
            "genre_name": "Mystery",
            "price": 13.99,
            "quantity": 24,
            "description": "A detective novel featuring the Belgian detective Hercule Poirot.",
            "isbn": "978-0-00-711962-4",
            "publishing_date": "1934-01-01",
            "cover_url": "https://covers.openlibrary.org/b/isbn/9780007119622-L.jpg"
        },
        {
            "title": "The Chronicles of Narnia: The Lion, the Witch and the Wardrobe",
            "author_name": "C.S. Lewis",
            "publisher_name": "Geoffrey Bles",
            "genre_name": "Fantasy",
            "price": 15.50,
            "quantity": 40,
            "description": "A fantasy novel for children by C. S. Lewis, published by Geoffrey Bles in 1950.",
            "isbn": "978-0-06-023481-4",
            "publishing_date": "1950-10-16",
            "cover_url": "https://covers.openlibrary.org/b/isbn/9780060234812-L.jpg"
        }
    ]
}


async def download_image(session, url, filename):
    """Download an image from URL and save it locally"""
    try:
        async with session.get(url) as response:
            if response.status == 200:
                content = await response.read()
                
                # Process image with PIL
                image = Image.open(io.BytesIO(content))
                
                # Resize to standard book cover size
                image.thumbnail((300, 450), Image.Resampling.LANCZOS)
                
                # Save as JPEG
                image.convert('RGB').save(filename, 'JPEG', quality=85, optimize=True)
                return True
            else:
                print(f"Failed to download {url}: HTTP {response.status}")
                return False
    except Exception as e:
        print(f"Error downloading {url}: {e}")
        return False


async def create_placeholder_image(filename, title, author):
    """Create a placeholder book cover if download fails"""
    try:
        # Create a simple colored cover
        width, height = 300, 450
        image = Image.new('RGB', (width, height), color=(70, 130, 180))  # Steel blue
        
        # You could add text here using PIL's ImageDraw if needed
        # For now, just save the colored rectangle
        
        image.save(filename, 'JPEG', quality=85)
        return True
    except Exception as e:
        print(f"Error creating placeholder for {filename}: {e}")
        return False


async def download_all_covers():
    """Download all book cover images"""
    print("Downloading book cover images...")
    
    # Create uploads/covers directory if it doesn't exist
    os.makedirs('uploads/covers', exist_ok=True)
    
    async with aiohttp.ClientSession() as session:
        for i, book in enumerate(SAMPLE_DATA['books']):
            filename = f"uploads/covers/book_{i+1:02d}.jpg"
            
            print(f"Downloading cover for '{book['title']}'...")
            
            # Try to download the cover
            success = await download_image(session, book['cover_url'], filename)
            
            if not success:
                print(f"Creating placeholder for '{book['title']}'...")
                await create_placeholder_image(filename, book['title'], book['author_name'])
            
            # Update the book data with the local filename
            book['cover_image'] = f"uploads/covers/book_{i+1:02d}.jpg"


def create_sample_csv():
    """Create an updated CSV file with cover images"""
    print("Creating updated sample CSV file...")
    
    csv_content = "title,author_name,publisher_name,genre_name,price,quantity,description,isbn,publishing_date,cover_image\n"
    
    for book in SAMPLE_DATA['books']:
        # Escape quotes in descriptions
        description = book['description'].replace('"', '""')
        
        csv_content += f'"{book["title"]}","{book["author_name"]}","{book["publisher_name"]}","{book["genre_name"]}",{book["price"]},{book["quantity"]},"{description}","{book["isbn"]}","{book["publishing_date"]}","{book["cover_image"]}"\n'
    
    with open('sample_books_with_images.csv', 'w', encoding='utf-8') as f:
        f.write(csv_content)
    
    print("Created sample_books_with_images.csv")


def create_sample_json():
    """Create a JSON file with all sample data"""
    print("Creating sample JSON file...")
    
    # Convert date strings to proper format for JSON
    books_data = []
    for book in SAMPLE_DATA['books']:
        book_copy = book.copy()
        # Keep the date as string for JSON
        books_data.append(book_copy)
    
    sample_data_json = {
        "authors": SAMPLE_DATA['authors'],
        "publishers": SAMPLE_DATA['publishers'],
        "genres": SAMPLE_DATA['genres'],
        "books": books_data
    }
    
    with open('sample_data.json', 'w', encoding='utf-8') as f:
        json.dump(sample_data_json, f, indent=2, ensure_ascii=False)
    
    print("Created sample_data.json")


async def main():
    """Main function to generate sample data"""
    print("Generating sample data for BookShop application...")
    print("=" * 50)
    
    # Download cover images
    await download_all_covers()
    
    # Create sample files
    create_sample_csv()
    create_sample_json()
    
    print("=" * 50)
    print("Sample data generation complete!")
    print("\nGenerated files:")
    print("- sample_books_with_images.csv (for bulk upload)")
    print("- sample_data.json (complete sample data)")
    print("- uploads/covers/ (book cover images)")
    print("\nTo use the sample data:")
    print("1. Start the application with docker-compose up -d")
    print("2. Login as admin (admin/admin123)")
    print("3. Go to Admin Panel → Books → Bulk Upload")
    print("4. Upload the sample_books_with_images.csv file")


if __name__ == "__main__":
    asyncio.run(main())
