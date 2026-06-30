import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  BookOpen, LayoutDashboard, Book, Users, 
  ArrowLeftRight, FileText, Bell, User, Settings, LogOut
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully.');
    navigate('/login');
  };

  // Define links based on Role
  const adminLinks = [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/books', label: 'Books', icon: Book },
    { to: '/admin/students', label: 'Students', icon: Users },
    { to: '/admin/borrow', label: 'Borrow Book', icon: ArrowLeftRight },
    { to: '/admin/return', label: 'Return Book', icon: ArrowLeftRight },
    { to: '/admin/reports', label: 'Reports', icon: FileText },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  const studentLinks = [
    { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/student/books', label: 'Book Search', icon: Book },
  ];

  const commonLinks = [
    { to: '/profile', label: 'Profile', icon: User },
  ];

  const activeClassName = "flex items-center gap-3 px-4 py-3 rounded-xl bg-primary-50 dark:bg-primary-950/30 text-primary-500 dark:text-primary-400 font-semibold border-r-4 border-primary-500 transition-all";
  const inactiveClassName = "flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white transition-all";

  const renderLinks = () => {
    if (!user) return null;
    const links = user.role === 'admin' ? adminLinks : studentLinks;
    return (
      <nav className="flex flex-col gap-1.5 px-4">
        {links.map((link) => (
          <NavLink 
            key={link.to} 
            to={link.to} 
            onClick={() => setIsOpen(false)}
            className={({ isActive }) => isActive ? activeClassName : inactiveClassName}
          >
            <link.icon className="h-5 w-5 flex-shrink-0" />
            <span>{link.label}</span>
          </NavLink>
        ))}
        {commonLinks.map((link) => (
          <NavLink 
            key={link.to} 
            to={link.to}
            onClick={() => setIsOpen(false)}
            className={({ isActive }) => isActive ? activeClassName : inactiveClassName}
          >
            <link.icon className="h-5 w-5 flex-shrink-0" />
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>
    );
  };

  return (
    <>
      {/* Mobile overlay backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-30 bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar container */}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        
        {/* Sidebar Header Brand */}
        <div className="flex h-16 items-center gap-2.5 px-6 border-b border-slate-100 dark:border-slate-850">
          <div className="p-1.5 bg-primary-100 dark:bg-primary-950/50 text-primary-500 rounded-lg">
            <BookOpen className="h-6 w-6" />
          </div>
          <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-primary-500 to-indigo-600 dark:from-primary-400 dark:to-indigo-400 bg-clip-text text-transparent">
            Athena LMS
          </span>
        </div>

        {/* Navigation list */}
        <div className="flex-1 py-6 overflow-y-auto">
          {renderLinks()}
        </div>

        {/* User Card & Logout Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="h-10 w-10 rounded-full bg-primary-500 text-white font-bold flex items-center justify-center shadow-sm">
              {user?.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate text-slate-850 dark:text-white">{user?.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{user?.role === 'admin' ? 'Librarian Admin' : 'Student Member'}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 text-sm font-semibold transition-colors"
          >
            <LogOut className="h-5 w-5 flex-shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>

      </aside>
    </>
  );
};
