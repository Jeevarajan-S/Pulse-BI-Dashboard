import React, { useEffect, useState, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import { Bar } from 'react-chartjs-2';
import {
  HiOutlineSearch,
  HiOutlinePlus,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineUpload,
  HiOutlineDownload,
  HiOutlineExclamation,
} from 'react-icons/hi';
import AppLayout from '../components/AppLayout';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';
import useDebounce from '../hooks/useDebounce';
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductCategories,
  getProductAnalytics,
  importProductsFile,
  exportProductsExcel,
} from '../services/endpoints';
import { formatCurrency, downloadBlob } from '../utils/format';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  name: '', sku: '', category: '', price: '', cost: '', stock_quantity: '', reorder_level: 10, status: 'active',
};

const Products = () => {
  const { isAdmin } = useAuth();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState([]);
  const [analytics, setAnalytics] = useState(null);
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

  const fetchProducts = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await getProducts({
        page,
        limit: pagination.limit,
        search: debouncedSearch || undefined,
        category: category || undefined,
      });
      setProducts(data.data);
      setPagination(data.pagination);
    } catch (err) {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, category]);

  useEffect(() => {
    fetchProducts(1);
  }, [fetchProducts]);

  useEffect(() => {
    getProductCategories().then(({ data }) => setCategories(data.data)).catch(() => {});
    getProductAnalytics().then(({ data }) => setAnalytics(data.data)).catch(() => {});
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name, sku: product.sku || '', category: product.category,
      price: product.price, cost: product.cost, stock_quantity: product.stock_quantity,
      reorder_level: product.reorder_level, status: product.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, price: parseFloat(form.price), cost: parseFloat(form.cost) || 0, stock_quantity: parseInt(form.stock_quantity, 10) || 0, reorder_level: parseInt(form.reorder_level, 10) || 10 };
      if (editingId) {
        await updateProduct(editingId, payload);
        toast.success('Product updated');
      } else {
        await createProduct(payload);
        toast.success('Product created');
      }
      setModalOpen(false);
      fetchProducts(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget.id);
      toast.success('Product deleted');
      setDeleteTarget(null);
      fetchProducts(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete product');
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
      const { data } = await importProductsFile(formData);
      toast.success(data.message);
      fetchProducts(1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import failed');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleExport = async () => {
    try {
      const { data } = await exportProductsExcel();
      downloadBlob(data, 'products_export.xlsx');
      toast.success('Export downloaded');
    } catch (err) {
      toast.error('Export failed');
    }
  };

  const topProductsChart = analytics && {
    labels: analytics.topProducts.slice(0, 6).map((p) => p.name),
    datasets: [{ label: 'Revenue', data: analytics.topProducts.slice(0, 6).map((p) => parseFloat(p.revenue)), backgroundColor: '#16a87a', borderRadius: 6, maxBarThickness: 28 }],
  };

  return (
    <AppLayout title="Products" subtitle="Catalog, stock levels, and product performance">
      {analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
          <div className="card lg:col-span-2">
            <h3 className="font-display font-bold text-ink-900 mb-4">Top Products by Revenue</h3>
            <div className="h-64">
              <Bar
                data={topProductsChart}
                options={{
                  indexAxis: 'y',
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: { x: { ticks: { callback: (v) => `₹${(v / 1000).toFixed(0)}k` }, grid: { color: '#eef1f6' } }, y: { grid: { display: false } } },
                }}
              />
            </div>
          </div>
          <div className="card">
            <h3 className="font-display font-bold text-ink-900 mb-4 flex items-center gap-2">
              <HiOutlineExclamation className="text-amber-500" /> Low Stock Alerts
            </h3>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {analytics.lowStock.length === 0 ? (
                <p className="text-sm text-ink-400">All products are sufficiently stocked.</p>
              ) : (
                analytics.lowStock.map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium text-ink-800">{p.name}</p>
                      <p className="text-xs text-ink-400">{p.sku}</p>
                    </div>
                    <span className="badge bg-coral-400/15 text-coral-500">{p.stock_quantity} left</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <div className="relative flex-1 min-w-[200px]">
            <HiOutlineSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
            <input className="input pl-10" placeholder="Search by name or SKU…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="input w-auto" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All Categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>

          {isAdmin && (
            <>
              <input ref={fileInputRef} type="file" accept=".csv,.xlsx,.xls" hidden onChange={handleImport} />
              <button className="btn-secondary" onClick={() => fileInputRef.current.click()} disabled={importing}>
                <HiOutlineUpload /> {importing ? 'Importing…' : 'Import'}
              </button>
            </>
          )}
          <button className="btn-secondary" onClick={handleExport}><HiOutlineDownload /> Export</button>
          <button className="btn-accent" onClick={openCreateModal}><HiOutlinePlus /> Add Product</button>
        </div>

        <div className="overflow-x-auto -mx-5">
          <table className="table-base">
            <thead>
              <tr>
                <th>Product</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="text-center py-10 text-ink-400">Loading products…</td></tr>
              ) : products.length === 0 ? (
                <tr><td colSpan="7" className="text-center py-10 text-ink-400">No products found.</td></tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id}>
                    <td className="font-medium text-ink-900">{p.name}</td>
                    <td className="text-ink-500">{p.sku || '—'}</td>
                    <td>{p.category}</td>
                    <td className="data-figure font-semibold">{formatCurrency(p.price)}</td>
                    <td className="data-figure">
                      {p.stock_quantity}
                      {p.stock_quantity <= p.reorder_level && <span className="ml-1.5 badge bg-coral-400/15 text-coral-500 text-[10px]">Low</span>}
                    </td>
                    <td><StatusBadge status={p.status} /></td>
                    <td>
                      <div className="flex gap-1.5 justify-end">
                        <button onClick={() => openEditModal(p)} className="p-2 text-ink-400 hover:text-ink-700 hover:bg-ink-50 rounded-lg" aria-label="Edit"><HiOutlinePencil /></button>
                        {isAdmin && (
                          <button onClick={() => setDeleteTarget(p)} className="p-2 text-ink-400 hover:text-coral-500 hover:bg-coral-50 rounded-lg" aria-label="Delete"><HiOutlineTrash /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination {...pagination} onPageChange={fetchProducts} />
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Product' : 'Add Product'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Product Name *</label>
              <input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label">SKU</label>
              <input className="input" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
            </div>
            <div>
              <label className="label">Category *</label>
              <input required className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </div>
            <div>
              <label className="label">Price (₹) *</label>
              <input required type="number" step="0.01" min="0" className="input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
            <div>
              <label className="label">Cost (₹)</label>
              <input type="number" step="0.01" min="0" className="input" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} />
            </div>
            <div>
              <label className="label">Stock Quantity</label>
              <input type="number" min="0" className="input" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} />
            </div>
            <div>
              <label className="label">Reorder Level</label>
              <input type="number" min="0" className="input" value={form.reorder_level} onChange={(e) => setForm({ ...form, reorder_level: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="discontinued">Discontinued</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-accent" disabled={saving}>{saving ? 'Saving…' : 'Save Product'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        message={`This will permanently delete "${deleteTarget?.name}". This cannot be undone.`}
      />
    </AppLayout>
  );
};

export default Products;
