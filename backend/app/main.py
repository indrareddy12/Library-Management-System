from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base
from .seed import start_seeding
from .routers import auth, profile, students, books, borrow_return, dashboard, settings, notifications, reports

# Create database tables
Base.metadata.create_all(bind=engine)

# Seed database
start_seeding()

app = FastAPI(
    title="Library Management System API",
    description="REST backend endpoints for the responsive Library Management System.",
    version="1.0.0"
)

# CORS middleware configuration
origins = [
    "http://localhost:5173",  # React local dev server
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "*"                       # Allow all for testing flexibility
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API endpoints routers
app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(students.router)
app.include_router(books.router)
app.include_router(borrow_return.router)
app.include_router(dashboard.router)
app.include_router(settings.router)
app.include_router(notifications.router)
app.include_router(reports.router)

@app.get("/", tags=["Health Check"])
def index():
    return {
        "status": "online",
        "service": "Library Management System API",
        "documentation": "/docs"
    }
