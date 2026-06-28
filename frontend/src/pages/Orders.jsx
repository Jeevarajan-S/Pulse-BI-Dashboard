import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  HiOutlineSearch,
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlineDownload,
  HiOutlineEye,
  HiOutlineX,
} from 'react-icons/hi';
import AppLayout from '../components/AppLayout';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';
import useDebounce from '../hooks/useDebounce';
import {
  getOrders,
  getOrderById,
  createOrder,
  updateOrder,
  deleteOrder,
  getCustomers,
  getProducts,
  exportOrdersExcel,
} from '../services/endpoints';
import { formatCurrency, formatDate, downloadBlob } from '../utils/format';
import { useAuth } from '../context/AuthContext';

const STATUS_OPTIONS = ['pending', 'processing', 'completed', 'cancelled', 'refunded'];

const Orders = () => {
  const { isAdmin } = useAuth();
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [viewOrder, setViewOrder] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  // Create order form state
  const [customerOptions, setCustomerOptions] = useState([]);
  const [productOptions, setProductOptions] = useState([]);
  const [orderForm, setOrderForm] = useState({ customer_id: '', status: 'completed', order_date: new Date().toISOString().slice(0, 10), payment_method: 'Card', region: 'North' });
  const [items, setItems] = useState([{ product_id: '', quantity: 1 }]);

  const debouncedSearch = useDebounce(search, 400);

  const fetchOrders = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await getOrders({ page, limit: pagination.limit, search: debouncedSearch || undefined, status: status || undefined });
      setOrders(data.data);
      setPagination(data.pagination);
    } catch (err) {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, status]);

  useEffect(() => { fetchOrders(1); }, [fetchOrders]);

  const openCreateModal = async () => {
    setOrderForm({ customer_id: '', status: 'completed', order_date: new Date().toISOString().slice(0, 10), payment_method: 'Card', region: 'North' });
    setItems([{ product_id: '', quantity: 1 }]);
    setCreateOpen(true);
    try {
      const [custRes, prodRes] = await Promise.all([
        getCustomers({ limit: 100 }),
        getProducts({ limit: 100 }),
      ]);
      setCustomerOptions(custRes.data.data);
      setProductOptions(prodRes.data.data);
    } catch (err) {
      toast.error('Failed to load customers/products');
    }
  };

  const handleViewOrder = async (order) => {
    try {
      const { data } = await getOrderById(order.id);
      setViewOrder(data.data);
    } catch (err) {
      toast.error('Failed to load order details');
    }
  };

  const addItemRow = () => setItems([...items, { product_id: '', quantity: 1 }]);
  const removeItemRow = (idx) => setItems(items.filter((_, i) => i !== idx));
  const updateItemRow = (idx, field, value) => {
    const next = [...items];
    next[idx][field] = value;
    setItems(next);
  };

  const orderTotal = items.reduce((sum, item) => {
    const product = productOptions.find((p) => String(p.id) === String(item.product_id));
    if (!product) return sum;
    return sum + parseFloat(product.price) * (parseInt(item.quantity, 10) || 0);
  }, 0);

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    if (!orderForm.customer_id) return toast.error('Please select a customer');
    if (items.some((i) => !i.product_id)) return toast.error('Please select a product for every line item');

    setSaving(true);
    try {
      await createOrder({
        ...orderForm,
        customer_id: parseInt(orderForm.customer_id, 10),
        items: items.map((i) => ({ product_id: parseInt(i.product_id, 10), quantity: parseInt(i.quantity, 10) || 1 })),
      });
      toast.success('Order created successfully');
      setCreateOpen(false);
      fetchOrders(1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create order');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (order, newStatus) => {
    try {
      await updateOrder(order.id, { status: newStatus });
      toast.success('Order status updated');
      fetchOrders(pagination.page);
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteOrder(deleteTarget.id);
      toast.success('Order deleted');
      setDeleteTarget(null);
      fetchOrders(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete order');
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async () => {
    try {
      const { data } = await exportOrdersExcel();
      downloadBlob(data, 'orders_export.xlsx');
      toast.success('Export downloaded');
    } catch (err) {
      toast.error('Export failed');
    }
  };

  return (
    <AppLayout title="Orders" subtitle="Track order status, fulfillment, and revenue">
      <div className="card">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <div className="relative flex-1 min-w-[200px]">
            <HiOutlineSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
            <input className="input pl-10" placeholder="Search by order # or customer…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Status</option>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button className="btn-secondary" onClick={handleExport}><HiOutlineDownload /> Export</button>
          <button className="btn-accent" onClick={openCreateModal}><HiOutlinePlus /> New Order</button>
        </div>

        <div className="overflow-x-auto -mx-5">
          <table className="table-base">
            <thead>
              <tr>
                <th>Order #</th><th>Customer</th><th>Date</th><th>Amount</th><th>Profit</th><th>Status</th><th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="text-center py-10 text-ink-400">Loading orders…</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan="7" className="text-center py-10 text-ink-400">No orders found.</td></tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id}>
                    <td className="font-mono text-xs text-ink-700">{o.order_number}</td>
                    <td className="font-medium text-ink-900">{o.customer_name}</td>
                    <td>{formatDate(o.order_date)}</td>
                    <td className="data-figure font-semibold">{formatCurrency(o.total_amount)}</td>
                    <td className="data-figure">{formatCurrency(o.profit)}</td>
                    <td>
                      <select
                        value={o.status}
                        onChange={(e) => handleStatusChange(o, e.target.value)}
                        className="text-xs font-semibold rounded-full border-0 bg-transparent cursor-pointer focus:ring-1 focus:ring-accent-400"
                      >
                        {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td>
                      <div className="flex gap-1.5 justify-end">
                        <button onClick={() => handleViewOrder(o)} className="p-2 text-ink-400 hover:text-ink-700 hover:bg-ink-50 rounded-lg" aria-label="View"><HiOutlineEye /></button>
                        {isAdmin && (
                          <button onClick={() => setDeleteTarget(o)} className="p-2 text-ink-400 hover:text-coral-500 hover:bg-coral-50 rounded-lg" aria-label="Delete"><HiOutlineTrash /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination {...pagination} onPageChange={fetchOrders} />
      </div>

      {/* Create Order Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create New Order" maxWidth="max-w-2xl">
        <form onSubmit={handleCreateOrder} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Customer *</label>
              <select required className="input" value={orderForm.customer_id} onChange={(e) => setOrderForm({ ...orderForm, customer_id: e.target.value })}>
                <option value="">Select a customer…</option>
                {customerOptions.map((c) => <option key={c.id} value={c.id}>{c.name} {c.company ? `(${c.company})` : ''}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Order Date</label>
              <input type="date" className="input" value={orderForm.order_date} onChange={(e) => setOrderForm({ ...orderForm, order_date: e.target.value })} />
            </div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={orderForm.status} onChange={(e) => setOrderForm({ ...orderForm, status: e.target.value })}>
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Payment Method</label>
              <select className="input" value={orderForm.payment_method} onChange={(e) => setOrderForm({ ...orderForm, payment_method: e.target.value })}>
                <option>Card</option><option>UPI</option><option>Net Banking</option><option>Cash on Delivery</option><option>Wallet</option>
              </select>
            </div>
            <div>
              <label className="label">Region</label>
              <select className="input" value={orderForm.region} onChange={(e) => setOrderForm({ ...orderForm, region: e.target.value })}>
                <option>North</option><option>South</option><option>East</option><option>West</option><option>Central</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label mb-0">Order Items *</label>
              <button type="button" onClick={addItemRow} className="text-xs font-semibold text-accent-600 hover:text-accent-700">+ Add line item</button>
            </div>
            <div className="space-y-2">
              {items.map((item, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <select className="input flex-1" value={item.product_id} onChange={(e) => updateItemRow(idx, 'product_id', e.target.value)}>
                    <option value="">Select product…</option>
                    {productOptions.map((p) => <option key={p.id} value={p.id}>{p.name} — {formatCurrency(p.price)}</option>)}
                  </select>
                  <input type="number" min="1" className="input w-20" value={item.quantity} onChange={(e) => updateItemRow(idx, 'quantity', e.target.value)} />
                  {items.length > 1 && (
                    <button type="button" onClick={() => removeItemRow(idx)} className="p-2 text-ink-400 hover:text-coral-500"><HiOutlineX /></button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-ink-100">
            <span className="text-sm font-medium text-ink-500">Estimated Total</span>
            <span className="text-lg font-display font-bold text-ink-900 data-figure">{formatCurrency(orderTotal)}</span>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button type="submit" className="btn-accent" disabled={saving}>{saving ? 'Creating…' : 'Create Order'}</button>
          </div>
        </form>
      </Modal>

      {/* View Order Modal */}
      <Modal open={!!viewOrder} onClose={() => setViewOrder(null)} title={`Order ${viewOrder?.order_number || ''}`}>
        {viewOrder && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-ink-400">Customer</p><p className="font-medium text-ink-900">{viewOrder.customer_name}</p></div>
              <div><p className="text-ink-400">Date</p><p className="font-medium text-ink-900">{formatDate(viewOrder.order_date)}</p></div>
              <div><p className="text-ink-400">Status</p><StatusBadge status={viewOrder.status} /></div>
              <div><p className="text-ink-400">Payment</p><p className="font-medium text-ink-900">{viewOrder.payment_method}</p></div>
            </div>
            <div>
              <p className="text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2">Line Items</p>
              <div className="space-y-2">
                {viewOrder.items?.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-sm border-b border-ink-100 pb-2">
                    <div>
                      <p className="font-medium text-ink-800">{item.product_name}</p>
                      <p className="text-xs text-ink-400">{item.quantity} × {formatCurrency(item.unit_price)}</p>
                    </div>
                    <p className="font-semibold data-figure">{formatCurrency(item.line_total)}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="font-medium text-ink-700">Total</span>
              <span className="text-lg font-display font-bold data-figure">{formatCurrency(viewOrder.total_amount)}</span>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        message={`This will permanently delete order "${deleteTarget?.order_number}". This cannot be undone.`}
      />
    </AppLayout>
  );
};

export default Orders;
