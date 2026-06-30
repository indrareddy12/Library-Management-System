import React, { useState, useEffect } from 'react';
import { Save, Library, MapPin, Phone, Shield, Scale, HelpCircle } from 'lucide-react';
import { api } from '../api/client';
import toast from 'react-hot-toast';

export const Settings: React.FC = () => {
  // Settings States
  const [libraryName, setLibraryName] = useState('');
  const [address, setAddress] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [finePerDay, setFinePerDay] = useState(1.0);
  const [maxBorrowLimit, setMaxBorrowLimit] = useState(5);
  const [loanDurationDays, setLoanDurationDays] = useState(14);

  // UI States
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const data = await api.get('/api/settings');
      setLibraryName(data.library_name);
      setAddress(data.address);
      setContactNumber(data.contact_number);
      setFinePerDay(data.fine_per_day);
      setMaxBorrowLimit(data.max_borrow_limit);
      setLoanDurationDays(data.loan_duration_days);
    } catch (err: any) {
      toast.error('Failed to load library settings: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!libraryName || !address) {
      toast.error('Library Name and Address are required.');
      return;
    }

    setSubmitLoading(true);
    try {
      await api.put('/api/settings', {
        library_name: libraryName,
        address,
        contact_number: contactNumber,
        fine_per_day: finePerDay,
        max_borrow_limit: maxBorrowLimit,
        loan_duration_days: loanDurationDays
      });
      toast.success('Library settings updated successfully!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update settings.');
    } finally {
      setSubmitLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <div className="h-10 w-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 dark:text-slate-400 font-medium">Retrieving configuration rules...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      
      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        
        {/* Header Title */}
        <div className="px-6 py-4 border-b border-slate-150 dark:border-slate-850">
          <h3 className="font-bold text-base text-slate-850 dark:text-white flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary-500" />
            <span>Library Settings Config</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Configure name details, contact, and loan checkout policies.</p>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-6">
          
          {/* Section 1: Brand Info */}
          <div className="space-y-4">
            <h4 className="font-bold text-xs text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Library className="h-4 w-4" />
              <span>Library Identity</span>
            </h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Library Name *</label>
                <input 
                  type="text" 
                  value={libraryName}
                  onChange={e => setLibraryName(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Contact Helpline Number</label>
                <input 
                  type="text" 
                  value={contactNumber}
                  onChange={e => setContactNumber(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Mailing Address *</label>
                <textarea 
                  rows={2}
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-800 dark:text-white focus:outline-none"
                  required
                />
              </div>
            </div>
          </div>

          {/* Section 2: Policy rules */}
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-850">
            <h4 className="font-bold text-xs text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Scale className="h-4 w-4" />
              <span>Circulation & Fines Policy</span>
            </h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Fine Rate per day ($)</label>
                <input 
                  type="number" 
                  step="0.01"
                  min="0"
                  value={finePerDay}
                  onChange={e => setFinePerDay(parseFloat(e.target.value) || 0)}
                  className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-850 dark:text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Max Borrow Book Limit</label>
                <input 
                  type="number" 
                  min="1"
                  value={maxBorrowLimit}
                  onChange={e => setMaxBorrowLimit(parseInt(e.target.value) || 1)}
                  className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-850 dark:text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Standard Loan Duration (days)</label>
                <input 
                  type="number" 
                  min="1"
                  value={loanDurationDays}
                  onChange={e => setLoanDurationDays(parseInt(e.target.value) || 1)}
                  className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs rounded-xl text-slate-850 dark:text-white focus:outline-none"
                />
              </div>
            </div>
          </div>

        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/50 flex justify-end">
          <button
            type="submit"
            disabled={submitLoading}
            className="flex items-center gap-1.5 px-5 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <Save className="h-4.5 w-4.5" />
            <span>{submitLoading ? 'Saving...' : 'Save Settings Rule'}
            </span>
          </button>
        </div>

      </form>

    </div>
  );
};
