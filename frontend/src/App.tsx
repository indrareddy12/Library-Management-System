import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Login } from './pages/Login';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';

// Page Imports
import { AdminDashboard } from './pages/AdminDashboard';
import { StudentDashboard } from './pages/StudentDashboard';
import { Books } from './pages/Books';
import { Students } from './pages/Students';
import { BorrowBook } from './pages/BorrowBook';
import { ReturnBook } from './pages/ReturnBook';
import { Profile } from './pages/Profile';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';

// --- Protected Route Helper ---
const ProtectedRoute: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="h-8 w-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

// --- Admin Route Helper ---
const AdminRoute: React.FC = () => {
  const { user } = useAuth();
  if (user?.role !== 'admin') {
    return <Navigate to="/student/dashboard" replace />;
  }
  return <Outlet />;
};

// --- Layout Wrapper ---
interface LayoutProps {
  title: string;
}

const AppLayout: React.FC<LayoutProps> = ({ title }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans">
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header setSidebarOpen={setSidebarOpen} title={title} />
        <main className="flex-1 overflow-y-auto bg-slate-50/50 dark:bg-slate-950/20">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export const AppContent: React.FC = () => {
  const { user } = useAuth();

  return (
    <BrowserRouter>
      {/* Toast provider */}
      <Toaster 
        position="top-right"
        toastOptions={{
          style: {
            borderRadius: '12px',
            background: '#334155',
            color: '#fff',
            fontSize: '13px',
          },
          success: {
            duration: 3500,
            style: {
              background: '#0f172a',
            }
          },
          error: {
            duration: 4000,
            style: {
              background: '#7f1d1d',
            }
          }
        }}
      />
      <Routes>
        {/* Public Login Route */}
        <Route path="/login" element={<Login />} />
        
        {/* Protected Routes Layout */}
        <Route element={<ProtectedRoute />}>
          
          {/* Admin Restricted Routes */}
          <Route element={<AdminRoute />}>
            <Route element={<AppLayout title="Librarian Dashboard" />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
            </Route>
            <Route element={<AppLayout title="Catalog Management" />}>
              <Route path="/admin/books" element={<Books />} />
            </Route>
            <Route element={<AppLayout title="Student Profiles" />}>
              <Route path="/admin/students" element={<Students />} />
            </Route>
            <Route element={<AppLayout title="Issue / Borrow Book" />}>
              <Route path="/admin/borrow" element={<BorrowBook />} />
            </Route>
            <Route element={<AppLayout title="Return Books Management" />}>
              <Route path="/admin/return" element={<ReturnBook />} />
            </Route>
            <Route element={<AppLayout title="System Reports" />}>
              <Route path="/admin/reports" element={<Reports />} />
            </Route>
            <Route element={<AppLayout title="Settings Config" />}>
              <Route path="/admin/settings" element={<Settings />} />
            </Route>
          </Route>

          {/* Student Routes */}
          <Route element={<AppLayout title="Student Portal" />}>
            <Route path="/student/dashboard" element={<StudentDashboard />} />
            <Route path="/student/books" element={<StudentDashboard />} /> {/* Point search link here */}
          </Route>

          {/* Shared Routes */}
          <Route element={<AppLayout title="My Account Profile" />}>
            <Route path="/profile" element={<Profile />} />
          </Route>

        </Route>

        {/* Catch-all redirect */}
        <Route 
          path="*" 
          element={
            user 
              ? (user.role === 'admin' ? <Navigate to="/admin/dashboard" replace /> : <Navigate to="/student/dashboard" replace />)
              : <Navigate to="/login" replace />
          } 
        />
      </Routes>
    </BrowserRouter>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
};
