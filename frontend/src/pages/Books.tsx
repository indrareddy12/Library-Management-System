import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { 
  Plus, Search, Edit2, Trash2, ArrowUpDown, 
  X, Save, BookOpen, AlertTriangle
} from 'lucide-react';
import { api } from '../api/client';
import toast from 'react-hot-toast';

interface Book {
  id: number;
  isbn: string;
  title: string;
  author: string;
  publisher: string;
  category: string;
  edition: string;
  language: string;
  shelf_number: string;
  total_copies: number;
  available_copies: number;
  cover_image_url: string;
  description: string;
  status: string;
}

export const Books: React.FC = () => {
  const location = useLocation();
  
  // Catalog List States
  const [books, setBooks] = useState<Book[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal / Form States
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);

  // Form Fields
  const [isbn, setIsbn] = useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [publisher, setPublisher] = useState('');
  const [bookCategory, setBookCategory] = useState('');
  const [edition, setEdition] = useState('');
  const [language, setLanguage] = useState('English');
  const [shelfNumber, setShelfNumber] = useState('');
  const [totalCopies, setTotalCopies] = useState(1);
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const fetchBooks = async () => {
    setLoading(true);
    try {
      let url = `/api/books?page=${page}&limit=10`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      if (category) url += `&category=${encodeURIComponent(category)}`;
      if (statusFilter) url += `&status=${encodeURIComponent(statusFilter)}`;

      const data = await api.get(url);
      setBooks(data.books);
      setTotal(data.total);

      const catData = await api.get('/api/books/categories');
      setCategories(catData);
    } catch (err: any) {
      toast.error('Failed to load books catalog: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, [page, search, category, statusFilter]);

  // Check URL query parameters (for Dashboard quick action)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('add') === 'true') {
      resetForm();
      setShowAddModal(true);
    }
  }, [location]);

  const resetForm = () => {
    setIsbn('');
    setTitle('');
    setAuthor('');
    setPublisher('');
    setBookCategory('');
    setEdition('');
    setLanguage('English');
    setShelfNumber('');
    setTotalCopies(1);
    setCoverImageUrl('');
    setDescription('');
  };

  const handleOpenEdit = (book: Book) => {
    setSelectedBook(book);
    setIsbn(book.isbn);
    setTitle(book.title);
    setAuthor(book.author);
    setPublisher(book.publisher);
    setBookCategory(book.category);
    setEdition(book.edition || '');
    setLanguage(book.language || 'English');
    setShelfNumber(book.shelf_number || '');
    setTotalCopies(book.total_copies);
    setCoverImageUrl(book.cover_image_url || '');
    setDescription(book.description || '');
    setShowEditModal(true);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isbn || !title || !author || !publisher || !bookCategory) {
      toast.error('All asterisked (*) fields are required.');
      return;
    }

    setFormLoading(true);
    try {
      await api.post('/api/books', {
        isbn, title, author, publisher,
        category: bookCategory, edition, language,
        shelf_number: shelfNumber, total_copies: totalCopies,
        available_copies: totalCopies, cover_image_url: coverImageUrl || null,
        description: description || null
      });
      toast.success(`Book "${title}" added successfully!`);
      resetForm();
      setShowAddModal(false);
      fetchBooks();
    } catch (err: any) {
      toast.error(err.detail || 'Failed to create book.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBook) return;
    if (!isbn || !title || !author || !publisher || !bookCategory) {
      toast.error('All asterisked (*) fields are required.');
      return;
    }

    setFormLoading(true);
    try {
      // Calculate available copies difference if total copies changed
      const diff = totalCopies - selectedBook.total_copies;
      const newAvailable = Math.max(0, selectedBook.available_copies + diff);

      await api.put(`/api/books/${selectedBook.id}`, {
        isbn, title, author, publisher,
        category: bookCategory, edition, language,
        shelf_number: shelfNumber, total_copies: totalCopies,
        available_copies: newAvailable, cover_image_url: coverImageUrl || null,
        description: description || null
      });
      toast.success('Book updated successfully!');
      setShowEditModal(false);
      fetchBooks();
    } catch (err: any) {
      toast.error(err.detail || 'Failed to update book.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: number, bookTitle: string) => {
    const confirm = window.confirm(`Are you sure you want to delete "${bookTitle}"?`);
    if (!confirm) return;

    try {
      await api.delete(`/api/books/${id}`);
      toast.success('Book deleted successfully.');
      fetchBooks();
    } catch (err: any) {
      toast.error(err.detail || 'Delete failed.');
    }
  };

  return (
    <div className="p-6 space-y-6">
      
      {/* Search and Action Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        
        {/* Left Side Filters */}
        <div className="flex flex-wrap gap-3 flex-1 max-w-3xl">
          <div className="relative flex-1 min-w-[200px]">
            <input 
              type="text" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, author, ISBN..."
              className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            />
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl text-xs text-slate-700 dark:text-white focus:outline-none focus:ring-2"
          >
            <option value="">All Categories</option>
            {categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl text-xs text-slate-700 dark:text-white focus:outline-none focus:ring-2"
          >
            <option value="">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
        </div>

        {/* Add Book Button */}
        <button
          onClick={() => {
            resetForm();
            setShowAddModal(true);
          }}
          className="flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Book</span>
        </button>

      </div>

      {/* Grid or Table Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : books.length === 0 ? (
          <div className="text-center py-20">
            <BookOpen className="h-10 w-10 text-slate-350 mx-auto mb-3" />
            <p className="font-semibold text-slate-700 dark:text-slate-300">No books found in collection.</p>
            <p className="text-xs text-slate-500 mt-1">Try clearing filters or search strings.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-150 dark:border-slate-800">
                  <th className="p-4">Cover / Title</th>
                  <th className="p-4">ISBN</th>
                  <th className="p-4">Author</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Shelf No</th>
                  <th className="p-4">Copies Available</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                {books.map((book) => (
                  <tr key={book.id} className="hover:bg-slate-50/30 dark:hover:bg-slate-850/30 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <img 
                          src={book.cover_image_url || 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=100'} 
                          alt={book.title}
                          className="w-9 h-12 object-cover rounded shadow-sm border border-slate-100 dark:border-slate-800"
                        />
                        <div className="font-semibold text-slate-800 dark:text-white">
                          <p className="line-clamp-1">{book.title}</p>
                          <p className="text-[10px] text-slate-450 dark:text-slate-500 font-medium mt-0.5">{book.publisher}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-slate-600 dark:text-slate-400 font-medium">{book.isbn}</td>
                    <td className="p-4 text-slate-650 dark:text-slate-455 font-medium">{book.author}</td>
                    <td className="p-4">
                      <span className="px-2.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-400 font-medium">
                        {book.category}
                      </span>
                    </td>
                    <td className="p-4 text-slate-600 dark:text-slate-400">{book.shelf_number || 'N/A'}</td>
                    <td className="p-4">
                      <span className={`font-semibold ${book.available_copies > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`}>
                        {book.available_copies} / {book.total_copies}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleOpenEdit(book)}
                          className="p-1.5 text-slate-500 hover:text-primary-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          title="Edit Book"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(book.id, book.title)}
                          className="p-1.5 text-slate-500 hover:text-red-650 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          title="Delete Book"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && total > 10 && (
          <div className="flex justify-between items-center px-6 py-4 border-t border-slate-150 dark:border-slate-850">
            <span className="text-slate-500 text-xs">Showing {(page - 1) * 10 + 1} to {Math.min(page * 10, total)} of {total} books</span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1 bg-slate-50 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-100 transition-colors disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={page * 10 >= total}
                className="px-3 py-1 bg-slate-50 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-100 transition-colors disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL: ADD BOOK */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 relative">
            <button 
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>
            
            <h3 className="text-lg font-bold text-slate-850 dark:text-white mb-6">Add New Book to Catalog</h3>
            
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">ISBN *</label>
                  <input type="text" value={isbn} onChange={e => setIsbn(e.target.value)} placeholder="e.g. 9780132350884" className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Book Title *</label>
                  <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Clean Code" className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Author *</label>
                  <input type="text" value={author} onChange={e => setAuthor(e.target.value)} placeholder="e.g. Robert C. Martin" className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Publisher *</label>
                  <input type="text" value={publisher} onChange={e => setPublisher(e.target.value)} placeholder="e.g. Prentice Hall" className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Category *</label>
                  <input type="text" value={bookCategory} onChange={e => setBookCategory(e.target.value)} placeholder="e.g. Computer Science" className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Edition</label>
                  <input type="text" value={edition} onChange={e => setEdition(e.target.value)} placeholder="e.g. 1st Edition" className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Language</label>
                  <input type="text" value={language} onChange={e => setLanguage(e.target.value)} placeholder="English" className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Shelf Number</label>
                  <input type="text" value={shelfNumber} onChange={e => setShelfNumber(e.target.value)} placeholder="e.g. CS-A1-04" className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Total Copies</label>
                  <input type="number" min={1} value={totalCopies} onChange={e => setTotalCopies(parseInt(e.target.value) || 1)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Cover Image URL</label>
                  <input type="text" value={coverImageUrl} onChange={e => setCoverImageUrl(e.target.value)} placeholder="https://..." className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Book Description</label>
                  <textarea rows={3} value={description} onChange={e => setDescription(e.target.value)} placeholder="Brief summary of the book content..." className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20" />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border border-slate-200 dark:border-slate-750 text-xs rounded-xl hover:bg-slate-100 text-slate-650">Cancel</button>
                <button type="submit" disabled={formLoading} className="flex items-center gap-1.5 px-4 py-2 bg-primary-500 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50">
                  {formLoading ? 'Submitting...' : 'Add Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT BOOK */}
      {showEditModal && selectedBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 relative">
            <button 
              onClick={() => setShowEditModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>
            
            <h3 className="text-lg font-bold text-slate-850 dark:text-white mb-6">Edit Book Catalog Info</h3>
            
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">ISBN *</label>
                  <input type="text" value={isbn} onChange={e => setIsbn(e.target.value)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Book Title *</label>
                  <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Author *</label>
                  <input type="text" value={author} onChange={e => setAuthor(e.target.value)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Publisher *</label>
                  <input type="text" value={publisher} onChange={e => setPublisher(e.target.value)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Category *</label>
                  <input type="text" value={bookCategory} onChange={e => setBookCategory(e.target.value)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Edition</label>
                  <input type="text" value={edition} onChange={e => setEdition(e.target.value)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Language</label>
                  <input type="text" value={language} onChange={e => setLanguage(e.target.value)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Shelf Number</label>
                  <input type="text" value={shelfNumber} onChange={e => setShelfNumber(e.target.value)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1 flex items-center gap-1">Total Copies <span className="text-[10px] text-slate-400 font-normal">(Available: {selectedBook.available_copies})</span></label>
                  <input type="number" min={1} value={totalCopies} onChange={e => setTotalCopies(parseInt(e.target.value) || 1)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Cover Image URL</label>
                  <input type="text" value={coverImageUrl} onChange={e => setCoverImageUrl(e.target.value)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Book Description</label>
                  <textarea rows={3} value={description} onChange={e => setDescription(e.target.value)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4">
                <button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2 border border-slate-200 dark:border-slate-750 text-xs rounded-xl hover:bg-slate-100 text-slate-650">Cancel</button>
                <button type="submit" disabled={formLoading} className="flex items-center gap-1.5 px-4 py-2 bg-primary-500 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50">
                  {formLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
