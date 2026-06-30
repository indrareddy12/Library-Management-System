import datetime
import uuid
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from ..database import get_db
from .. import models, schemas, auth_utils

router = APIRouter(prefix="", tags=["Transactions (Borrow/Return)"])

def get_library_settings(db: Session) -> models.LibrarySetting:
    settings = db.query(models.LibrarySetting).first()
    if not settings:
        settings = models.LibrarySetting()
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings

@router.post("/api/borrow", response_model=schemas.ReceiptOut)
def borrow_book(
    borrow_in: schemas.BorrowCreate,
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    # Check book
    book = db.query(models.Book).filter(models.Book.id == borrow_in.book_id).first()
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found.")
    
    if book.available_copies <= 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Book is out of stock.")

    # Check student
    student = db.query(models.Student).filter(models.Student.id == borrow_in.student_id).first()
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found.")

    settings = get_library_settings(db)

    # Check duplicate borrow
    duplicate = db.query(models.BorrowRecord).filter(
        models.BorrowRecord.book_id == book.id,
        models.BorrowRecord.student_id == student.id,
        models.BorrowRecord.status.in_(["borrowed", "overdue"])
    ).first()
    if duplicate:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Student has already borrowed a copy of this book and has not returned it."
        )

    # Check student borrow limit
    active_borrows = db.query(models.BorrowRecord).filter(
        models.BorrowRecord.student_id == student.id,
        models.BorrowRecord.status.in_(["borrowed", "overdue"])
    ).count()
    if active_borrows >= settings.max_borrow_limit:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Student has reached the maximum borrow limit of {settings.max_borrow_limit} books."
        )

    # Process borrow
    now = datetime.datetime.utcnow()
    due = borrow_in.due_date if borrow_in.due_date else (now + datetime.timedelta(days=settings.loan_duration_days))

    record = models.BorrowRecord(
        book_id=book.id,
        student_id=student.id,
        borrow_date=now,
        due_date=due,
        status="borrowed"
    )
    db.add(record)

    # Update copies
    book.available_copies -= 1
    if book.available_copies == 0:
        book.status = "Out of Stock"

    # Create Notification for student user
    student_user = student.user
    notification = models.Notification(
        user_id=student_user.id,
        type="borrow",
        message=f"You have successfully borrowed '{book.title}'. Due date is {due.strftime('%Y-%m-%d')}."
    )
    db.add(notification)

    db.commit()
    db.refresh(record)

    # Create borrow receipt
    receipt = schemas.ReceiptOut(
        receipt_id=f"BRW-{uuid.uuid4().hex[:8].upper()}",
        transaction_type="Borrow",
        library_name=settings.library_name,
        library_address=settings.address,
        library_contact=settings.contact_number,
        student_name=student_user.full_name,
        roll_number=student.roll_number,
        book_title=book.title,
        isbn=book.isbn,
        date=now,
        due_date=due
    )
    return receipt

@router.post("/api/return", response_model=schemas.ReceiptOut)
def return_book(
    return_in: schemas.ReturnRequest,
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    # Fetch borrow record
    record = db.query(models.BorrowRecord).filter(
        models.BorrowRecord.id == return_in.borrow_record_id,
        models.BorrowRecord.status.in_(["borrowed", "overdue"])
    ).first()
    
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active borrow record not found."
        )

    book = record.book
    student = record.student
    student_user = student.user
    settings = get_library_settings(db)

    # Calculate fine
    now = datetime.datetime.utcnow()
    overdue_days = 0
    fine_amount = 0.0

    if now > record.due_date:
        delta = now - record.due_date
        overdue_days = delta.days
        # If overdue_days is 0 but it's overdue by hours, let's round up to 1 day
        if overdue_days == 0 and delta.total_seconds() > 0:
            overdue_days = 1
            
        fine_amount = float(overdue_days * settings.fine_per_day)

    # Process return
    record.return_date = now
    record.status = "returned"

    # Update copies
    book.available_copies += 1
    book.status = "Available"

    # Handle fine creation
    if fine_amount > 0:
        fine = models.Fine(
            borrow_record_id=record.id,
            fine_amount=fine_amount,
            status="unpaid"
        )
        db.add(fine)

    # Create Notification
    notification_msg = f"You have returned '{book.title}'."
    if fine_amount > 0:
        notification_msg += f" A fine of ${fine_amount:.2f} has been charged for {overdue_days} overdue days."
        
    notification = models.Notification(
        user_id=student_user.id,
        type="return",
        message=notification_msg
    )
    db.add(notification)

    db.commit()

    # Create return receipt
    receipt = schemas.ReceiptOut(
        receipt_id=f"RET-{uuid.uuid4().hex[:8].upper()}",
        transaction_type="Return",
        library_name=settings.library_name,
        library_address=settings.address,
        library_contact=settings.contact_number,
        student_name=student_user.full_name,
        roll_number=student.roll_number,
        book_title=book.title,
        isbn=book.isbn,
        date=now,
        due_date=record.due_date,
        return_date=now,
        overdue_days=overdue_days,
        fine_amount=fine_amount
    )
    return receipt

