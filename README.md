# Athena - Library Management System

A complete, modern, responsive full-stack Library Management System.

## Tech Stack
- **Frontend**: React (TypeScript) + Tailwind CSS + Recharts + Lucide Icons + Vite
- **Backend**: FastAPI (Python) + SQLAlchemy ORM
- **Database**: PostgreSQL (Fully configured; defaults to local SQLite for zero-setup execution)
- **Authentication**: JWT (JSON Web Tokens) with role-based authorization

## Core Features
1. **Authentication & Roles**: Admin (Librarian) and Student portals.
2. **Admin Dashboard**: KPI widgets, interactive borrow trends/categories metrics, live log feed.
3. **Student Portal**: Book catalog exploration, real-time renewals, active borrows trackers.
4. **Circulation Desks**: Book issuing and returning modules with simulated barcode scanner search fields and automatic overdue fine billing.
5. **Report Compilers**: Compiled PDF prints and downloadable Excel-compatible CSV exports.
6. **Themes**: Seamless light and dark mode toggling.

## Setup Instructions

### 1. Launch Backend API
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Start the FastAPI development server:
   ```bash
   uvicorn app.main:app --reload --port 8080
   ```
   *Note: Swagger docs will be live at `http://127.0.0.1:8080/docs`.*

### 2. Launch Frontend Client
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite server:
   ```bash
   npm run dev
   ```
   *Note: Open `http://localhost:5173` in your browser.*
