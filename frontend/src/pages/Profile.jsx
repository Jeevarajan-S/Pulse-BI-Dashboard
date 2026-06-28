import React, { useState } from 'react';
import toast from 'react-hot-toast';
import AppLayout from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import { changePasswordRequest } from '../services/endpoints';

const Profile = () => {
  const { user } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      return toast.error('New passwords do not match');
    }
    setSaving(true);
    try {
      await changePasswordRequest({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      toast.success('Password updated successfully');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout title="Account Settings" subtitle="Manage your profile and security">
      <div className="max-w-md space-y-5">
        <div className="card">
          <h3 className="font-display font-bold text-ink-900 mb-4">Profile</h3>
          <div className="space-y-3 text-sm">
            <div><p className="text-ink-400">Name</p><p className="font-medium text-ink-900">{user?.name}</p></div>
            <div><p className="text-ink-400">Email</p><p className="font-medium text-ink-900">{user?.email}</p></div>
            <div><p className="text-ink-400">Role</p><p className="font-medium text-ink-900 capitalize">{user?.role}</p></div>
          </div>
        </div>

        <div className="card">
          <h3 className="font-display font-bold text-ink-900 mb-4">Change Password</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Current Password</label>
              <input required type="password" className="input" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
            </div>
            <div>
              <label className="label">New Password</label>
              <input required type="password" minLength={6} className="input" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
            </div>
            <div>
              <label className="label">Confirm New Password</label>
              <input required type="password" minLength={6} className="input" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
            </div>
            <button type="submit" className="btn-accent w-full" disabled={saving}>{saving ? 'Updating…' : 'Update Password'}</button>
          </form>
        </div>
      </div>
    </AppLayout>
  );
};

export default Profile;
