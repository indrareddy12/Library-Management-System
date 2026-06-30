import React, { useState, useEffect } from 'react';
import { Menu, Sun, Moon, Bell, CheckCircle } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import toast from 'react-hot-toast';

interface HeaderProps {
  setSidebarOpen: (open: boolean) => void;
  title: string;
}

interface Notification {
  id: number;
  type: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export const Header: React.FC<HeaderProps> = ({ setSidebarOpen, title }) => {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const data = await api.get('/api/notifications');
      setNotifications(data);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll notifications every 30 seconds
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const markAllRead = async () => {
    try {
      await api.put('/api/notifications/read-all', {});
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error('Failed to mark notifications as read.');
    }
  };

  const handleReadSingle = async (id: number) => {
    try {
      await api.put(`/api/notifications/${id}/read`, {});
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const getGreeting = () => {
    const hrs = new Date().getHours();
    if (hrs < 12) return 'Good Morning';
    if (hrs < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-6">
      
      {/* Mobile Sidebar Hamburger & Title */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
        >
          <Menu className="h-6 w-6" />
        </button>
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white lg:text-xl">
            {title}
          </h2>
        </div>
      </div>

      {/* Action Utilities (Theme, Notification, User Info) */}
      <div className="flex items-center gap-4">
        
        {/* Date (Desktop) */}
        <span className="hidden md:inline-block text-xs font-semibold text-slate-500 dark:text-slate-400">
          {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
        </span>

        {/* Theme Switch */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-105 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all border border-slate-100 dark:border-slate-800"
        >
          {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
        </button>

        {/* Notifications Popover */}
        <div className="relative">
          <button
            onClick={() => setShowNotifDropdown(!showNotifDropdown)}
            className="relative p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-105 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all border border-slate-100 dark:border-slate-800"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-4 ring-white dark:ring-slate-900">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifDropdown && (
            <>
              {/* Backing dismiss overlay */}
              <div className="fixed inset-0 z-10" onClick={() => setShowNotifDropdown(false)} />
              
              {/* Dropdown Menu */}
              <div className="absolute right-0 mt-2.5 w-80 z-20 origin-top-right rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 shadow-xl py-2">
                <div className="flex items-center justify-between px-4 py-2 border-b border-slate-150 dark:border-slate-850">
                  <span className="font-bold text-sm text-slate-800 dark:text-white">Notifications</span>
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllRead}
                      className="text-xs font-semibold text-primary-500 hover:text-primary-600 dark:hover:text-primary-400"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-850">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-450">
                      No notifications yet.
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div 
                        key={notif.id} 
                        className={`flex flex-col gap-1 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-850 transition-colors ${
                          !notif.is_read ? 'bg-primary-50/20 dark:bg-primary-950/10' : ''
                        }`}
                        onClick={() => handleReadSingle(notif.id)}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className={`text-xs text-slate-800 dark:text-slate-200 ${!notif.is_read ? 'font-semibold' : ''}`}>
                            {notif.message}
                          </p>
                          {!notif.is_read && (
                            <span className="h-2 w-2 flex-shrink-0 rounded-full bg-primary-500 mt-1.5" />
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500">
                          {new Date(notif.created_at).toLocaleDateString(undefined, { hour: 'numeric', minute: '2-digit' })}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* User Card Greeting */}
        <div className="hidden sm:flex items-center gap-3 pl-2 border-l border-slate-250 dark:border-slate-800">
          <div className="text-right">
            <p className="text-xs text-slate-450 dark:text-slate-500 font-medium">
              {getGreeting()},
            </p>
            <p className="text-xs font-bold text-slate-800 dark:text-white">
              {user?.name.split(' ')[0]}
            </p>
          </div>
        </div>

      </div>
    </header>
  );
};
