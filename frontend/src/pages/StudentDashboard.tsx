import React, { useState, useEffect } from 'react';
import { 
  Book as BookIcon, Calendar, CheckCircle2, Clock, 
  Search, RefreshCw, AlertCircle, Bookmark, DollarSign
} from 'lucide-react';
import { api } from '../api/client';
import toast from 'react-hot-toast';

interface Book {
  id: number;
  isbn: str;
  title: string;
  author: string;
  publisher: string;
  category: string;
  total_copies: number;
  available_copies: number;
  cover_image_url: string;
  description: string;
  status: string;
}

interface BorrowRecord {
  id: number;
  book: Book;
  borrow_date: string;
  due_date: string;
  return_date?: string;
  status: string;
  fine_amount: number;
  fine_status: string;
}

export const StudentDashboard: React.FC = () => {
  // Tabs: 'my_books' | 'history' | 'catalog'
  const [activeTab, setActiveTab] = useState<'my_books' | 'history' | 'catalog'>('my_books');
  
  // Data States
  const [borrowed, setBorrowed] = useState<BorrowRecord[]>([]);
  const [history, setHistory] = useState<BorrowRecord[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  
  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalBooks, setTotalBooks] = useState(0);

  // UI States
  const [loading, setLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [renewingId, setRenewingId] = useState<number | null>(null);

  const fetchStudentData = async () => {
    setLoading(true);
    try {
      const data = await api.get('/api/my-books');
      setBorrowed(data.borrowed);
      setHistory(data.history);
      
      const catData = await api.get('/api/books/categories');
      setCategories(catData);
    } catch (err: any) {
      toast.error('Failed to load borrowing records: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const searchCatalog = async () => {
    setSearchLoading(true);
    try {
      let url = `/api/books?page=${page}&limit=8`;
      if (searchQuery) url += `&search=${encodeURIComponent(searchQuery)}`;
      if (selectedCategory) url += `&category=${encodeURIComponent(selectedCategory)}`;
      if (selectedStatus) url += `&status=${encodeURIComponent(selectedStatus)}`;
      
      const data = await api.get(url);
      setBooks(data.books);
      setTotalBooks(data.total);
    } catch (err: any) {
      toast.error('Catalog search failed: ' + err.message);
    } finally {
      setSearchLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentData();
  }, []);

  useEffect(() => {
    if (activeTab === 'catalog') {
      searchCatalog();
    }
  }, [activeTab, searchQuery, selectedCategory, selectedStatus, page]);

  const handleRenew = async (recordId: number) => {
    setRenewingId(recordId);
    try {
      const result = await api.post(`/api/borrows/${recordId}/renew`, {});
      toast.success(result.message);
      
      // Update locally
      setBorrowed(prev => prev.map(rec => {
        if (rec.id === recordId) {
          return {
            ...rec,
            due_date: result.new_due_date
          };
        }
        return rec;
      }));
    } catch (err: any) {
      toast.error(err.detail || 'Renewal failed.');
    } finally {
      setRenewingId(null);
    }
  };

  const isOverdue = (dueDateStr: string) => {
    return new Date(dueDateStr).getTime() < new Date().getTime();
  };

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <div className="h-10 w-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 dark:text-slate-400 font-medium font-sans">Retreiving student dashboard details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      
      {/* Dynamic Tab Switcher */}
      <div className="flex border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab('my_books')}
          className={`px-5 py-3 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'my_books' 
              ? 'border-primary-500 text-primary-500' 
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700'
          }`}
        >
          My Borrowed Books ({borrowed.length})
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-5 py-3 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'history' 
              ? 'border-primary-500 text-primary-500' 
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700'
          }`}
        >
          Borrowing History
        </button>
        <button
          onClick={() => setActiveTab('catalog')}
          className={`px-5 py-3 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'catalog' 
              ? 'border-primary-500 text-primary-500' 
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700'
          }`}
        >
          Search Library Catalog
        </button>
      </div>

      {/* Tab 1: Current Borrows */}
      {activeTab === 'my_books' && (
        <div className="space-y-4">
          {borrowed.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
              <Bookmark className="h-10 w-10 text-slate-400 mx-auto mb-3" />
              <p className="font-bold text-slate-800 dark:text-white">No books currently borrowed</p>
              <p className="text-xs text-slate-500 mt-1">Explore our search catalog to find and issue your next book.</p>
              <button 
                onClick={() => setActiveTab('catalog')} 
                className="mt-4 px-4 py-2 bg-primary-500 text-white rounded-lg text-xs font-semibold hover:bg-primary-600 transition-colors"
              >
                Browse Catalog
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {borrowed.map((record) => {
                const overdue = isOverdue(record.due_date);
                return (
                  <div key={record.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow-sm">
                    <div>
                      {/* Cover & Title */}
                      <div className="flex gap-4 mb-4">
                        <img 
                          src={record.book.cover_image_url || 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=120'} 
                          alt={record.book.title} 
                          className="w-16 h-20 object-cover rounded-lg border border-slate-100 dark:border-slate-800 shadow-sm"
                        />
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-slate-850 dark:text-white truncate" title={record.book.title}>
                            {record.book.title}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">{record.book.author}</p>
                          <span className="inline-block mt-2 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                            {record.book.category}
                          </span>
                        </div>
                      </div>

                      {/* Transaction info */}
                      <div className="space-y-2 py-3 border-t border-b border-slate-100 dark:border-slate-850 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-450 dark:text-slate-500">Borrowed Date</span>
                          <span className="font-medium text-slate-750 dark:text-slate-300">
                            {new Date(record.borrow_date).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-450 dark:text-slate-500">Due Date</span>
                          <span className={`font-semibold flex items-center gap-1 ${overdue ? 'text-red-500' : 'text-slate-700 dark:text-slate-350'}`}>
                            {overdue ? <AlertCircle className="h-3.5 w-3.5" /> : <Calendar className="h-3.5 w-3.5 text-slate-400" />}
                            {new Date(record.due_date).toLocaleDateString()}
                          </span>
                        </div>
                        {record.fine_amount > 0 && (
                          <div className="flex justify-between items-center text-red-500 font-medium">
                            <span>Outstanding Fine</span>
                            <span className="flex items-center">
                              <DollarSign className="h-3.5 w-3.5" />
                              {record.fine_amount.toFixed(2)} ({record.fine_status})
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Renew trigger */}
                    <div className="mt-4">
                      <button
                        onClick={() => handleRenew(record.id)}
                        disabled={overdue || renewingId === record.id}
                        className="w-full flex items-center justify-center gap-2 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-700 dark:text-white rounded-xl text-xs font-semibold transition-all disabled:opacity-50"
                      >
                        {renewingId === record.id ? (
                          <div className="h-4 w-4 border-2 border-slate-500 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5" />
                        )}
                        <span>Renew Book</span>
                      </button>
                      {overdue && (
                        <p className="text-[10px] text-red-500 text-center mt-1.5 font-medium">Overdue books must be returned in person to clear fines.</p>
                      )}
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Borrowing History */}
      {activeTab === 'history' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-150 dark:border-slate-800">
                  <th className="p-4">Book Title</th>
                  <th className="p-4">Borrow Date</th>
                  <th className="p-4">Due Date</th>
                  <th className="p-4">Return Date</th>
                  <th className="p-4">Fine Charged</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                {history.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-550 dark:text-slate-400">
                      No returned records found in your profile logs.
                    </td>
                  </tr>
                ) : (
                  history.map((record) => (
                    <tr key={record.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <BookIcon className="h-4 w-4 text-slate-400 flex-shrink-0" />
                          <div className="font-semibold text-slate-800 dark:text-white">{record.book.title}</div>
                        </div>
                      </td>
                      <td className="p-4 text-slate-550 dark:text-slate-400">
                        {new Date(record.borrow_date).toLocaleDateString()}
                      </td>
                      <td className="p-4 text-slate-550 dark:text-slate-400">
                        {new Date(record.due_date).toLocaleDateString()}
                      </td>
                      <td className="p-4 text-slate-550 dark:text-slate-400 font-semibold text-green-600 dark:text-green-450">
                        {record.return_date ? new Date(record.return_date).toLocaleDateString() : '-'}
                      </td>
                      <td className="p-4">
                        {record.fine_amount > 0 ? (
                          <span className={`font-semibold ${record.fine_status === 'paid' ? 'text-green-600' : 'text-red-500'}`}>
                            ${record.fine_amount.toFixed(2)} ({record.fine_status})
                          </span>
                        ) : (
                          <span className="text-slate-400">$0.00</span>
                        )}
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-50 dark:bg-green-950/20 text-green-500">
                          Returned
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Catalog Search */}
      {activeTab === 'catalog' && (
        <div className="space-y-6">
          
          {/* Catalog Filter Box */}
          <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-2">Search Catalog</label>
              <div className="relative">
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Title, Author, ISBN..."
                  className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                />
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-2">Book Category</label>
              <select 
                value={selectedCategory} 
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-xs text-slate-850 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
              >
                <option value="">All Categories</option>
                {categories.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-2">Availability Status</label>
              <select 
                value={selectedStatus} 
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-xs text-slate-850 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
              >
                <option value="">Any Status</option>
                <option value="Available">Available</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
            </div>

            <button 
              onClick={searchCatalog}
              className="py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <Search className="h-4 w-4" />
              <span>Refresh Search</span>
            </button>
          </div>

          {/* Results List */}
          {searchLoading ? (
            <div className="flex justify-center py-20">
              <div className="h-8 w-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : books.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">No matching books found in our library collection.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
              {books.map((book) => {
                const available = book.available_copies > 0;
                return (
                  <div key={book.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col justify-between shadow-sm hover:shadow transition-shadow">
                    <div>
                      {/* Image cover placeholder */}
                      <div className="w-full h-44 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden mb-3 relative border border-slate-100 dark:border-slate-850 shadow-inner">
                        <img 
                          src={book.cover_image_url || 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=240'} 
                          alt={book.title} 
                          className="w-full h-full object-cover"
                        />
                        <span className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[9px] font-extrabold tracking-wider uppercase ${
                          available ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-650'
                        }`}>
                          {book.status}
                        </span>
                      </div>
                      <h5 className="font-bold text-xs text-slate-800 dark:text-white line-clamp-1">{book.title}</h5>
                      <p className="text-[10px] text-slate-500 mt-1 line-clamp-1">By {book.author}</p>
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-850 mt-3 pt-3 flex items-center justify-between text-[10px] font-semibold text-slate-500">
                      <span>Shelf: {book.shelf_number || 'N/A'}</span>
                      <span className={available ? 'text-green-600' : 'text-red-500'}>
                        {book.available_copies} / {book.total_copies} Copies Available
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Simple pagination buttons */}
          {totalBooks > 8 && (
            <div className="flex justify-center gap-3 mt-4">
              <button 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3.5 py-1.5 border border-slate-200 dark:border-slate-750 text-xs rounded-lg font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-xs self-center text-slate-500">Page {page} of {Math.ceil(totalBooks / 8)}</span>
              <button 
                onClick={() => setPage(p => p + 1)}
                disabled={page * 8 >= totalBooks}
                className="px-3.5 py-1.5 border border-slate-200 dark:border-slate-750 text-xs rounded-lg font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}

        </div>
      )}

    </div>
  );
};
