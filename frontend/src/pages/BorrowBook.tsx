import React, { useState, useEffect } from 'react';
import { 
  Search, ArrowRight, Calendar, User, BookOpen, 
  CheckCircle2, AlertTriangle, FileText, Printer, ScanLine
} from 'lucide-react';
import { api } from '../api/client';
import toast from 'react-hot-toast';

interface Student {
  id: number;
  roll_number: string;
  department: string;
  year: string;
  user: { full_name: string; email: string };
}

interface Book {
  id: number;
  isbn: string;
  title: string;
  author: string;
  available_copies: number;
  status: string;
}

interface Receipt {
  receipt_id: string;
  transaction_type: string;
  library_name: string;
  library_address: string;
  library_contact: string;
  student_name: string;
  roll_number: string;
  book_title: string;
  isbn: string;
  date: string;
  due_date: string;
}

export const BorrowBook: React.FC = () => {
  // Input selectors
  const [studentSearch, setStudentSearch] = useState('');
  const [bookSearch, setBookSearch] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');

  // Results list
  const [students, setStudents] = useState<Student[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  
  // Selections
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [dueDate, setDueDate] = useState('');

  // UI States
  const [searchLoading, setSearchLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  // Set default due date to 14 days from now
  useEffect(() => {
    const defaultDue = new Date();
    defaultDue.setDate(defaultDue.getDate() + 14);
    setDueDate(defaultDue.toISOString().split('T')[0]);
  }, []);

  const handleStudentSearch = async () => {
    if (!studentSearch.trim()) return;
    setSearchLoading(true);
    try {
      const data = await api.get(`/api/students?search=${encodeURIComponent(studentSearch)}&limit=5`);
      setStudents(data.students);
    } catch (err: any) {
      toast.error('Student search failed: ' + err.message);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleBookSearch = async () => {
    if (!bookSearch.trim()) return;
    setSearchLoading(true);
    try {
      const data = await api.get(`/api/books?search=${encodeURIComponent(bookSearch)}&limit=5`);
      setBooks(data.books);
    } catch (err: any) {
      toast.error('Book search failed: ' + err.message);
    } finally {
      setSearchLoading(false);
    }
  };

  // Simulating barcode scans by entering ISBN and pressing Enter
  const handleBarcodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;

    setSearchLoading(true);
    try {
      const data = await api.get(`/api/books?search=${encodeURIComponent(barcodeInput)}&limit=1`);
      if (data.books.length > 0) {
        const foundBook = data.books[0];
        if (foundBook.available_copies <= 0) {
          toast.error(`Book "${foundBook.title}" exists but is out of stock.`);
        } else {
          setSelectedBook(foundBook);
          setBarcodeInput('');
          toast.success(`Book "${foundBook.title}" selected via Barcode Scan.`);
        }
      } else {
        toast.error(`No book found matching ISBN/Barcode "${barcodeInput}".`);
      }
    } catch (err: any) {
      toast.error('Barcode lookup failed: ' + err.message);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleIssueBook = async () => {
    if (!selectedStudent || !selectedBook) {
      toast.error('Please select both a student and a book.');
      return;
    }

    setSubmitLoading(true);
    try {
      const payload: any = {
        book_id: selectedBook.id,
        student_id: selectedStudent.id,
      };
      if (dueDate) {
        payload.due_date = new Date(dueDate).toISOString();
      }

      const receiptData = await api.post('/api/borrow', payload);
      setReceipt(receiptData);
      toast.success('Book issued successfully!');
      
      // Clear selections
      setSelectedBook(null);
      setBookSearch('');
      setBooks([]);
    } catch (err: any) {
      toast.error(err.detail || 'Failed to issue book.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const printReceipt = () => {
    window.print();
  };

  return (
    <div className="p-6 space-y-6">
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Col: Selections Forms (Span 2) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Step 1: Select Student */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-slate-850 dark:text-white flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-100 dark:bg-primary-950/50 text-xs text-primary-500 font-bold">1</span>
              <span>Select Student Member</span>
            </h3>

            {selectedStudent ? (
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-150 dark:border-slate-800 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary-100 dark:bg-primary-950/20 text-primary-500 rounded-lg">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-850 dark:text-white">{selectedStudent.user.full_name}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">{selectedStudent.roll_number} • {selectedStudent.department}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedStudent(null)}
                  className="text-xs font-semibold text-red-500 hover:underline"
                >
                  Change
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={studentSearch}
                    onChange={e => setStudentSearch(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleStudentSearch()}
                    placeholder="Search Student name, email or roll number..."
                    className="flex-1 px-3 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs rounded-xl text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2"
                  />
                  <button 
                    onClick={handleStudentSearch}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-xs font-semibold text-slate-700 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
                  >
                    Search
                  </button>
                </div>

                {/* Suggestions list */}
                {students.length > 0 && (
                  <div className="border border-slate-150 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-850 rounded-xl overflow-hidden max-h-40 overflow-y-auto">
                    {students.map(s => (
                      <div 
                        key={s.id} 
                        onClick={() => setSelectedStudent(s)}
                        className="p-3 hover:bg-slate-50 dark:hover:bg-slate-850 text-xs cursor-pointer flex justify-between items-center"
                      >
                        <span className="font-semibold text-slate-800 dark:text-white">{s.user.full_name}</span>
                        <span className="text-slate-450">{s.roll_number} ({s.department})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Step 2: Select Book */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-slate-850 dark:text-white flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-100 dark:bg-primary-950/50 text-xs text-primary-500 font-bold">2</span>
              <span>Select Book to Issue</span>
            </h3>

            {/* Quick Barcode Scanner field */}
            <form onSubmit={handleBarcodeSubmit} className="flex gap-2 p-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-150 dark:border-slate-800 rounded-xl items-center">
              <ScanLine className="h-4.5 w-4.5 text-primary-500 animate-pulse ml-2" />
              <input 
                type="text" 
                value={barcodeInput}
                onChange={e => setBarcodeInput(e.target.value)}
                placeholder="Simulate barcode scanner (scan / enter ISBN)..."
                className="flex-1 bg-transparent border-0 text-xs text-slate-850 dark:text-white focus:outline-none placeholder-slate-400 pl-1"
              />
              <button type="submit" className="hidden">Scan</button>
            </form>

            {selectedBook ? (
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-150 dark:border-slate-800 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-100 dark:bg-indigo-950/20 text-indigo-500 rounded-lg">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-850 dark:text-white">{selectedBook.title}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">ISBN: {selectedBook.isbn} • By {selectedBook.author}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedBook(null)}
                  className="text-xs font-semibold text-red-500 hover:underline"
                >
                  Change
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={bookSearch}
                    onChange={e => setBookSearch(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleBookSearch()}
                    placeholder="Search Book Title, Author or ISBN..."
                    className="flex-1 px-3 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs rounded-xl text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2"
                  />
                  <button 
                    onClick={handleBookSearch}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-xs font-semibold text-slate-700 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
                  >
                    Search
                  </button>
                </div>

                {/* Suggestions list */}
                {books.length > 0 && (
                  <div className="border border-slate-150 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-855 rounded-xl overflow-hidden max-h-40 overflow-y-auto">
                    {books.map(b => {
                      const inStock = b.available_copies > 0;
                      return (
                        <div 
                          key={b.id} 
                          onClick={() => {
                            if (inStock) {
                              setSelectedBook(b);
                            } else {
                              toast.error('Book is out of stock.');
                            }
                          }}
                          className={`p-3 hover:bg-slate-50 dark:hover:bg-slate-850 text-xs cursor-pointer flex justify-between items-center ${
                            !inStock ? 'opacity-50 cursor-not-allowed bg-slate-50/50' : ''
                          }`}
                        >
                          <span className="font-semibold text-slate-800 dark:text-white">{b.title}</span>
                          <span className="text-slate-450">
                            {inStock ? `${b.available_copies} copies left` : 'Out of stock'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Step 3: Date Select & Finalize */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-slate-850 dark:text-white flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-100 dark:bg-primary-950/50 text-xs text-primary-500 font-bold">3</span>
              <span>Due Date & Issue</span>
            </h3>

            <div className="max-w-xs">
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 font-sans">Set Due Date</label>
              <div className="relative">
                <input 
                  type="date" 
                  value={dueDate}
                  onChange={e => setDueDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2"
                />
                <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-slate-455" />
              </div>
            </div>

            <button
              onClick={handleIssueBook}
              disabled={!selectedStudent || !selectedBook || submitLoading}
              className="w-full flex items-center justify-center gap-2 py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-bold text-sm transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>Issue Book / Borrow Confirmation</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

        </div>

        {/* Right Col: Receipt Display */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[400px]">
            <div>
              <h4 className="font-bold text-sm text-slate-800 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-850 flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary-500" />
                <span>Transaction Receipt</span>
              </h4>

              {receipt ? (
                /* Print block layout */
                <div id="print-area" className="py-6 space-y-4 text-slate-700 dark:text-slate-300 font-mono text-xs">
                  <div className="text-center pb-3 border-b border-dashed border-slate-200 dark:border-slate-800">
                    <p className="font-bold uppercase text-sm">{receipt.library_name}</p>
                    <p className="text-[10px] text-slate-450 mt-0.5">{receipt.library_address}</p>
                    <p className="text-[10px] text-slate-450 mt-0.5">Phone: {receipt.library_contact}</p>
                  </div>

                  <div className="space-y-1.5 py-2 border-b border-dashed border-slate-200 dark:border-slate-800">
                    <div className="flex justify-between">
                      <span>Receipt ID:</span>
                      <span className="font-bold text-slate-850 dark:text-white">{receipt.receipt_id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Transaction:</span>
                      <span className="font-semibold text-indigo-500">{receipt.transaction_type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Date:</span>
                      <span>{new Date(receipt.date).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 py-2 border-b border-dashed border-slate-200 dark:border-slate-800">
                    <div className="flex justify-between">
                      <span>Student Name:</span>
                      <span className="font-bold text-slate-800 dark:text-white">{receipt.student_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Roll Number:</span>
                      <span>{receipt.roll_number}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 py-2">
                    <div className="flex flex-col gap-0.5">
                      <span>Issued Book:</span>
                      <span className="font-bold text-slate-850 dark:text-white">{receipt.book_title}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>ISBN:</span>
                      <span>{receipt.isbn}</span>
                    </div>
                    <div className="flex justify-between text-indigo-500 font-bold border-t border-slate-100 dark:border-slate-850 mt-2 pt-2">
                      <span>RETURN DUE:</span>
                      <span>{new Date(receipt.due_date).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center text-slate-450 text-xs">
                  <Printer className="h-8 w-8 text-slate-350 mb-3" />
                  <p>Issue a book to generate the transaction receipt details.</p>
                </div>
              )}
            </div>

            {receipt && (
              <button 
                onClick={printReceipt}
                className="w-full flex items-center justify-center gap-2 py-2 bg-slate-100 dark:bg-slate-850 hover:bg-slate-200 text-slate-700 dark:text-white rounded-xl text-xs font-semibold transition-all border border-slate-200 dark:border-slate-800 mt-4"
              >
                <Printer className="h-4 w-4" />
                <span>Print Copy / Save PDF</span>
              </button>
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
