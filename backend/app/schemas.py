from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime

# --- Token Schemas ---
class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    name: str
    email: str

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

# --- User Schemas ---
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    phone: Optional[str] = None
    photo_url: Optional[str] = None

class UserCreate(UserBase):
    password: str
    role: str = "student"

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    photo_url: Optional[str] = None
    password: Optional[str] = None

class UserOut(UserBase):
    id: int
    role: str
    created_at: datetime

    class Config:
        from_attributes = True

# --- Student Schemas ---
class StudentBase(BaseModel):
    roll_number: str
    department: str
    year: str
    address: Optional[str] = None

class StudentCreate(StudentBase):
    email: EmailStr
    password: str
    full_name: str
    phone: Optional[str] = None
    photo_url: Optional[str] = None

class StudentUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    department: Optional[str] = None
    year: Optional[str] = None
    photo_url: Optional[str] = None

class StudentOut(StudentBase):
    id: int
    user_id: int

    class Config:
        from_attributes = True

class StudentWithUserOut(BaseModel):
    id: int
    user_id: int
    roll_number: str
    department: str
    year: str
    address: Optional[str] = None
    user: UserOut

    class Config:
        from_attributes = True

# --- Book Schemas ---
class BookBase(BaseModel):
    isbn: str
    title: str
    author: str
    publisher: str
    category: str
    edition: Optional[str] = None
    language: str = "English"
    shelf_number: Optional[str] = None
    total_copies: int = 1
    available_copies: int = 1
    cover_image_url: Optional[str] = None
    description: Optional[str] = None
    status: str = "Available"

class BookCreate(BookBase):
    pass

class BookUpdate(BaseModel):
    isbn: Optional[str] = None
    title: Optional[str] = None
    author: Optional[str] = None
    publisher: Optional[str] = None
    category: Optional[str] = None
    edition: Optional[str] = None
    language: Optional[str] = None
    shelf_number: Optional[str] = None
    total_copies: Optional[int] = None
    available_copies: Optional[int] = None
    cover_image_url: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None

class BookOut(BookBase):
    id: int

    class Config:
        from_attributes = True

# --- Borrow / Return Schemas ---
class BorrowCreate(BaseModel):
    book_id: int
    student_id: int
    due_date: Optional[datetime] = None  # Admin can set, otherwise settings default

class BorrowRecordOut(BaseModel):
    id: int
    book_id: int
    student_id: int
    borrow_date: datetime
    due_date: datetime
    return_date: Optional[datetime] = None
    status: str
    book: BookOut
    student: StudentWithUserOut

    class Config:
        from_attributes = True

class ReturnRequest(BaseModel):
    borrow_record_id: int

class ReceiptOut(BaseModel):
    receipt_id: str
    transaction_type: str  # "Borrow" | "Return"
    library_name: str
    library_address: str
    library_contact: str
    student_name: str
    roll_number: str
    book_title: str
    isbn: str
    date: datetime
    due_date: Optional[datetime] = None
    return_date: Optional[datetime] = None
    overdue_days: Optional[int] = 0
    fine_amount: Optional[float] = 0.0

# --- Fine Schemas ---
class FineOut(BaseModel):
    id: int
    borrow_record_id: int
    fine_amount: float
    status: str
    paid_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# --- Notification Schemas ---
class NotificationOut(BaseModel):
    id: int
    user_id: int
    type: str
    message: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True

# --- Settings Schemas ---
class SettingsOut(BaseModel):
    id: int
    library_name: str
    address: str
    contact_number: str
    fine_per_day: float
    max_borrow_limit: int
    loan_duration_days: int

    class Config:
        from_attributes = True

class SettingsUpdate(BaseModel):
    library_name: Optional[str] = None
    address: Optional[str] = None
    contact_number: Optional[str] = None
    fine_per_day: Optional[float] = None
    max_borrow_limit: Optional[int] = None
    loan_duration_days: Optional[int] = None

# --- Dashboard Schemas ---
class MonthlyBorrowTrend(BaseModel):
    month: str
    borrows: int

class BookCategoryStat(BaseModel):
    category: str
    count: int

class BookBorrowStat(BaseModel):
    title: str
    count: int

class DashboardStats(BaseModel):
    total_books: int
    books_available: int
    books_borrowed: int
    total_students: int
    overdue_books: int
    today_returns: int
    monthly_trends: List[MonthlyBorrowTrend]
    category_stats: List[BookCategoryStat]
    top_borrowed_books: List[BookBorrowStat]
