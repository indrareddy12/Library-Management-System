import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  BookOpen, CheckCircle, Clock, Users, ArrowUpRight, 
  ArrowDownRight, Plus, RefreshCw, BarChart2, Calendar, FileText
} from 'lucide-react';
import { api } from '../api/client';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, 
  PieChart, Pie, Cell, BarChart, Bar, Legend
} from 'recharts';
import toast from 'react-hot-toast';

interface Stats {
  total_books: number;
  books_available: number;
  books_borrowed: number;
  total_students: number;
  overdue_books: number;
  today_returns: number;
  monthly_trends: { month: string; borrows: number }[];
  category_stats: { category: string; count: number }[];
  top_borrowed_books: { title: string; count: number }[];
}

interface Activity {
  id: number;
  student_name: string;
  book_title?: string;
  department?: string;
  date: string;
  type: 'borrow' | 'return' | 'registration';
}

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats | null>(null);
  const [activities, setActivities] = useState<{
    borrows: Activity[];
    returns: Activity[];
    registrations: Activity[];
  }>({ borrows: [], returns: [], registrations: [] });
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [statsData, activitiesData] = await Promise.all([
        api.get('/api/dashboard/stats'),
        api.get('/api/dashboard/recent-activities')
      ]);
      setStats(statsData);
      setActivities(activitiesData);
    } catch (err: any) {
      toast.error('Failed to load dashboard metrics: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading || !stats) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <div className="h-10 w-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 dark:text-slate-400 font-medium">Assembling dashboard analytics...</p>
        </div>
      </div>
    );
  }

  // Predefined chart colors
  const COLORS = ['#4d7cff', '#6366f1', '#a855f7', '#ec4899', '#f43f5e', '#e11d48'];

  // Combine activities and sort by date for a unified activity log feed
  const allActivities = [
    ...activities.borrows,
    ...activities.returns,
    ...activities.registrations
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 8);

  return (
    <div className="p-6 space-y-6">
      
      {/* Overview KPI Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        
        {/* Total Books */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Books</p>
              <h3 className="text-2xl font-bold text-slate-850 dark:text-white mt-2">{stats.total_books}</h3>
            </div>
            <div className="p-2.5 bg-primary-50 dark:bg-primary-950/30 text-primary-500 rounded-xl">
              <BookOpen className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Books Available */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Available</p>
              <h3 className="text-2xl font-bold text-green-600 dark:text-green-400 mt-2">{stats.books_available}</h3>
            </div>
            <div className="p-2.5 bg-green-50 dark:bg-green-950/30 text-green-500 rounded-xl">
              <CheckCircle className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Books Borrowed */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Borrowed</p>
              <h3 className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-2">{stats.books_borrowed}</h3>
            </div>
            <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-500 rounded-xl">
              <RefreshCw className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Total Students */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Students</p>
              <h3 className="text-2xl font-bold text-slate-850 dark:text-white mt-2">{stats.total_students}</h3>
            </div>
            <div className="p-2.5 bg-orange-50 dark:bg-orange-950/30 text-orange-500 rounded-xl">
              <Users className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Overdue Books */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Overdue</p>
              <h3 className="text-2xl font-bold text-red-650 dark:text-red-400 mt-2">{stats.overdue_books}</h3>
            </div>
            <div className="p-2.5 bg-red-50 dark:bg-red-950/30 text-red-500 rounded-xl">
              <Clock className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Today's Returns */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Today's Returns</p>
              <h3 className="text-2xl font-bold text-slate-850 dark:text-white mt-2">{stats.today_returns}</h3>
            </div>
            <div className="p-2.5 bg-teal-50 dark:bg-teal-950/30 text-teal-500 rounded-xl">
              <Calendar className="h-5 w-5" />
            </div>
          </div>
        </div>

      </div>

      {/* Quick Actions Panel */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
        <h4 className="font-bold text-sm text-slate-800 dark:text-white mb-4">Librarian Operations (Quick Actions)</h4>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <button 
            onClick={() => navigate('/admin/books?add=true')}
            className="flex items-center justify-center gap-2 p-3.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold transition-all shadow-sm hover:shadow"
          >
            <Plus className="h-4.5 w-4.5" />
            <span className="text-sm">Add New Book</span>
          </button>
          
          <button 
            onClick={() => navigate('/admin/students?add=true')}
            className="flex items-center justify-center gap-2 p-3.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-700 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl font-semibold transition-all"
          >
            <Plus className="h-4.5 w-4.5" />
            <span className="text-sm">Register Student</span>
          </button>

          <button 
            onClick={() => navigate('/admin/borrow')}
            className="flex items-center justify-center gap-2 p-3.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-700 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl font-semibold transition-all"
          >
            <ArrowUpRight className="h-4.5 w-4.5 text-primary-500" />
            <span className="text-sm">Issue / Borrow</span>
          </button>

          <button 
            onClick={() => navigate('/admin/return')}
            className="flex items-center justify-center gap-2 p-3.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-700 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl font-semibold transition-all"
          >
            <ArrowDownRight className="h-4.5 w-4.5 text-green-500" />
            <span className="text-sm">Return Book</span>
          </button>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Trend Area Chart (Span 2) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-bold text-sm text-slate-800 dark:text-white">Monthly Borrowing Trends</h4>
            <BarChart2 className="h-4 w-4 text-slate-400" />
          </div>
          <div className="h-80">
            {stats.monthly_trends.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-450">No trend data available.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.monthly_trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorBorrows" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4d7cff" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#4d7cff" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" tickLine={false} axisLine={false} style={{ fontSize: '10px', fill: '#64748b' }} />
                  <YAxis tickLine={false} axisLine={false} style={{ fontSize: '10px', fill: '#64748b' }} />
                  <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="borrows" name="Books Issued" stroke="#4d7cff" strokeWidth={2} fillOpacity={1} fill="url(#colorBorrows)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Category Pie Chart */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <h4 className="font-bold text-sm text-slate-800 dark:text-white mb-4">Book Categories</h4>
          <div className="h-80 flex flex-col items-center justify-center">
            {stats.category_stats.length === 0 ? (
              <div className="text-xs text-slate-450">No inventory categories seeded.</div>
            ) : (
              <>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.category_stats}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={4}
                        dataKey="count"
                        nameKey="category"
                      >
                        {stats.category_stats.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => [`${value} Books`, 'Count']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {/* Custom Legends list */}
                <div className="flex flex-wrap gap-2.5 justify-center mt-2 max-h-16 overflow-y-auto">
                  {stats.category_stats.map((item, idx) => (
                    <div key={item.category} className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                      <span>{item.category} ({item.count})</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Most Borrowed Books Bar Chart (Span 2) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <h4 className="font-bold text-sm text-slate-800 dark:text-white mb-4">Most Borrowed Titles</h4>
          <div className="h-80">
            {stats.top_borrowed_books.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-450">No books have been borrowed yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.top_borrowed_books} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="title" tickLine={false} axisLine={false} style={{ fontSize: '10px', fill: '#64748b' }} tickFormatter={(val) => val.length > 15 ? val.slice(0, 15) + '...' : val} />
                  <YAxis tickLine={false} axisLine={false} style={{ fontSize: '10px', fill: '#64748b' }} />
                  <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                  <Bar dataKey="count" name="Times Issued" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Recent Activities Log */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col">
          <h4 className="font-bold text-sm text-slate-800 dark:text-white mb-4 font-sans">Recent Library Activities</h4>
          <div className="flex-1 overflow-y-auto space-y-4 max-h-[300px] pr-1">
            {allActivities.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-500 dark:text-slate-400">No actions recorded.</div>
            ) : (
              allActivities.map((act, index) => {
                let badgeColor = 'bg-primary-50 dark:bg-primary-950/20 text-primary-500';
                let actionVerb = '';
                let details = '';

                if (act.type === 'borrow') {
                  badgeColor = 'bg-indigo-50 dark:bg-indigo-950/20 text-indigo-500';
                  actionVerb = 'borrowed';
                  details = `"${act.book_title}"`;
                } else if (act.type === 'return') {
                  badgeColor = 'bg-green-50 dark:bg-green-950/20 text-green-500';
                  actionVerb = 'returned';
                  details = `"${act.book_title}"`;
                } else if (act.type === 'registration') {
                  badgeColor = 'bg-orange-50 dark:bg-orange-950/20 text-orange-500';
                  actionVerb = 'registered';
                  details = `in ${act.department}`;
                }

                return (
                  <div key={`${act.type}-${act.id}-${index}`} className="flex items-start gap-3.5 text-xs text-slate-700 dark:text-slate-350">
                    <span className={`px-2 py-1 rounded-md text-[10px] font-bold ${badgeColor} capitalize`}>
                      {act.type}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="leading-tight">
                        <span className="font-bold text-slate-850 dark:text-white">{act.student_name}</span>{' '}
                        {actionVerb} <span className="italic">{details}</span>.
                      </p>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 block mt-1">
                        {new Date(act.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
