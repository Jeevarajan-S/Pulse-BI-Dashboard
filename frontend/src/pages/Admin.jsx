import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { HiOutlinePlus, HiOutlineTrash } from 'react-icons/hi';
import AppLayout from '../components/AppLayout';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import { getUsers, updateUserStatus, updateUserRole, deleteUser, registerUserRequest } from '../services/endpoints';
import { formatDate } from '../utils/format';
import { useAuth } from '../context/AuthContext';

const Admin = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'analyst' });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data } = await getUsers();
      setUsers(data.data);
    } catch (err) {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await registerUserRequest(form);
      toast.success('Team member added');
      setModalOpen(false);
      setForm({ name: '', email: '', password: '', role: 'analyst' });
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add team member');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (u) => {
    try {
      await updateUserStatus(u.id, !u.is_active);
      toast.success(`User ${u.is_active ? 'deactivated' : 'activated'}`);
      fetchUsers();
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const handleRoleChange = async (u, role) => {
    try {
      await updateUserRole(u.id, role);
      toast.success('Role updated');
      fetchUsers();
    } catch (err) {
      toast.error('Failed to update role');
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteUser(deleteTarget.id);
      toast.success('User removed');
      setDeleteTarget(null);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove user');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppLayout title="Team & Admin" subtitle="Manage user accounts, roles, and access">
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-bold text-ink-900">Team Members</h3>
          <button className="btn-accent" onClick={() => setModalOpen(true)}><HiOutlinePlus /> Add Member</button>
        </div>

        <div className="overflow-x-auto -mx-5">
          <table className="table-base">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Last Login</th><th></th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="text-center py-10 text-ink-400">Loading team members…</td></tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td className="font-medium text-ink-900">{u.name}</td>
                    <td className="text-ink-600">{u.email}</td>
                    <td>
                      <select
                        value={u.role}
                        disabled={u.id === currentUser.id}
                        onChange={(e) => handleRoleChange(u, e.target.value)}
                        className="text-xs font-semibold rounded-lg border border-ink-200 px-2 py-1 bg-white disabled:opacity-50"
                      >
                        <option value="admin">Admin</option>
                        <option value="analyst">Analyst</option>
                      </select>
                    </td>
                    <td>
                      <button
                        onClick={() => handleToggleStatus(u)}
                        disabled={u.id === currentUser.id}
                        className="disabled:opacity-50"
                      >
                        <StatusBadge status={u.is_active ? 'active' : 'inactive'} />
                      </button>
                    </td>
                    <td className="text-ink-500 text-xs">{u.last_login_at ? formatDate(u.last_login_at) : 'Never'}</td>
                    <td>
                      {u.id !== currentUser.id && (
                        <button onClick={() => setDeleteTarget(u)} className="p-2 text-ink-400 hover:text-coral-500 hover:bg-coral-50 rounded-lg" aria-label="Remove">
                          <HiOutlineTrash />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Team Member">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label">Full Name *</label>
            <input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label">Email *</label>
            <input required type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="label">Temporary Password *</label>
            <input required type="text" minLength={6} className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div>
            <label className="label">Role</label>
            <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="analyst">Analyst</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-accent" disabled={saving}>{saving ? 'Adding…' : 'Add Member'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        message={`This will permanently remove "${deleteTarget?.name}" from the system.`}
      />
    </AppLayout>
  );
};

export default Admin;
