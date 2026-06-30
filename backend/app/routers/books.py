from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from ..database import get_db
from .. import models, schemas, auth_utils

router = APIRouter(prefix="/api/books", tags=["Book Management"])

@router.post("", response_model=schemas.BookOut, status_code=status.HTTP_201_CREATED)
def add_book(
    book_in: schemas.BookCreate,
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    # Check if ISBN already exists
    existing = db.query(models.Book).filter(models.Book.isbn == book_in.isbn).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Book with ISBN {book_in.isbn} already exists."
        )

    # Set initial copies status
    status_val = "Available" if book_in.available_copies > 0 else "Out of Stock"
    new_book = models.Book(**book_in.model_dump())
    new_book.status = status_val

    db.add(new_book)
    db.commit()
    db.refresh(new_book)
    return new_book

@router.get("", response_model=dict)
def get_books(
    search: Optional[str] = Query(None, description="Search by title, author, isbn"),
    category: Optional[str] = Query(None, description="Filter by category"),
    author: Optional[str] = Query(None, description="Filter by author"),
    status: Optional[str] = Query(None, description="Filter by status (Available, Out of Stock)"),
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1),
    db: Session = Depends(get_db)
):
    query = db.query(models.Book)

    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            (models.Book.title.ilike(search_filter)) |
            (models.Book.author.ilike(search_filter)) |
            (models.Book.isbn.ilike(search_filter))
        )

    if category:
        query = query.filter(models.Book.category == category)
    if author:
        query = query.filter(models.Book.author == author)
    if status:
        query = query.filter(models.Book.status == status)

    total = query.count()
    offset = (page - 1) * limit
    books = query.offset(offset).limit(limit).all()

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "books": books
    }

@router.get("/categories", response_model=List[str])
def get_unique_categories(db: Session = Depends(get_db)):
    results = db.query(models.Book.category).distinct().all()
    return [r[0] for r in results if r[0]]

@router.get("/authors", response_model=List[str])
def get_unique_authors(db: Session = Depends(get_db)):
    results = db.query(models.Book.author).distinct().all()
    return [r[0] for r in results if r[0]]

@router.get("/{id}", response_model=schemas.BookOut)
def get_book_details(id: int, db: Session = Depends(get_db)):
    book = db.query(models.Book).filter(models.Book.id == id).first()
    if not book:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Book not found."
        )
    return book

@router.put("/{id}", response_model=schemas.BookOut)
def edit_book(
    id: int,
    book_update: schemas.BookUpdate,
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    book = db.query(models.Book).filter(models.Book.id == id).first()
    if not book:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Book not found."
        )

    update_data = book_update.model_dump(exclude_unset=True)
    
    for key, value in update_data.items():
        setattr(book, key, value)

    # Automatically set status based on available copies if total or available copies changed
    if "available_copies" in update_data or "total_copies" in update_data:
        book.status = "Available" if book.available_copies > 0 else "Out of Stock"

    db.commit()
    db.refresh(book)
    return book

@router.delete("/{id}", status_code=status.HTTP_200_OK)
def delete_book(
    id: int,
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    book = db.query(models.Book).filter(models.Book.id == id).first()
    if not book:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Book not found."
        )

    # Prevent deletion if book has active borrow records
    active_borrows = db.query(models.BorrowRecord).filter(
        models.BorrowRecord.book_id == id,
        models.BorrowRecord.status.in_(["borrowed", "overdue"])
    ).count()

    if active_borrows > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete book. It has {active_borrows} active borrowed copies."
        )

    db.delete(book)
    db.commit()
    return {"message": "Book deleted successfully."}
