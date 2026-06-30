import React, { useState, useEffect } from 'react';
import { 
  Search, Check, Calendar, User, BookOpen, 
  DollarSign, FileText, Printer, ScanLine, Clock
} from 'lucide-react';
import { api } from '../api/client';
import toast from 'react-hot-toast';

interface BorrowRecord {
  id: number;
  book_id: number;
  student_id: number;
  borrow_date: string;
  due_date: string;
  status: string;
  book: { title: string; isbn: string };
  student: { roll_number: string; user: { full_name: string } };
}

interface ReturnReceipt {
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
  return_date: string;
  overdue_days: number;
  fine_amount: number;
}

export const ReturnBook: React.FC = () => {
  // Input selectors
  const [searchQuery, setSearchQuery] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');

  // Results
  const [activeRecords, setActiveRecords] = useState<BorrowRecord[]>([]);
  const [filteredRecords, setFilteredRecords] = useState<BorrowRecord[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<BorrowRecord | null>(null);

  // UI States
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [receipt, setReceipt] = useState<ReturnReceipt | null>(null);

  const fetchActiveRecords = async () => {
    setLoading(true);
    try {
      const data = await api.get('/api/borrows/active');
      setActiveRecords(data);
      setFilteredRecords(data);
    } catch (err: any) {
      toast.error('Failed to load active borrow logs: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveRecords();
  }, []);

  // Filter records based on search input
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredRecords(activeRecords);
      return;
    }
    const filter = searchQuery.toLowerCase();
    setFilteredRecords(
      activeRecords.filter(r => 
        r.book.title.toLowerCase().includes(filter) ||
        r.book.isbn.toLowerCase().includes(filter) ||
        r.student.user.full_name.toLowerCase().includes(filter) ||
        r.student.roll_number.toLowerCase().includes(filter)
      )
    );
  }, [searchQuery, activeRecords]);

  // Barcode / Scanner simulation
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;

    // Search active borrow records for matching ISBN
    const match = activeRecords.find(r => r.book.isbn === barcodeInput.trim());
    if (match) {
      setSelectedRecord(match);
      setBarcodeInput('');
      toast.success(`Book "${match.book.title}" scanned. Active borrow record selected.`);
    } else {
      toast.error(`No active borrow record found for ISBN "${barcodeInput}".`);
    }
  };

  const calculateOverdueDaysAndFine = (dueDateStr: string) => {
    const due = new Date(dueDateStr).getTime();
    const now = new Date().getTime();
    if (now <= due) return { days: 0, fine: 0 };
    
    const diffTime = Math.abs(now - due);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    // Simulated fine rate of $2.50 per day (pulls from LibrarySetting config on backend)
    const fineRate = 2.50; 
    return { days: diffDays, fine: diffDays * fineRate };
  };

  const handleReturn = async () => {
    if (!selectedRecord) return;
    setSubmitLoading(true);
    try {
      const receiptData = await api.post('/api/return', {
        borrow_record_id: selectedRecord.id
      });
      setReceipt(receiptData);
      toast.success('Book returned successfully!');
      
      // Update local active logs
      setActiveRecords(prev => prev.filter(r => r.id !== selectedRecord.id));
      setSelectedRecord(null);
    } catch (err: any) {
      toast.error(err.detail || 'Return processing failed.');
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
        
        {/* Left Column: Log list and selection (Span 2) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Step 1: Scanner Input */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-slate-850 dark:text-white flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-100 dark:bg-primary-950/50 text-xs text-primary-500 font-bold">1</span>
              <span>Quick Scan Return</span>
            </h3>

            <form onSubmit={handleBarcodeSubmit} className="flex gap-2 p-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-150 dark:border-slate-800 rounded-xl items-center">
              <ScanLine className="h-4.5 w-4.5 text-primary-500 animate-pulse ml-2" />
              <input 
                type="text" 
                value={barcodeInput}
                onChange={e => setBarcodeInput(e.target.value)}
                placeholder="Scan / Type book ISBN code to immediately return..."
                className="flex-1 bg-transparent border-0 text-xs text-slate-850 dark:text-white focus:outline-none placeholder-slate-400 pl-1"
              />
              <button type="submit" className="hidden">Scan</button>
            </form>
          </div>

          {/* Step 2: List / Select Record */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-slate-850 dark:text-white flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-100 dark:bg-primary-950/50 text-xs text-primary-500 font-bold">2</span>
              <span>Select Active Borrow Record</span>
            </h3>

            {selectedRecord ? (
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-150 dark:border-slate-800 rounded-xl">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex gap-3">
                    <div className="p-2 bg-primary-100 dark:bg-primary-950/20 text-primary-500 rounded-lg h-9 w-9 flex items-center justify-center">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-850 dark:text-white">{selectedRecord.book.title}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">ISBN: {selectedRecord.book.isbn}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setSelectedRecord(null)}
                    className="text-xs font-semibold text-red-500 hover:underline"
                  >
                    Change Selection
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-slate-100 dark:border-slate-850 pt-4 text-xs">
                  <div>
                    <span className="text-slate-450 uppercase text-[9px] font-bold block">Borrower Student</span>
                    <span className="font-bold text-slate-800 dark:text-white block mt-1">{selectedRecord.student.user.full_name}</span>
                    <span className="text-[10px] text-slate-500">{selectedRecord.student.roll_number}</span>
                  </div>
                  <div>
                    <span className="text-slate-450 uppercase text-[9px] font-bold block">Transaction Timeline</span>
                    <span className="text-slate-700 dark:text-slate-350 block mt-1">Issued: {new Date(selectedRecord.borrow_date).toLocaleDateString()}</span>
                    <span className="text-slate-700 dark:text-slate-350 font-semibold text-red-500">Due: {new Date(selectedRecord.due_date).toLocaleDateString()}</span>
                  </div>
                </div>

                {/* Live Fine aggregation */}
                {(() => {
                  const overdue = calculateOverdueDaysAndFine(selectedRecord.due_date);
                  if (overdue.days > 0) {
                    return (
                      <div className="mt-4 p-3 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-950 rounded-xl flex items-center gap-3 text-xs text-red-700 dark:text-red-400 font-semibold">
                        <Clock className="h-5 w-5 flex-shrink-0 text-red-500" />
                        <div>
                          <p>Overdue by {overdue.days} days.</p>
                          <p className="text-[10px] font-normal">A fine of ${overdue.fine.toFixed(2)} will be charged ($2.50/day rate).</p>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div className="mt-4 p-3 bg-green-50 dark:bg-green-950/20 border border-green-100 dark:border-green-950 rounded-xl flex items-center gap-3 text-xs text-green-700 dark:text-green-400 font-semibold">
                      <Check className="h-5 w-5 flex-shrink-0 text-green-500" />
                      <span>Returned on time. No overdue fine is charged.</span>
                    </div>
                  );
                })()}

                <button
                  onClick={handleReturn}
                  disabled={submitLoading}
                  className="w-full mt-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold text-xs transition-colors"
                >
                  {submitLoading ? 'Processing return...' : 'Process Return Confirmation'}
                </button>

              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative">
                  <input 
                    type="text" 
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search by student name, roll number, book title or ISBN..."
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs rounded-xl text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none"
                  />
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                </div>

                {/* active logs Table */}
                <div className="border border-slate-150 dark:border-slate-800 rounded-xl overflow-hidden max-h-80 overflow-y-auto">
                  {loading ? (
                    <div className="p-8 text-center"><div className="h-6 w-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" /></div>
                  ) : filteredRecords.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">No active borrows found matching keywords.</div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-850">
                      {filteredRecords.map(r => (
                        <div 
                          key={r.id} 
                          onClick={() => setSelectedRecord(r)}
                          className="p-3.5 hover:bg-slate-50 dark:hover:bg-slate-850 cursor-pointer flex justify-between items-center text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-800 dark:text-white truncate max-w-sm">{r.book.title}</p>
                            <p className="text-[10px] text-slate-550 mt-0.5">Student: {r.student.user.full_name} ({r.student.roll_number})</p>
                          </div>
                          <span className="text-[10px] font-semibold text-slate-500">
                            Due: {new Date(r.due_date).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Right Column: Receipt output */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[400px]">
            <div>
              <h4 className="font-bold text-sm text-slate-800 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-850 flex items-center gap-2">
                <FileText className="h-4 w-4 text-green-550" />
                <span>Return Transaction Receipt</span>
              </h4>

              {receipt ? (
                <div id="print-area" className="py-6 space-y-4 text-slate-700 dark:text-slate-300 font-mono text-xs">
                  <div className="text-center pb-3 border-b border-dashed border-slate-200 dark:border-slate-800">
                    <p className="font-bold uppercase text-sm">{receipt.library_name}</p>
                    <p className="text-[10px] text-slate-450 mt-0.5">{receipt.library_address}</p>
                  </div>

                  <div className="space-y-1.5 py-2 border-b border-dashed border-slate-200 dark:border-slate-800">
                    <div className="flex justify-between">
                      <span>Receipt ID:</span>
                      <span className="font-bold text-slate-850 dark:text-white">{receipt.receipt_id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Transaction:</span>
                      <span className="font-semibold text-green-500">{receipt.transaction_type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Return Date:</span>
                      <span>{new Date(receipt.return_date).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 py-2 border-b border-dashed border-slate-200 dark:border-slate-800">
                    <div className="flex justify-between">
                      <span>Student:</span>
                      <span className="font-bold text-slate-800 dark:text-white">{receipt.student_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Roll Number:</span>
                      <span>{receipt.roll_number}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex flex-col gap-0.5">
                      <span>Book Title:</span>
                      <span className="font-bold text-slate-850 dark:text-white">{receipt.book_title}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>ISBN:</span>
                      <span>{receipt.isbn}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-100 dark:border-slate-850 mt-2 pt-2">
                      <span>Overdue Days:</span>
                      <span>{receipt.overdue_days} days</span>
                    </div>
                    <div className="flex justify-between text-green-600 font-bold">
                      <span>FINE CHARGED:</span>
                      <span className={receipt.fine_amount > 0 ? 'text-red-500' : ''}>
                        ${receipt.fine_amount.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center text-slate-450 text-xs">
                  <Printer className="h-8 w-8 text-slate-350 mb-3" />
                  <p>Process a return to generate the return receipt logs.</p>
                </div>
              )}
            </div>

            {receipt && (
              <button 
                onClick={printReceipt}
                className="w-full flex items-center justify-center gap-2 py-2 bg-slate-100 dark:bg-slate-850 hover:bg-slate-200 text-slate-700 dark:text-white rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 mt-4"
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
