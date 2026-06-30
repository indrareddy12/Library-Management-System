import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from ..database import get_db
from .. import models, schemas, auth_utils

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

@router.get("/stats", response_model=schemas.DashboardStats)
def get_dashboard_stats(
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    now = datetime.datetime.utcnow()
    today_start = datetime.datetime.combine(datetime.date.today(), datetime.time.min)
    today_end = datetime.datetime.combine(datetime.date.today(), datetime.time.max)

    # 1. KPI cards
    total_books = db.query(models.Book).count()
    
    books_available_sum = db.query(func.sum(models.Book.available_copies)).scalar()
    books_available = int(books_available_sum) if books_available_sum is not None else 0

    books_borrowed = db.query(models.BorrowRecord).filter(
        models.BorrowRecord.status.in_(["borrowed", "overdue"])
    ).count()

    total_students = db.query(models.Student).count()

    overdue_books = db.query(models.BorrowRecord).filter(
        models.BorrowRecord.status == "overdue"
    ).count()
    # Also double check if there are borrowed books that are past due but not marked overdue yet
    unmarked_overdue = db.query(models.BorrowRecord).filter(
        models.BorrowRecord.status == "borrowed",
        models.BorrowRecord.due_date < now
    ).count()
    overdue_books += unmarked_overdue

    today_returns = db.query(models.BorrowRecord).filter(
        models.BorrowRecord.status == "returned",
        models.BorrowRecord.return_date >= today_start,
        models.BorrowRecord.return_date <= today_end
    ).count()

    # 2. Charts Data
    # A. Monthly Borrow Trend (Last 6 Months)
    six_months_ago = now - datetime.timedelta(days=180)
    dialect_name = db.bind.dialect.name
    
    if dialect_name == "postgresql":
        month_group = func.to_char(models.BorrowRecord.borrow_date, "YYYY-MM")
    else:  # sqlite fallback
        month_group = func.strftime("%Y-%m", models.BorrowRecord.borrow_date)

    trend_results = db.query(
        month_group.label("month"),
        func.count(models.BorrowRecord.id).label("count")
    ).filter(
        models.BorrowRecord.borrow_date >= six_months_ago
    ).group_by(
        "month"
    ).order_by(
        "month"
    ).all()

    monthly_trends = [
        schemas.MonthlyBorrowTrend(month=row.month, borrows=row.count)
        for row in trend_results
    ]

    # B. Book Categories Distribution
    category_results = db.query(
        models.Book.category,
        func.count(models.Book.id)
    ).group_by(
        models.Book.category
    ).all()

    category_stats = [
        schemas.BookCategoryStat(category=row[0] if row[0] else "Unknown", count=row[1])
        for row in category_results
    ]

    # C. Most Borrowed Books (Top 5)
    top_borrowed = db.query(
        models.Book.title,
        func.count(models.BorrowRecord.id).label("borrow_count")
    ).join(
        models.BorrowRecord, models.Book.id == models.BorrowRecord.book_id
    ).group_by(
        models.Book.title
    ).order_by(
        desc("borrow_count")
    ).limit(5).all()

    top_borrowed_books = [
        schemas.BookBorrowStat(title=row.title, count=row.borrow_count)
        for row in top_borrowed
    ]

    return schemas.DashboardStats(
        total_books=total_books,
        books_available=books_available,
        books_borrowed=books_borrowed,
        total_students=total_students,
        overdue_books=overdue_books,
        today_returns=today_returns,
        monthly_trends=monthly_trends,
        category_stats=category_stats,
        top_borrowed_books=top_borrowed_books
    )

@router.get("/recent-activities", response_model=dict)
def get_recent_activities(
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    # Fetch recent borrows (limit 5)
    recent_borrows = db.query(models.BorrowRecord).filter(
        models.BorrowRecord.status.in_(["borrowed", "overdue"])
    ).order_by(desc(models.BorrowRecord.borrow_date)).limit(5).all()

    borrows_list = []
    for r in recent_borrows:
        borrows_list.append({
            "id": r.id,
            "student_name": r.student.user.full_name,
            "book_title": r.book.title,
            "date": r.borrow_date,
            "type": "borrow"
        })

    # Fetch recent returns (limit 5)
    recent_returns = db.query(models.BorrowRecord).filter(
        models.BorrowRecord.status == "returned"
    ).order_by(desc(models.BorrowRecord.return_date)).limit(5).all()

    returns_list = []
    for r in recent_returns:
        returns_list.append({
            "id": r.id,
            "student_name": r.student.user.full_name,
            "book_title": r.book.title,
            "date": r.return_date,
            "type": "return"
        })

    # Fetch recent student registrations (limit 5)
    recent_registrations = db.query(models.Student).order_by(
        desc(models.Student.id)
    ).limit(5).all()

    regs_list = []
    for s in recent_registrations:
        regs_list.append({
            "id": s.id,
            "student_name": s.user.full_name,
            "department": s.department,
            "date": s.user.created_at,
            "type": "registration"
        })

    return {
        "borrows": borrows_list,
        "returns": returns_list,
        "registrations": regs_list
    }
