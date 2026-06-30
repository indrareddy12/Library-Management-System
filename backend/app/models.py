import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from .database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    role = Column(String, default="student")  # "admin" or "student"
    phone = Column(String, nullable=True)
    photo_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    student_profile = relationship("Student", back_populates="user", uselist=False, cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")

class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    roll_number = Column(String, unique=True, index=True, nullable=False)
    department = Column(String, nullable=False)
    year = Column(String, nullable=False)
    address = Column(String, nullable=True)

    # Relationships
    user = relationship("User", back_populates="student_profile")
    borrow_records = relationship("BorrowRecord", back_populates="student", cascade="all, delete-orphan")

class Book(Base):
    __tablename__ = "books"

    id = Column(Integer, primary_key=True, index=True)
    isbn = Column(String, unique=True, index=True, nullable=False)
    title = Column(String, index=True, nullable=False)
    author = Column(String, index=True, nullable=False)
    publisher = Column(String, nullable=False)
    category = Column(String, index=True, nullable=False)
    edition = Column(String, nullable=True)
    language = Column(String, default="English")
    shelf_number = Column(String, nullable=True)
    total_copies = Column(Integer, default=1)
    available_copies = Column(Integer, default=1)
    cover_image_url = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    status = Column(String, default="Available")  # "Available" or "Out of Stock"

    # Relationships
    borrow_records = relationship("BorrowRecord", back_populates="book")

class BorrowRecord(Base):
    __tablename__ = "borrow_records"

    id = Column(Integer, primary_key=True, index=True)
    book_id = Column(Integer, ForeignKey("books.id"), nullable=False)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    borrow_date = Column(DateTime, default=datetime.datetime.utcnow)
    due_date = Column(DateTime, nullable=False)
    return_date = Column(DateTime, nullable=True)
    status = Column(String, default="borrowed")  # "borrowed", "returned", "overdue"

    # Relationships
    book = relationship("Book", back_populates="borrow_records")
    student = relationship("Student", back_populates="borrow_records")
    fine = relationship("Fine", back_populates="borrow_record", uselist=False, cascade="all, delete-orphan")

class Fine(Base):
    __tablename__ = "fines"

    id = Column(Integer, primary_key=True, index=True)
    borrow_record_id = Column(Integer, ForeignKey("borrow_records.id", ondelete="CASCADE"), nullable=False)
    fine_amount = Column(Float, default=0.0)
    status = Column(String, default="unpaid")  # "unpaid", "paid"
    paid_at = Column(DateTime, nullable=True)

    # Relationships
    borrow_record = relationship("BorrowRecord", back_populates="fine")

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    type = Column(String, nullable=False)  # "due_soon", "overdue", "borrow", "return", "fine"
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="notifications")

class LibrarySetting(Base):
    __tablename__ = "library_settings"

    id = Column(Integer, primary_key=True, index=True)
    library_name = Column(String, default="Central Library")
    address = Column(String, default="123 Library St, Booktown")
    contact_number = Column(String, default="+1234567890")
    fine_per_day = Column(Float, default=1.0)
    max_borrow_limit = Column(Integer, default=5)
    loan_duration_days = Column(Integer, default=14)
