from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from ..database import get_db
from .. import models, schemas, auth_utils

router = APIRouter(prefix="/api/profile", tags=["Profile"])

@router.get("", response_model=dict)
def get_profile_details(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db)
):
    profile_data = {
        "id": current_user.id,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "role": current_user.role,
        "phone": current_user.phone,
        "photo_url": current_user.photo_url,
        "created_at": current_user.created_at,
        "student_details": None,
        "borrowed_books_count": 0,
        "returned_books_count": 0,
        "current_fine": 0.0
    }

    if current_user.role == "student":
        student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
        if student:
            profile_data["student_details"] = {
                "id": student.id,
                "roll_number": student.roll_number,
                "department": student.department,
                "year": student.year,
                "address": student.address
            }
            
            # Count borrowed vs returned
            borrowed_count = db.query(models.BorrowRecord).filter(
                models.BorrowRecord.student_id == student.id,
                models.BorrowRecord.status.in_(["borrowed", "overdue"])
            ).count()
            
            returned_count = db.query(models.BorrowRecord).filter(
                models.BorrowRecord.student_id == student.id,
                models.BorrowRecord.status == "returned"
            ).count()
            
            # Calculate current fine
            fine_sum = db.query(func.sum(models.Fine.fine_amount)).join(models.BorrowRecord).filter(
                models.BorrowRecord.student_id == student.id,
                models.Fine.status == "unpaid"
            ).scalar()
            
            profile_data["borrowed_books_count"] = borrowed_count
            profile_data["returned_books_count"] = returned_count
            profile_data["current_fine"] = fine_sum if fine_sum else 0.0

    return profile_data

@router.put("", response_model=schemas.UserOut)
def update_profile(
    profile_update: schemas.UserUpdate,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db)
):
    if profile_update.full_name is not None:
        current_user.full_name = profile_update.full_name
    if profile_update.phone is not None:
        current_user.phone = profile_update.phone
    if profile_update.photo_url is not None:
        current_user.photo_url = profile_update.photo_url
        
    db.commit()
    db.refresh(current_user)
    return current_user

@router.put("/password", status_code=status.HTTP_200_OK)
def change_password(
    password_in: dict,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db)
):
    old_password = password_in.get("old_password")
    new_password = password_in.get("new_password")
    
    if not old_password or not new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Both old_password and new_password fields are required."
        )
        
    if not auth_utils.verify_password(old_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect old password."
        )
        
    current_user.password_hash = auth_utils.get_password_hash(new_password)
    db.commit()
    return {"message": "Password changed successfully."}
