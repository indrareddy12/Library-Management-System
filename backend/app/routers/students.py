from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from ..database import get_db
from .. import models, schemas, auth_utils

router = APIRouter(prefix="/api/students", tags=["Student Management"])

@router.post("", response_model=schemas.StudentWithUserOut, status_code=status.HTTP_201_CREATED)
def register_student(
    student_in: schemas.StudentCreate,
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    # Check if user email already exists
    existing_user = db.query(models.User).filter(models.User.email == student_in.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email is already registered."
        )

    # Check if roll number already exists
    existing_roll = db.query(models.Student).filter(models.Student.roll_number == student_in.roll_number).first()
    if existing_roll:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A student with this roll number is already registered."
        )

    # Create user profile
    hashed_pwd = auth_utils.get_password_hash(student_in.password)
    user = models.User(
        email=student_in.email,
        password_hash=hashed_pwd,
        full_name=student_in.full_name,
        role="student",
        phone=student_in.phone,
        photo_url=student_in.photo_url
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Create student profile
    student = models.Student(
        user_id=user.id,
        roll_number=student_in.roll_number,
        department=student_in.department,
        year=student_in.year,
        address=student_in.address
    )
    db.add(student)
    db.commit()
    db.refresh(student)

    return student

@router.get("", response_model=dict)
def get_students(
    search: Optional[str] = Query(None, description="Search by name, email, roll number, department"),
    department: Optional[str] = Query(None, description="Filter by department"),
    year: Optional[str] = Query(None, description="Filter by year"),
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1),
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    query = db.query(models.Student).join(models.User)

    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            (models.User.full_name.ilike(search_filter)) |
            (models.User.email.ilike(search_filter)) |
            (models.Student.roll_number.ilike(search_filter)) |
            (models.Student.department.ilike(search_filter))
        )

    if department:
        query = query.filter(models.Student.department == department)
    if year:
        query = query.filter(models.Student.year == year)

    total = query.count()
    offset = (page - 1) * limit
    students = query.offset(offset).limit(limit).all()

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "students": students
    }

@router.get("/{id}", response_model=dict)
def get_student_details(
    id: int,
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    student = db.query(models.Student).filter(models.Student.id == id).first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found."
        )

    # Fetch borrow history
    history = db.query(models.BorrowRecord).filter(
        models.BorrowRecord.student_id == id
    ).order_by(models.BorrowRecord.borrow_date.desc()).all()

    # Formatted borrow history
    borrow_history = []
    for record in history:
        fine_record = db.query(models.Fine).filter(models.Fine.borrow_record_id == record.id).first()
        borrow_history.append({
            "id": record.id,
            "book_id": record.book_id,
            "book_title": record.book.title,
            "isbn": record.book.isbn,
            "borrow_date": record.borrow_date,
            "due_date": record.due_date,
            "return_date": record.return_date,
            "status": record.status,
            "fine_amount": fine_record.fine_amount if fine_record else 0.0,
            "fine_status": fine_record.status if fine_record else "none"
        })

    return {
        "student": student,
        "borrow_history": borrow_history
    }

@router.put("/{id}", response_model=schemas.StudentWithUserOut)
def update_student(
    id: int,
    student_update: schemas.StudentUpdate,
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    student = db.query(models.Student).filter(models.Student.id == id).first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found."
        )

    user = student.user

    # Update User model attributes
    if student_update.full_name is not None:
        user.full_name = student_update.full_name
    if student_update.phone is not None:
        user.phone = student_update.phone
    if student_update.photo_url is not None:
        user.photo_url = student_update.photo_url

    # Update Student model attributes
    if student_update.department is not None:
        student.department = student_update.department
    if student_update.year is not None:
        student.year = student_update.year
    if student_update.address is not None:
        student.address = student_update.address

    db.commit()
    db.refresh(student)
    return student

@router.delete("/{id}", status_code=status.HTTP_200_OK)
def delete_student(
    id: int,
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    student = db.query(models.Student).filter(models.Student.id == id).first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found."
        )

    # Note: deleting the user record cascade-deletes the student profile due to cascade="all, delete-orphan"
    user_to_delete = student.user
    db.delete(user_to_delete)
    db.commit()

    return {"message": "Student account and profile deleted successfully."}