@router.get("/api/borrows/active", response_model=List[schemas.BorrowRecordOut])
def get_active_borrows(
    student_id: Optional[int] = Query(None),
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    query = db.query(models.BorrowRecord).filter(models.BorrowRecord.status.in_(["borrowed", "overdue"]))
    if student_id:
        query = query.filter(models.BorrowRecord.student_id == student_id)
    return query.all()

@router.get("/api/my-books", response_model=dict)
def get_my_books(
    current_student: models.User = Depends(auth_utils.require_student),
    db: Session = Depends(get_db)
):
    student = db.query(models.Student).filter(models.Student.user_id == current_student.id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")

    borrowed = db.query(models.BorrowRecord).filter(
        models.BorrowRecord.student_id == student.id,
        models.BorrowRecord.status.in_(["borrowed", "overdue"])
    ).order_by(models.BorrowRecord.due_date.asc()).all()

    history = db.query(models.BorrowRecord).filter(
        models.BorrowRecord.student_id == student.id,
        models.BorrowRecord.status == "returned"
    ).order_by(models.BorrowRecord.return_date.desc()).all()

    # Formatted details
    borrowed_list = []
    for r in borrowed:
        fine_record = db.query(models.Fine).filter(models.Fine.borrow_record_id == r.id).first()
        borrowed_list.append({
            "id": r.id,
            "book": r.book,
            "borrow_date": r.borrow_date,
            "due_date": r.due_date,
            "status": r.status,
            "fine_amount": fine_record.fine_amount if fine_record else 0.0,
            "fine_status": fine_record.status if fine_record else "none"
        })

    history_list = []
    for r in history:
        fine_record = db.query(models.Fine).filter(models.Fine.borrow_record_id == r.id).first()
        history_list.append({
            "id": r.id,
            "book": r.book,
            "borrow_date": r.borrow_date,
            "due_date": r.due_date,
            "return_date": r.return_date,
            "status": r.status,
            "fine_amount": fine_record.fine_amount if fine_record else 0.0,
            "fine_status": fine_record.status if fine_record else "none"
        })

    return {
        "borrowed": borrowed_list,
        "history": history_list
    }

@router.post("/api/borrows/{record_id}/renew", response_model=dict)
def renew_book(
    record_id: int,
    current_student: models.User = Depends(auth_utils.require_student),
    db: Session = Depends(get_db)
):
    student = db.query(models.Student).filter(models.Student.user_id == current_student.id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")

    record = db.query(models.BorrowRecord).filter(
        models.BorrowRecord.id == record_id,
        models.BorrowRecord.student_id == student.id,
        models.BorrowRecord.status == "borrowed"  # Cannot renew if overdue or returned
    ).first()

    if not record:
        raise HTTPException(
            status_code=400,
            detail="Book cannot be renewed. Either it is overdue, already returned, or does not belong to you."
        )

    settings = get_library_settings(db)
    
    # Extend due date by standard duration
    record.due_date = record.due_date + datetime.timedelta(days=settings.loan_duration_days)
    
    # Add notification
    notification = models.Notification(
        user_id=current_student.id,
        type="borrow",
        message=f"Renewal successful for '{record.book.title}'. New due date is {record.due_date.strftime('%Y-%m-%d')}."
    )
    db.add(notification)
    db.commit()

    return {
        "message": "Book renewed successfully.",
        "new_due_date": record.due_date
    }
