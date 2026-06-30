from sqlalchemy.orm import Session
from .database import engine, SessionLocal
from . import models, auth_utils
import datetime

def seed_database(db: Session):
    # 1. Seed Library Settings
    settings = db.query(models.LibrarySetting).first()
    if not settings:
        settings = models.LibrarySetting(
            library_name="Metropolitan Public Library",
            address="456 Knowledge Avenue, Silicon Valley, CA",
            contact_number="+1 (555) 019-2834",
            fine_per_day=2.50,
            max_borrow_limit=5,
            loan_duration_days=14
        )
        db.add(settings)
        db.commit()
        print("Seeded library settings.")

    # 2. Seed Admin User
    admin = db.query(models.User).filter(models.User.email == "admin@library.com").first()
    if not admin:
        hashed_password = auth_utils.get_password_hash("adminpassword")
        admin = models.User(
            email="admin@library.com",
            password_hash=hashed_password,
            full_name="Librarian Admin",
            role="admin",
            phone="+1 (555) 100-2000",
            photo_url="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200"
        )
        db.add(admin)
        db.commit()
        print("Seeded admin user.")

    # 3. Seed Students
    student_emails = ["student1@library.com", "student2@library.com"]
    departments = ["Computer Science", "Electrical Engineering"]
    roll_numbers = ["CS-2026-001", "EE-2026-042"]
    names = ["Alice Smith", "Bob Jones"]
    
    for i, email in enumerate(student_emails):
        student_user = db.query(models.User).filter(models.User.email == email).first()
        if not student_user:
            hashed_password = auth_utils.get_password_hash("studentpassword")
            student_user = models.User(
                email=email,
                password_hash=hashed_password,
                full_name=names[i],
                role="student",
                phone=f"+1 (555) 900-000{i+1}",
                photo_url=f"https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200" if i==0 else "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200"
            )
            db.add(student_user)
            db.commit()
            db.refresh(student_user)

            student_profile = models.Student(
                user_id=student_user.id,
                roll_number=roll_numbers[i],
                department=departments[i],
                year="Senior Year" if i==0 else "Sophomore Year",
                address="123 Campus Residence Halls" if i==0 else "456 Off-Campus Apartments"
            )
            db.add(student_profile)
            db.commit()
            print(f"Seeded student user: {email}")

    # 4. Seed Books
    sample_books = [
        {
            "isbn": "9780132350884",
            "title": "Clean Code: A Handbook of Agile Software Craftsmanship",
            "author": "Robert C. Martin",
            "publisher": "Prentice Hall",
            "category": "Computer Science",
            "edition": "1st Edition",
            "language": "English",
            "shelf_number": "CS-A1-04",
            "total_copies": 5,
            "available_copies": 4,
            "cover_image_url": "https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&q=80&w=300",
            "description": "Even bad code can function. But if code isn't clean, it can bring a development organization to its knees.",
            "status": "Available"
        },
        {
            "isbn": "9780201633610",
            "title": "Design Patterns: Elements of Reusable Object-Oriented Software",
            "author": "Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides",
            "publisher": "Addison-Wesley Professional",
            "category": "Software Engineering",
            "edition": "1st Edition",
            "language": "English",
            "shelf_number": "CS-B2-12",
            "total_copies": 3,
            "available_copies": 3,
            "cover_image_url": "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=300",
            "description": "These four legendary authors present a catalog of simple and succinct solutions to commonly occurring design problems.",
            "status": "Available"
        },
        {
            "isbn": "9780590353427",
            "title": "Harry Potter and the Sorcerer's Stone",
            "author": "J.K. Rowling",
            "publisher": "Scholastic",
            "category": "Fiction",
            "edition": "Special Edition",
            "language": "English",
            "shelf_number": "F-D4-01",
            "total_copies": 8,
            "available_copies": 7,
            "cover_image_url": "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=300",
            "description": "Harry Potter has no idea how famous he is. That's because he's being raised by his miserable aunt and uncle...",
            "status": "Available"
        },
        {
            "isbn": "9780141439518",
            "title": "Pride and Prejudice",
            "author": "Jane Austen",
            "publisher": "Penguin Classics",
            "category": "Classics",
            "edition": "Revised Edition",
            "language": "English",
            "shelf_number": "C-C1-09",
            "total_copies": 4,
            "available_copies": 4,
            "cover_image_url": "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&q=80&w=300",
            "description": "Pride and Prejudice is an 1813 romantic novel of manners written by Jane Austen.",
            "status": "Available"
        }
    ]

    for book_data in sample_books:
        existing = db.query(models.Book).filter(models.Book.isbn == book_data["isbn"]).first()
        if not existing:
            new_book = models.Book(**book_data)
            db.add(new_book)
            db.commit()
            print(f"Seeded book: {book_data['title']}")

    # 5. Seed some sample borrow records
    book1 = db.query(models.Book).filter(models.Book.isbn == "9780132350884").first()
    book2 = db.query(models.Book).filter(models.Book.isbn == "9780590353427").first()
    student = db.query(models.Student).filter(models.Student.roll_number == "CS-2026-001").first()

    if book1 and student:
        # Check active borrows
        active = db.query(models.BorrowRecord).filter(
            models.BorrowRecord.book_id == book1.id,
            models.BorrowRecord.student_id == student.id
        ).first()
        
        if not active:
            now = datetime.datetime.utcnow()
            # Active borrow
            borrow1 = models.BorrowRecord(
                book_id=book1.id,
                student_id=student.id,
                borrow_date=now - datetime.timedelta(days=5),
                due_date=now + datetime.timedelta(days=9),
                status="borrowed"
            )
            db.add(borrow1)
            
            # Historic returned record with fine paid
            borrow2 = models.BorrowRecord(
                book_id=book2.id,
                student_id=student.id,
                borrow_date=now - datetime.timedelta(days=20),
                due_date=now - datetime.timedelta(days=6),
                return_date=now - datetime.timedelta(days=2),
                status="returned"
            )
            db.add(borrow2)
            db.commit()
            db.refresh(borrow2)
            
            # Add fine for historic record
            fine = models.Fine(
                borrow_record_id=borrow2.id,
                fine_amount=10.00,
                status="paid",
                paid_at=now - datetime.timedelta(days=2)
            )
            db.add(fine)
            
            db.commit()
            print("Seeded transaction records.")

def start_seeding():
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
