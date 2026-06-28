import api from './api';

// --- Auth ---------------------------------------------------------
export const loginRequest = (email, password) => api.post('/auth/login', { email, password });
export const getMeRequest = () => api.get('/auth/me');
export const changePasswordRequest = (data) => api.put('/auth/change-password', data);
export const registerUserRequest = (data) => api.post('/auth/register', data);

// --- Dashboard / Analytics ------------------------------------------
export const getKpis = (params) => api.get('/dashboard/kpis', { params });
export const getSalesTrend = (params) => api.get('/dashboard/sales-trend', { params });
export const getMonthlyReport = (params) => api.get('/dashboard/monthly-report', { params });
export const getCustomerAnalytics = () => api.get('/dashboard/customer-analytics');
export const getRegionBreakdown = () => api.get('/dashboard/region-breakdown');

// --- Customers ------------------------------------------------------
export const getCustomers = (params) => api.get('/customers', { params });
export const getCustomerById = (id) => api.get(`/customers/${id}`);
export const createCustomer = (data) => api.post('/customers', data);
export const updateCustomer = (id, data) => api.put(`/customers/${id}`, data);
export const deleteCustomer = (id) => api.delete(`/customers/${id}`);
export const getCustomerFilterOptions = () => api.get('/customers/filters/options');

// --- Products -------------------------------------------------------
export const getProducts = (params) => api.get('/products', { params });
export const getProductById = (id) => api.get(`/products/${id}`);
export const createProduct = (data) => api.post('/products', data);
export const updateProduct = (id, data) => api.put(`/products/${id}`, data);
export const deleteProduct = (id) => api.delete(`/products/${id}`);
export const getProductAnalytics = () => api.get('/products/analytics/summary');
export const getProductCategories = () => api.get('/products/meta/categories');

// --- Orders -----------------------------------------------------------
export const getOrders = (params) => api.get('/orders', { params });
export const getOrderById = (id) => api.get(`/orders/${id}`);
export const createOrder = (data) => api.post('/orders', data);
export const updateOrder = (id, data) => api.put(`/orders/${id}`, data);
export const deleteOrder = (id) => api.delete(`/orders/${id}`);

// --- Users (admin) -------------------------------------------------------
export const getUsers = () => api.get('/users');
export const updateUserStatus = (id, is_active) => api.put(`/users/${id}/status`, { is_active });
export const updateUserRole = (id, role) => api.put(`/users/${id}/role`, { role });
export const deleteUser = (id) => api.delete(`/users/${id}`);

// --- Import -----------------------------------------------------------
export const importCustomersFile = (formData) =>
  api.post('/import/customers', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const importProductsFile = (formData) =>
  api.post('/import/products', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

// --- Export (returns blobs for download) -------------------------------
export const exportCustomersExcel = () => api.get('/export/customers/excel', { responseType: 'blob' });
export const exportProductsExcel = () => api.get('/export/products/excel', { responseType: 'blob' });
export const exportOrdersExcel = () => api.get('/export/orders/excel', { responseType: 'blob' });
export const exportSummaryPdf = () => api.get('/export/summary/pdf', { responseType: 'blob' });
