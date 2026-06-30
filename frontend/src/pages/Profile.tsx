import React, { useState, useEffect } from 'react';
import { 
  User as UserIcon, Mail, Phone, Calendar, 
  BookOpen, BookmarkCheck, DollarSign, Edit, Key, Save
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

interface ProfileData {
  id: number;
  email: string;
  full_name: string;
  role: string;
  phone: string | null;
  photo_url: string | null;
  created_at: string;
  student_details: {
    id: number;
    roll_number: string;
    department: string;
    year: string;
    address: string | null;
  } | null;
  borrowed_books_count: number;
  returned_books_count: number;
  current_fine: number;
}

export const Profile: React.FC = () => {
  const { user, login } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit States
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [editLoading, setEditLoading] = useState(false);

  // Password States
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  const fetchProfile = async () => {
    try {
      const data = await api.get('/api/profile');
      setProfile(data);
      setFullName(data.full_name);
      setPhone(data.phone || '');
      setPhotoUrl(data.photo_url || '');
    } catch (err: any) {
      toast.error('Failed to load profile details: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName) {
      toast.error('Name cannot be empty.');
      return;
    }

    setEditLoading(true);
    try {
      const result = await api.put('/api/profile', {
        full_name: fullName,
        phone: phone || null,
        photo_url: photoUrl || null
      });

      setProfile(prev => prev ? {
        ...prev,
        full_name: result.full_name,
        phone: result.phone,
        photo_url: result.photo_url
      } : null);

      // Synchronize in auth session
      if (user) {
        login({
          ...user,
          name: result.full_name
        }, true);
      }

      toast.success('Profile updated successfully.');
      setIsEditing(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile.');
    } finally {
      setEditLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPassword || !newPassword) {
      toast.error('Both password fields are required.');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }

    setPasswordLoading(true);
    try {
      await api.put('/api/profile/password', {
        old_password: oldPassword,
        new_password: newPassword
      });
      toast.success('Password changed successfully.');
      setIsChangingPassword(false);
      setOldPassword('');
      setNewPassword('');
    } catch (err: any) {
      toast.error(err.detail || 'Password change failed.');
    } finally {
      setPasswordLoading(false);
    }
  };

  if (loading || !profile) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <div className="h-10 w-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 dark:text-slate-400 font-medium">Retrieving profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      
      {/* Top Banner Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm relative">
        <div className="h-24 bg-gradient-to-r from-primary-500 to-indigo-600" />
        
        <div className="px-6 pb-6 flex flex-col sm:flex-row gap-5 items-start sm:items-end -mt-10 relative">
          <img 
            src={profile.photo_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200'} 
            alt={profile.full_name} 
            className="w-24 h-24 rounded-full border-4 border-white dark:border-slate-900 object-cover shadow bg-slate-100"
          />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-xl font-bold text-slate-850 dark:text-white">{profile.full_name}</h3>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                profile.role === 'admin' ? 'bg-primary-100 text-primary-700' : 'bg-orange-100 text-orange-700'
              }`}>
                {profile.role === 'admin' ? 'Librarian' : 'Student'}
              </span>
            </div>
            {profile.student_details && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-semibold">
                {profile.student_details.department} • Roll No: {profile.student_details.roll_number}
              </p>
            )}
          </div>
          <div className="flex gap-2.5">
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-slate-750 text-xs rounded-xl font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-white transition-colors"
            >
              <Edit className="h-4 w-4" />
              <span>Edit Info</span>
            </button>
            <button
              onClick={() => setIsChangingPassword(!isChangingPassword)}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-slate-750 text-xs rounded-xl font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-white transition-colors"
            >
              <Key className="h-4 w-4" />
              <span>Security</span>
            </button>
          </div>
        </div>
      </div>

      {/* Grid Content */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left Side: Stats (Borrowed, Returned, Fine) */}
        <div className="md:col-span-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-5">
          <h4 className="font-bold text-sm text-slate-800 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-850">Membership Overview</h4>
          
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary-50 dark:bg-primary-950/20 text-primary-500 rounded-xl">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] text-slate-450 uppercase font-semibold">Active Borrows</p>
              <p className="text-lg font-bold text-slate-800 dark:text-white">{profile.borrowed_books_count}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-green-50 dark:bg-green-950/20 text-green-500 rounded-xl">
              <BookmarkCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] text-slate-450 uppercase font-semibold">Total Returned</p>
              <p className="text-lg font-bold text-slate-800 dark:text-white">{profile.returned_books_count}</p>
            </div>
          </div>

          {profile.role === 'student' && (
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-red-55/10 text-red-500 rounded-xl">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-450 uppercase font-semibold">Outstanding Fine</p>
                <p className="text-lg font-bold text-red-500">${profile.current_fine.toFixed(2)}</p>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Account details and forms */}
        <div className="md:col-span-2 space-y-6">
          
          {/* Form: Edit Profile */}
          {isEditing && (
            <form onSubmit={handleUpdateProfile} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
              <h4 className="font-bold text-sm text-slate-800 dark:text-white">Modify Profile Information</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Full Name</label>
                  <input 
                    type="text" 
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Phone Number</label>
                  <input 
                    type="text" 
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Avatar URL (Photo URL)</label>
                  <input 
                    type="text" 
                    value={photoUrl}
                    onChange={(e) => setPhotoUrl(e.target.value)}
                    placeholder="https://example.com/avatar.jpg"
                    className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-xs text-slate-850 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2.5 mt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-750 text-xs rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-650"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  <span>Save Updates</span>
                </button>
              </div>
            </form>
          )}

          {/* Form: Change Password */}
          {isChangingPassword && (
            <form onSubmit={handleChangePassword} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
              <h4 className="font-bold text-sm text-slate-800 dark:text-white">Change Portal Password</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Current Password</label>
                  <input 
                    type="password" 
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">New Password</label>
                  <input 
                    type="password" 
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2.5 mt-2">
                <button
                  type="button"
                  onClick={() => setIsChangingPassword(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-750 text-xs rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-650"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={passwordLoading}
                  className="flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  <span>Update Password</span>
                </button>
              </div>
            </form>
          )}

          {/* Core Info Details card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <h4 className="font-bold text-sm text-slate-800 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-850">Personal Details</h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-slate-400" />
                <div>
                  <p className="text-[10px] text-slate-450 font-semibold uppercase">Email Address</p>
                  <p className="text-slate-800 dark:text-slate-300 font-medium">{profile.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-slate-400" />
                <div>
                  <p className="text-[10px] text-slate-450 font-semibold uppercase">Phone Number</p>
                  <p className="text-slate-800 dark:text-slate-300 font-medium">{profile.phone || 'Not provided'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-slate-400" />
                <div>
                  <p className="text-[10px] text-slate-450 font-semibold uppercase">Member Since</p>
                  <p className="text-slate-800 dark:text-slate-300 font-medium">
                    {new Date(profile.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <UserIcon className="h-4 w-4 text-slate-400" />
                <div>
                  <p className="text-[10px] text-slate-450 font-semibold uppercase">User Role</p>
                  <p className="text-slate-800 dark:text-slate-300 font-medium capitalize">{profile.role}</p>
                </div>
              </div>

              {profile.student_details && (
                <>
                  <div className="sm:col-span-2 pt-2 pb-1 border-t border-slate-100 dark:border-slate-850">
                    <p className="text-[10px] text-slate-450 font-semibold uppercase">Residential Address</p>
                    <p className="text-slate-800 dark:text-slate-300 font-medium mt-1">
                      {profile.student_details.address || 'Not provided'}
                    </p>
                  </div>
                </>
              )}
            </div>

          </div>

        </div>

      </div>

    </div>
  );
};
