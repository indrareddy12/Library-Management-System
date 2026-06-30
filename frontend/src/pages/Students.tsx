import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { 
  Plus, Search, Edit2, Trash2, X, Save, 
  User, History, BookOpen, AlertCircle
} from 'lucide-react';
import { api } from '../api/client';
import toast from 'react-hot-toast';

interface Student {
  id: number;
  user_id: number;
  roll_number: string;
  department: string;
  year: string;
  address: string;
  user: {
    id: number;
    email: string;
    full_name: string;
    phone: string | null;
    photo_url: string | null;
  };
}

interface BorrowHistoryItem {
  id: number;
  book_id: number;
  book_title: string;
  isbn: string;
  borrow_date: string;
  due_date: string;
  return_date: string | null;
  status: string;
  fine_amount: number;
  fine_status: string;
}

export const Students: React.FC = () => {
  const location = useLocation();

  // List States
  const [students, setStudents] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [loading, setLoading] = useState(true);

  // Modal / Detail States
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [borrowHistory, setBorrowHistory] = useState<BorrowHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [studentDept, setStudentDept] = useState('');
  const [year, setYear] = useState('');
  const [address, setAddress] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      let url = `/api/students?page=${page}&limit=10`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      if (department) url += `&department=${encodeURIComponent(department)}`;
      if (yearFilter) url += `&year=${encodeURIComponent(yearFilter)}`;

      const data = await api.get(url);
      setStudents(data.students);
      setTotal(data.total);
    } catch (err: any) {
      toast.error('Failed to load student profiles: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [page, search, department, yearFilter]);

  // Check URL parameters for Dashboard Quick Action
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('add') === 'true') {
      resetForm();
      setShowAddModal(true);
    }
  }, [location]);

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setFullName('');
    setPhone('');
    setPhotoUrl('');
    setRollNumber('');
    setStudentDept('');
    setYear('');
    setAddress('');
  };

  const handleOpenEdit = (student: Student) => {
    setSelectedStudent(student);
    setFullName(student.user.full_name);
    setPhone(student.user.phone || '');
    setPhotoUrl(student.user.photo_url || '');
    setRollNumber(student.roll_number);
    setStudentDept(student.department);
    setYear(student.year);
    setAddress(student.address || '');
    setShowEditModal(true);
  };

  const handleOpenHistory = async (student: Student) => {
    setSelectedStudent(student);
    setHistoryLoading(true);
    setShowHistoryModal(true);
    try {
      const data = await api.get(`/api/students/${student.id}`);
      setBorrowHistory(data.borrow_history);
    } catch (err: any) {
      toast.error('Failed to load borrow history: ' + err.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !fullName || !rollNumber || !studentDept || !year) {
      toast.error('All asterisked (*) fields are required.');
      return;
    }

    setFormLoading(true);
    try {
      await api.post('/api/students', {
        email, password, full_name: fullName,
        phone: phone || null, photo_url: photoUrl || null,
        roll_number: rollNumber, department: studentDept,
        year, address: address || null
      });
      toast.success(`Student "${fullName}" registered successfully!`);
      resetForm();
      setShowAddModal(false);
      fetchStudents();
    } catch (err: any) {
      toast.error(err.detail || 'Registration failed.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    if (!fullName || !studentDept || !year) {
      toast.error('Name, Department, and Academic Year are required.');
      return;
    }

    setFormLoading(true);
    try {
      await api.put(`/api/students/${selectedStudent.id}`, {
        full_name: fullName,
        phone: phone || null,
        photo_url: photoUrl || null,
        department: studentDept,
        year,
        address: address || null
      });
      toast.success('Student profile updated successfully!');
      setShowEditModal(false);
      fetchStudents();
    } catch (err: any) {
      toast.error(err.detail || 'Failed to update student profile.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    const confirm = window.confirm(`Warning: Deleting student "${name}" will remove all their auth details, and borrow logs. Are you sure you want to proceed?`);
    if (!confirm) return;

    try {
      await api.delete(`/api/students/${id}`);
      toast.success('Student profile deleted.');
      fetchStudents();
    } catch (err: any) {
      toast.error(err.detail || 'Failed to delete student.');
    }
  };

  return (
    <div className="p-6 space-y-6">
      
      {/* Search and Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        
        <div className="flex flex-wrap gap-3 flex-1 max-w-3xl">
          <div className="relative flex-1 min-w-[200px]">
            <input 
              type="text" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, roll number..."
              className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            />
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          </div>

          <input
            type="text"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="Department (e.g. CS)"
            className="px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl text-xs focus:outline-none focus:ring-2"
          />
        </div>

        <button
          onClick={() => {
            resetForm();
            setShowAddModal(true);
          }}
          className="flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Register New Student</span>
        </button>

      </div>

      {/* Students Data Grid / Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : students.length === 0 ? (
          <div className="text-center py-20">
            <User className="h-10 w-10 text-slate-350 mx-auto mb-3" />
            <p className="font-semibold text-slate-700 dark:text-slate-300">No student profiles registered.</p>
            <p className="text-xs text-slate-500 mt-1 font-sans">Check filters or registers a new student member.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-150 dark:border-slate-800">
                  <th className="p-4">Name / Roll No</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Department</th>
                  <th className="p-4">Academic Year</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                {students.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50/30 dark:hover:bg-slate-850/30 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <img 
                          src={student.user.photo_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=100'} 
                          alt={student.user.full_name}
                          className="w-8 h-8 rounded-full object-cover shadow-sm"
                        />
                        <div className="font-semibold text-slate-800 dark:text-white">
                          <p>{student.user.full_name}</p>
                          <p className="text-[10px] text-slate-450 dark:text-slate-550 font-normal">{student.roll_number}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-slate-600 dark:text-slate-400 font-medium">{student.user.email}</td>
                    <td className="p-4 text-slate-655 dark:text-slate-400 font-medium">{student.department}</td>
                    <td className="p-4 text-slate-600 dark:text-slate-400">{student.year}</td>
                    <td className="p-4 text-slate-600 dark:text-slate-400">{student.user.phone || 'N/A'}</td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleOpenHistory(student)}
                          className="p-1.5 text-slate-500 hover:text-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          title="Borrow Log History"
                        >
                          <History className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(student)}
                          className="p-1.5 text-slate-500 hover:text-primary-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          title="Edit Profile"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(student.id, student.user.full_name)}
                          className="p-1.5 text-slate-500 hover:text-red-650 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          title="Delete Member"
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
            <span className="text-slate-500 text-xs">Showing {(page - 1) * 10 + 1} to {Math.min(page * 10, total)} of {total} students</span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1 bg-slate-50 border border-slate-200 text-slate-750 rounded-lg text-xs font-semibold hover:bg-slate-100 transition-colors disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={page * 10 >= total}
                className="px-3 py-1 bg-slate-50 border border-slate-200 text-slate-750 rounded-lg text-xs font-semibold hover:bg-slate-100 transition-colors disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL: REGISTER STUDENT */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 relative">
            <button onClick={() => setShowAddModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-655"><X className="h-5 w-5" /></button>
            <h3 className="text-lg font-bold text-slate-850 dark:text-white mb-6">Register Student Account</h3>
            
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Email Address *</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="student@university.edu" className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Portal Password *</label>
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimum 6 characters" className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Student Full Name *</label>
                  <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="e.g. Alice Smith" className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Roll Number (Student ID) *</label>
                  <input type="text" value={rollNumber} onChange={e => setRollNumber(e.target.value)} placeholder="e.g. CS-2026-001" className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Department *</label>
                  <input type="text" value={studentDept} onChange={e => setStudentDept(e.target.value)} placeholder="e.g. Computer Science" className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Academic Year *</label>
                  <input type="text" value={year} onChange={e => setYear(e.target.value)} placeholder="e.g. Sophomore Year" className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Phone Number</label>
                  <input type="text" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+1 (555) 900-0000" className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Profile Photo URL</label>
                  <input type="text" value={photoUrl} onChange={e => setPhotoUrl(e.target.value)} placeholder="https://..." className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Residential Address</label>
                  <textarea rows={2} value={address} onChange={e => setAddress(e.target.value)} placeholder="Campus Dorm or Off-campus address..." className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border border-slate-200 dark:border-slate-750 text-xs rounded-xl hover:bg-slate-100 text-slate-655">Cancel</button>
                <button type="submit" disabled={formLoading} className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold disabled:opacity-50">
                  {formLoading ? 'Registering...' : 'Register Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT STUDENT */}
      {showEditModal && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 relative">
            <button onClick={() => setShowEditModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-655"><X className="h-5 w-5" /></button>
            <h3 className="text-lg font-bold text-slate-850 dark:text-white mb-6">Modify Student Profile</h3>
            
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Email (Read Only)</label>
                  <input type="email" value={selectedStudent.user.email} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs rounded-xl text-slate-500 cursor-not-allowed" disabled />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Roll Number (Read Only)</label>
                  <input type="text" value={selectedStudent.roll_number} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs rounded-xl text-slate-500 cursor-not-allowed" disabled />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Student Full Name *</label>
                  <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Department *</label>
                  <input type="text" value={studentDept} onChange={e => setStudentDept(e.target.value)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Academic Year *</label>
                  <input type="text" value={year} onChange={e => setYear(e.target.value)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Phone Number</label>
                  <input type="text" value={phone} onChange={e => setPhone(e.target.value)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Profile Photo URL</label>
                  <input type="text" value={photoUrl} onChange={e => setPhotoUrl(e.target.value)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Residential Address</label>
                  <textarea rows={2} value={address} onChange={e => setAddress(e.target.value)} className="w-full px-3 py-2 border border-slate-250 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2" />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4">
                <button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2 border border-slate-200 dark:border-slate-750 text-xs rounded-xl hover:bg-slate-105 hover:bg-slate-100 text-slate-655">Cancel</button>
                <button type="submit" disabled={formLoading} className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold disabled:opacity-50">
                  {formLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: BORROW LOG HISTORY */}
      {showHistoryModal && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full max-h-[80vh] flex flex-col shadow-2xl p-6 relative">
            <button onClick={() => setShowHistoryModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-655"><X className="h-5 w-5" /></button>
            
            <h3 className="text-lg font-bold text-slate-850 dark:text-white mb-2">Borrow History Logs</h3>
            <p className="text-xs text-slate-500 mb-6 font-semibold">Student: {selectedStudent.user.full_name} ({selectedStudent.roll_number})</p>

            <div className="flex-1 overflow-y-auto border border-slate-150 dark:border-slate-800 rounded-xl">
              {historyLoading ? (
                <div className="flex justify-center py-12">
                  <div className="h-6 w-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : borrowHistory.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs font-medium">This student has not borrowed any books.</div>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 font-semibold border-b border-slate-150 dark:border-slate-800">
                    <tr>
                      <th className="p-3">Book Title</th>
                      <th className="p-3">Borrow Date</th>
                      <th className="p-3">Due Date</th>
                      <th className="p-3">Return Date</th>
                      <th className="p-3">Fine</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-850 text-slate-650 dark:text-slate-350">
                    {borrowHistory.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50">
                        <td className="p-3 font-semibold text-slate-800 dark:text-white">{item.book_title}</td>
                        <td className="p-3">{new Date(item.borrow_date).toLocaleDateString()}</td>
                        <td className="p-3">{new Date(item.due_date).toLocaleDateString()}</td>
                        <td className="p-3 text-green-600 font-medium">
                          {item.return_date ? new Date(item.return_date).toLocaleDateString() : '-'}
                        </td>
                        <td className="p-3">
                          {item.fine_amount > 0 ? (
                            <span className={item.fine_status === 'paid' ? 'text-green-600' : 'text-red-500'}>
                              ${item.fine_amount.toFixed(2)} ({item.fine_status})
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                            item.status === 'returned' 
                              ? 'bg-green-50 dark:bg-green-950/20 text-green-500' 
                              : item.status === 'overdue' 
                                ? 'bg-red-50 dark:bg-red-950/20 text-red-500' 
                                : 'bg-indigo-50 dark:bg-indigo-950/20 text-indigo-500'
                          }`}>
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            
            <div className="flex justify-end pt-4 mt-2">
              <button onClick={() => setShowHistoryModal(false)} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-xs font-semibold rounded-xl hover:bg-slate-200 transition-colors">Close Log</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
