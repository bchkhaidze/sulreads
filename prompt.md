We need to create a book shop python application
We need to store data in a postgre sql database
We need to use ElasticSearch for fast search


We will run this app, elasticsearch and postgre sql database in a docker containers
frontend design need to be lightweight and modern
frontend should fit web browser and browsers from the smartphones

Website is named: sulreads

We need to have two views:
- For a customer
- For administration


# Customer view
Customer should be able to:
- browse the website
- search books by name, author, genre, book publisher, book description keywords
- should be able to add or remove single or multiple books in the cart
- proceed to checkout
- write a review about the book
- lets keep the payment for later, for now let it be the mock service which always says that the payment is successful
- Frontend must suppod EN and GE languages
- When typing something in a search bar, suggestions should be available, not only for the start of the sentence but anywhere
- When a customer access the website books list should be available
- User can filter from a dropdown list with genres, authors, publishers
- Search should only display items user has searched for
- 



# Admin view
Admin should be able:
- Add a single book, it's name, author, genre, publisher, description, quontity and cover photo
- Or add multiple books by uploading a file (csv, json or anything which works with cover photo)
- check the orders
- check the remaining stocks
- Author and publisher can be added from add book menu or there is are are additional buttons to add them

# Books
Books have:
- Author
- Name 
- Publisher
- Genre
- Publishing date
- Cover phto
- Description

# Genre
- When a book of a certain genre is added, you should be able to filter books with that genre

Set the relation between books, authors, publishers yourself

Generate some sample data as well with images