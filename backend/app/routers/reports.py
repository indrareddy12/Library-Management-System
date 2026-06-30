import datetime
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional, List
from ..database import get_db
from .. import models, auth_utils

router = APIRouter(prefix="/api/reports", tags=["Reports"])

@router.get("/borrows", response_model=dict)
def get_borrow_report(
    start_date: Optional[datetime.date] = Query(None),
    end_date: Optional[datetime.date] = Query(None),
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    query = db.query(models.BorrowRecord)
    if start_date:
        query = query.filter(models.BorrowRecord.borrow_date >= datetime.datetime.combine(start_date, datetime.time.min))
    if end_date:
        query = query.filter(models.BorrowRecord.borrow_date <= datetime.datetime.combine(end_date, datetime.time.max))

    records = query.order_by(models.BorrowRecord.borrow_date.desc()).all()
    
    report_data = []
    for r in records:
        report_data.append({
            "id": r.id,
            "book_title": r.book.title,
            "isbn": r.book.isbn,
            "student_name": r.student.user.full_name,
            "roll_number": r.student.roll_number,
            "borrow_date": r.borrow_date,
            "due_date": r.due_date,
            "status": r.status
        })

    return {"records": report_data, "total": len(report_data)}

@router.get("/returns", response_model=dict)
def get_return_report(
    start_date: Optional[datetime.date] = Query(None),
    end_date: Optional[datetime.date] = Query(None),
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    query = db.query(models.BorrowRecord).filter(models.BorrowRecord.status == "returned")
    if start_date:
        query = query.filter(models.BorrowRecord.return_date >= datetime.datetime.combine(start_date, datetime.time.min))
    if end_date:
        query = query.filter(models.BorrowRecord.return_date <= datetime.datetime.combine(end_date, datetime.time.max))

    records = query.order_by(models.BorrowRecord.return_date.desc()).all()
    
    report_data = []
    for r in records:
        fine_record = db.query(models.Fine).filter(models.Fine.borrow_record_id == r.id).first()
        report_data.append({
            "id": r.id,
            "book_title": r.book.title,
            "student_name": r.student.user.full_name,
            "roll_number": r.student.roll_number,
            "borrow_date": r.borrow_date,
            "return_date": r.return_date,
            "overdue_days": (r.return_date - r.due_date).days if r.return_date > r.due_date else 0,
            "fine_amount": fine_record.fine_amount if fine_record else 0.0,
            "fine_status": fine_record.status if fine_record else "none"
        })

    return {"records": report_data, "total": len(report_data)}

@router.get("/fines", response_model=dict)
def get_fine_report(
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    fines = db.query(models.Fine).join(models.BorrowRecord).order_by(models.Fine.id.desc()).all()
    
    total_fines = db.query(func.sum(models.Fine.fine_amount)).scalar() or 0.0
    paid_fines = db.query(func.sum(models.Fine.fine_amount)).filter(models.Fine.status == "paid").scalar() or 0.0
    unpaid_fines = db.query(func.sum(models.Fine.fine_amount)).filter(models.Fine.status == "unpaid").scalar() or 0.0

    records = []
    for f in fines:
        records.append({
            "id": f.id,
            "student_name": f.borrow_record.student.user.full_name,
            "roll_number": f.borrow_record.student.roll_number,
            "book_title": f.borrow_record.book.title,
            "fine_amount": f.fine_amount,
            "status": f.status,
            "paid_at": f.paid_at
        })

    return {
        "records": records,
        "total_fines_generated": total_fines,
        "total_fines_paid": paid_fines,
        "total_fines_unpaid": unpaid_fines
    }

@router.get("/inventory", response_model=dict)
def get_inventory_report(
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    books = db.query(models.Book).all()
    
    categories_count = db.query(models.Book.category, func.sum(models.Book.total_copies)).group_by(models.Book.category).all()
    
    cat_summary = [{"category": row[0] or "Unknown", "total_copies": int(row[1])} for row in categories_count]
    
    total_titles = len(books)
    total_copies = sum(b.total_copies for b in books)
    available_copies = sum(b.available_copies for b in books)
    borrowed_copies = total_copies - available_copies

    records = []
    for b in books:
        records.append({
            "id": b.id,
            "title": b.title,
            "isbn": b.isbn,
            "author": b.author,
            "category": b.category,
            "total_copies": b.total_copies,
            "available_copies": b.available_copies,
            "status": b.status
        })

    return {
        "records": records,
        "summary": {
            "total_titles": total_titles,
            "total_copies": total_copies,
            "available_copies": available_copies,
            "borrowed_copies": borrowed_copies
        },
        "category_summary": cat_summary
    }
