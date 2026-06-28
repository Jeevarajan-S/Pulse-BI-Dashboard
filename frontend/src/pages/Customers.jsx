import React, { useEffect, useState, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import {
  HiOutlineSearch,
  HiOutlinePlus,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineUpload,
  HiOutlineDownload,
} from 'react-icons/hi';
import AppLayout from '../components/AppLayout';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';
import useDebounce from '../hooks/useDebounce';
import {
  getCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomerFilterOptions,
  importCustomersFile,
  exportCustomersExcel,
} from '../services/endpoints';
import { formatCurrency, formatDate, downloadBlob } from '../utils/format';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  name: '', email: '', phone: '', company: '', city: '', state: '', country: 'India', segment: 'Retail', status: 'active',
};

const Customers = () => {
  const { isAdmin } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [search, setSearch] = useState('');
  const [segment, setSegment] = useState('');
  const [status, setStatus] = useState('');
  const [filterOptions, setFilterOptions] = useState({ segments: [], cities: [] });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef(null);

  const debouncedSearch = useDebounce(search, 400);

  const fetchCustomers = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await getCustomers({
        page,
        limit: pagination.limit,
        search: debouncedSearch || undefined,
        segment: segment || undefined,
        status: status || undefined,
      });
      setCustomers(data.data);
      setPagination(data.pagination);
    } catch (err) {
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, segment, status]);

  useEffect(() => {
    fetchCustomers(1);
  }, [fetchCustomers]);

  useEffect(() => {
    getCustomerFilterOptions().then(({ data }) => setFilterOptions(data.data)).catch(() => {});
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (customer) => {
    setEditingId(customer.id);
    setForm({
      name: customer.name || '',
      email: customer.email || '',
      phone: customer.phone || '',
      company: customer.company || '',
      city: customer.city || '',
      state: customer.state || '',
      country: customer.country || 'India',
      segment: customer.segment || 'Retail',
      status: customer.status || 'active',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await updateCustomer(editingId, form);
        toast.success('Customer updated');
      } else {
        await createCustomer(form);
        toast.success('Customer created');
      }
      setModalOpen(false);
      fetchCustomers(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save customer');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteCustomer(deleteTarget.id);
      toast.success('Customer deleted');
      setDeleteTarget(null);
      fetchCustomers(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete customer');
    } finally {
      setDeleting(false);
    }
  };

  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImporting(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const { data } = await importCustomersFile(formData);
      toast.success(data.message);
      fetchCustomers(1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import failed');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleExport = async () => {
    try {
      const { data } = await exportCustomersExcel();
      downloadBlob(data, 'customers_export.xlsx');
      toast.success('Export downloaded');
    } catch (err) {
      toast.error('Export failed');
    }
  };

  return (
    <AppLayout title="Customers" subtitle="Manage customer records, segments, and lifetime value">
      <div className="card">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <div className="relative flex-1 min-w-[200px]">
            <HiOutlineSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              className="input pl-10"
              placeholder="Search by name, email, or company…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="input w-auto" value={segment} onChange={(e) => setSegment(e.target.value)}>
            <option value="">All Segments</option>
            {filterOptions.segments.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          {isAdmin && (
            <>
              <input ref={fileInputRef} type="file" accept=".csv,.xlsx,.xls" hidden onChange={handleImport} />
              <button className="btn-secondary" onClick={() => fileInputRef.current.click()} disabled={importing}>
                <HiOutlineUpload /> {importing ? 'Importing…' : 'Import'}
              </button>
            </>
          )}
          <button className="btn-secondary" onClick={handleExport}>
            <HiOutlineDownload /> Export
          </button>
          <button className="btn-accent" onClick={openCreateModal}>
            <HiOutlinePlus /> Add Customer
          </button>
        </div>

        <div className="overflow-x-auto -mx-5">
          <table className="table-base">
            <thead>
              <tr>
                <th>Name</th>
                <th>Company</th>
                <th>City</th>
                <th>Segment</th>
                <th>Orders</th>
                <th>Lifetime Value</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" className="text-center py-10 text-ink-400">Loading customers…</td></tr>
              ) : customers.length === 0 ? (
                <tr><td colSpan="8" className="text-center py-10 text-ink-400">No customers found. Try adjusting your filters.</td></tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <p className="font-medium text-ink-900">{c.name}</p>
                      <p className="text-xs text-ink-400">{c.email || '—'}</p>
                    </td>
                    <td>{c.company || '—'}</td>
                    <td>{c.city || '—'}</td>
                    <td>{c.segment}</td>
                    <td className="data-figure">{c.total_orders}</td>
                    <td className="data-figure font-semibold">{formatCurrency(c.lifetime_value)}</td>
                    <td><StatusBadge status={c.status} /></td>
                    <td>
                      <div className="flex gap-1.5 justify-end">
                        <button onClick={() => openEditModal(c)} className="p-2 text-ink-400 hover:text-ink-700 hover:bg-ink-50 rounded-lg" aria-label="Edit">
                          <HiOutlinePencil />
                        </button>
                        {isAdmin && (
                          <button onClick={() => setDeleteTarget(c)} className="p-2 text-ink-400 hover:text-coral-500 hover:bg-coral-50 rounded-lg" aria-label="Delete">
                            <HiOutlineTrash />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination {...pagination} onPageChange={fetchCustomers} />
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Customer' : 'Add Customer'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Full Name *</label>
              <input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="label">Company</label>
              <input className="input" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            </div>
            <div>
              <label className="label">City</label>
              <input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div>
              <label className="label">State</label>
              <input className="input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </div>
            <div>
              <label className="label">Segment</label>
              <select className="input" value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value })}>
                <option>Retail</option>
                <option>Corporate</option>
                <option>SMB</option>
                <option>Enterprise</option>
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-accent" disabled={saving}>{saving ? 'Saving…' : 'Save Customer'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        message={`This will permanently delete "${deleteTarget?.name}" and all related orders. This cannot be undone.`}
      />
    </AppLayout>
  );
};

export default Customers;
