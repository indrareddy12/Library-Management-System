import React, { useState } from 'react';
import { 
  FileText, Calendar, Download, Printer, 
  BookOpen, ArrowUpDown, DollarSign, Filter
} from 'lucide-react';
import { api } from '../api/client';
import toast from 'react-hot-toast';

export const Reports: React.FC = () => {
  // Report types: 'borrows' | 'returns' | 'fines' | 'inventory'
  const [reportType, setReportType] = useState<'borrows' | 'returns' | 'fines' | 'inventory'>('borrows');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Results
  const [records, setRecords] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const generateReport = async () => {
    setLoading(true);
    try {
      let path = `/api/reports/${reportType}`;
      const queryParams: string[] = [];

      if (startDate && (reportType === 'borrows' || reportType === 'returns')) {
        queryParams.push(`start_date=${startDate}`);
      }
      if (endDate && (reportType === 'borrows' || reportType === 'returns')) {
        queryParams.push(`end_date=${endDate}`);
      }

      if (queryParams.length > 0) {
        path += `?${queryParams.join('&')}`;
      }

      const data = await api.get(path);
      setRecords(data.records || []);
      if (data.summary || data.total_fines_generated !== undefined) {
        setSummary(data);
      } else {
        setSummary(null);
      }
      toast.success('Report compiled successfully.');
    } catch (err: any) {
      toast.error('Failed to compile report: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const convertToCSV = (objArray: any[]) => {
    if (objArray.length === 0) return '';
    const array = typeof objArray !== 'object' ? JSON.parse(objArray) : objArray;
    let str = '';
    
    // Header keys
    const headers = Object.keys(array[0]);
    str += headers.join(',') + '\r\n';

    for (let i = 0; i < array.length; i++) {
      let line = '';
      for (let index in headers) {
        let key = headers[index];
        let val = array[i][key];
        // Clean values for CSV
        if (typeof val === 'string') {
          val = `"${val.replace(/"/g, '""')}"`;
        } else if (val instanceof Date || (typeof val === 'string' && val.includes('T'))) {
          val = new Date(val).toLocaleDateString();
        } else if (val === null || val === undefined) {
          val = '';
        }
        line += val + ',';
      }
      str += line.slice(0, -1) + '\r\n';
    }
    return str;
  };

  const handleExportExcel = () => {
    if (records.length === 0) {
      toast.error('No records available to export.');
      return;
    }
    const csvContent = convertToCSV(records);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${reportType}_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Excel-compatible CSV downloaded successfully.');
  };

  const handlePrintPDF = () => {
    window.print();
  };

  return (
    <div className="p-6 space-y-6">
      
      {/* Report Compiler Box */}
      <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
        <h3 className="font-bold text-sm text-slate-850 dark:text-white flex items-center gap-2">
          <Filter className="h-4 w-4 text-primary-500" />
          <span>Report Configuration Compiler</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 font-sans">Report Category</label>
            <select
              value={reportType}
              onChange={(e) => {
                setReportType(e.target.value as any);
                setRecords([]);
                setSummary(null);
              }}
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none"
            >
              <option value="borrows">Book Borrows Report</option>
              <option value="returns">Book Returns Report</option>
              <option value="fines">Outstanding Fines Report</option>
              <option value="inventory">Inventory Summary Report</option>
            </select>
          </div>

          {(reportType === 'borrows' || reportType === 'returns') && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Start Date</label>
                <input 
                  type="date" 
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">End Date</label>
                <input 
                  type="date" 
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none"
                />
              </div>
            </>
          )}

          <div className="lg:col-span-1">
            <button
              onClick={generateReport}
              className="w-full py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
            >
              <FileText className="h-4 w-4" />
              <span>Compile Report</span>
            </button>
          </div>
        </div>
      </div>

      {/* Summary KPI Header (if compiles) */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {reportType === 'fines' ? (
            <>
              <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
                <p className="text-[10px] text-slate-450 uppercase font-semibold">Total Fines Charged</p>
                <h3 className="text-xl font-bold text-slate-850 dark:text-white mt-1.5">${summary.total_fines_generated.toFixed(2)}</h3>
              </div>
              <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
                <p className="text-[10px] text-slate-450 uppercase font-semibold">Total Fines Paid</p>
                <h3 className="text-xl font-bold text-green-600 dark:text-green-400 mt-1.5">${summary.total_fines_paid.toFixed(2)}</h3>
              </div>
              <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
                <p className="text-[10px] text-slate-450 uppercase font-semibold">Total Unpaid Balance</p>
                <h3 className="text-xl font-bold text-red-500 mt-1.5">${summary.total_fines_unpaid.toFixed(2)}</h3>
              </div>
            </>
          ) : reportType === 'inventory' ? (
            <>
              <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
                <p className="text-[10px] text-slate-450 uppercase font-semibold">Total Book Titles</p>
                <h3 className="text-xl font-bold text-slate-850 dark:text-white mt-1.5">{summary.summary.total_titles}</h3>
              </div>
              <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
                <p className="text-[10px] text-slate-450 uppercase font-semibold">Total Copies Owned</p>
                <h3 className="text-xl font-bold text-slate-850 dark:text-white mt-1.5">{summary.summary.total_copies}</h3>
              </div>
              <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
                <p className="text-[10px] text-slate-450 uppercase font-semibold">Active Borrowed Copies</p>
                <h3 className="text-xl font-bold text-indigo-500 mt-1.5">{summary.summary.borrowed_copies}</h3>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* Compile Table Preview */}
      <div id="print-area" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden flex flex-col">
        
        {/* Table Toolbar (Print Actions) */}
        <div className="px-6 py-4 border-b border-slate-150 dark:border-slate-850 flex items-center justify-between flex-wrap gap-3">
          <h4 className="font-bold text-sm text-slate-805 dark:text-white flex items-center gap-2">
            <BookOpen className="h-4.5 w-4.5 text-primary-500" />
            <span>Compiled Records Log ({records.length})</span>
          </h4>
          
          <div className="flex gap-2">
            <button
              onClick={handleExportExcel}
              disabled={records.length === 0}
              className="flex items-center gap-1 px-3 py-1.5 border border-slate-200 dark:border-slate-750 text-xs rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-white disabled:opacity-50"
            >
              <Download className="h-4 w-4 text-green-500" />
              <span>Export Excel</span>
            </button>
            <button
              onClick={handlePrintPDF}
              disabled={records.length === 0}
              className="flex items-center gap-1 px-3 py-1.5 border border-slate-200 dark:border-slate-750 text-xs rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-white disabled:opacity-50"
            >
              <Printer className="h-4 w-4 text-indigo-500" />
              <span>Print PDF</span>
            </button>
          </div>
        </div>

        {/* Table logs */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="h-8 w-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : records.length === 0 ? (
            <div className="text-center py-20 text-slate-450 text-xs">No compiled report logs loaded. Configure filters and compile.</div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-150 dark:border-slate-800">
                  {reportType === 'borrows' && (
                    <>
                      <th className="p-4">Book Title</th>
                      <th className="p-4">ISBN</th>
                      <th className="p-4">Student</th>
                      <th className="p-4">Roll Number</th>
                      <th className="p-4">Borrow Date</th>
                      <th className="p-4">Return Status</th>
                    </>
                  )}
                  {reportType === 'returns' && (
                    <>
                      <th className="p-4">Book Title</th>
                      <th className="p-4">Student Name</th>
                      <th className="p-4">Borrow Date</th>
                      <th className="p-4">Returned Date</th>
                      <th className="p-4">Overdue Days</th>
                      <th className="p-4">Fine Charged</th>
                    </>
                  )}
                  {reportType === 'fines' && (
                    <>
                      <th className="p-4">Student Name</th>
                      <th className="p-4">Roll Number</th>
                      <th className="p-4">Book Title</th>
                      <th className="p-4">Fine Amount</th>
                      <th className="p-4">Status</th>
                    </>
                  )}
                  {reportType === 'inventory' && (
                    <>
                      <th className="p-4">Book Title</th>
                      <th className="p-4">ISBN</th>
                      <th className="p-4">Author</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">Total Copies</th>
                      <th className="p-4">Available Copies</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850 text-slate-650 dark:text-slate-350">
                {records.map((rec, i) => (
                  <tr key={i} className="hover:bg-slate-50/20">
                    {reportType === 'borrows' && (
                      <>
                        <td className="p-4 font-semibold text-slate-850 dark:text-white">{rec.book_title}</td>
                        <td className="p-4">{rec.isbn}</td>
                        <td className="p-4 font-semibold">{rec.student_name}</td>
                        <td className="p-4">{rec.roll_number}</td>
                        <td className="p-4">{new Date(rec.borrow_date).toLocaleDateString()}</td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            rec.status === 'returned' ? 'bg-green-55/10 text-green-500' : 'bg-red-55/10 text-red-500'
                          }`}>
                            {rec.status}
                          </span>
                        </td>
                      </>
                    )}
                    {reportType === 'returns' && (
                      <>
                        <td className="p-4 font-semibold text-slate-850 dark:text-white">{rec.book_title}</td>
                        <td className="p-4 font-semibold">{rec.student_name}</td>
                        <td className="p-4">{new Date(rec.borrow_date).toLocaleDateString()}</td>
                        <td className="p-4 font-semibold text-green-600">{new Date(rec.return_date).toLocaleDateString()}</td>
                        <td className="p-4">{rec.overdue_days} days</td>
                        <td className="p-4">
                          {rec.fine_amount > 0 ? (
                            <span className="font-semibold text-red-500">${rec.fine_amount.toFixed(2)}</span>
                          ) : (
                            <span className="text-slate-400">$0.00</span>
                          )}
                        </td>
                      </>
                    )}
                    {reportType === 'fines' && (
                      <>
                        <td className="p-4 font-semibold text-slate-850 dark:text-white">{rec.student_name}</td>
                        <td className="p-4">{rec.roll_number}</td>
                        <td className="p-4">{rec.book_title}</td>
                        <td className="p-4 font-semibold text-red-500">${rec.fine_amount.toFixed(2)}</td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            rec.status === 'paid' ? 'bg-green-55/10 text-green-500' : 'bg-red-55/10 text-red-55'
                          }`}>
                            {rec.status}
                          </span>
                        </td>
                      </>
                    )}
                    {reportType === 'inventory' && (
                      <>
                        <td className="p-4 font-semibold text-slate-850 dark:text-white">{rec.title}</td>
                        <td className="p-4 font-medium">{rec.isbn}</td>
                        <td className="p-4">{rec.author}</td>
                        <td className="p-4">
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px]">{rec.category}</span>
                        </td>
                        <td className="p-4">{rec.total_copies}</td>
                        <td className="p-4 font-semibold text-green-600">{rec.available_copies}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

    </div>
  );
};
