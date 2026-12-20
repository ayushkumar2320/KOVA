import axios from 'axios';
import { getAccessToken } from '../lib/supabase';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

// Retained temporarily so untouched pages importing USE_MOCK_DATA keep compiling
// until later integration phases migrate each page to live endpoints.
export const USE_MOCK_DATA =
  String(import.meta.env.VITE_USE_MOCK_DATA ?? 'true').toLowerCase() === 'true';

let unauthorizedHandler = null;

/**
 * Register a callback invoked strictly on HTTP 401 responses from the API
 * (never on network errors, timeouts, or 5xx responses).
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(async (config) => {
  const token = await getAccessToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    // Handle HTTP 401 gracefully; do NOT clear session or log out on network/5xx errors.
    if (status === 401 && unauthorizedHandler) {
      unauthorizedHandler(error);
    }
    return Promise.reject(error);
  }
);

export const healthApi = {
  check: () => api.get('/health'),
};

export const categoryApi = {
  list: () => api.get('/categories'),
  getBySlug: (slug) => api.get(`/categories/${slug}`),
};

export const productApi = {
  list: (params) => api.get('/products', { params }),
  getBySlug: (slug) => api.get(`/products/${slug}`),
  getById: (id) => api.get(`/products/id/${id}`),
  getVariants: (productId) => api.get(`/products/${productId}/variants`),
};

export const authApi = {
  me: () => api.get('/auth/me'),
  updateMe: (payload) => api.patch('/auth/me', payload),
};

export const cartApi = {
  get: () => api.get('/cart'),
  addItem: (payload) => api.post('/cart/items', payload),
  updateItem: (itemId, payload) => api.patch(`/cart/items/${itemId}`, payload),
  removeItem: (itemId) => api.delete(`/cart/items/${itemId}`),
  clear: () => api.delete('/cart'),
};

export const wishlistApi = {
  list: () => api.get('/wishlist'),
  add: (productId) => api.post(`/wishlist/${productId}`),
  remove: (productId) => api.delete(`/wishlist/${productId}`),
};

export const orderApi = {
  checkout: (payload) => api.post('/orders', payload),
  listMine: (params) => api.get('/orders', { params }),
  getById: (orderId) => api.get(`/orders/${orderId}`),
  cancel: (orderId) => api.post(`/orders/${orderId}/cancel`),
};

export const sellerApi = {
  apply: (payload) => api.post('/seller/apply', payload),
  me: () => api.get('/seller/me'),
  updateMe: (payload) => api.patch('/seller/me', payload),
  listProducts: (params) => api.get('/seller/products', { params }),
  getProduct: (productId) => api.get(`/seller/products/${productId}`),
  createProduct: (payload) => api.post('/seller/products', payload),
  updateProduct: (productId, payload) =>
    api.patch(`/seller/products/${productId}`, payload),
  deleteProduct: (productId) => api.delete(`/seller/products/${productId}`),
  listVariants: (productId) => api.get(`/seller/products/${productId}/variants`),
  addVariant: (productId, payload) =>
    api.post(`/seller/products/${productId}/variants`, payload),
  updateVariant: (productId, variantId, payload) =>
    api.patch(`/seller/products/${productId}/variants/${variantId}`, payload),
  deleteVariant: (productId, variantId) =>
    api.delete(`/seller/products/${productId}/variants/${variantId}`),
  uploadImage: (productId, file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/seller/products/${productId}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
  },
  deleteImage: (productId, imageUrl) =>
    api.delete(`/seller/products/${productId}/images`, {
      params: { image_url: imageUrl },
    }),
  listOrders: (params) => api.get('/seller/orders', { params }),
  getOrder: (orderId) => api.get(`/seller/orders/${orderId}`),
};

export const adminApi = {
  summary: () => api.get('/admin/summary'),
  listSellers: (params) => api.get('/admin/sellers', { params }),
  getSeller: (sellerId) => api.get(`/admin/sellers/${sellerId}`),
  reviewSeller: (sellerId, payload) =>
    api.patch(`/admin/sellers/${sellerId}/review`, payload),
  listPendingProducts: (params) => api.get('/admin/products/pending', { params }),
  listAllProducts: (params) => api.get('/admin/products', { params }),
  reviewProduct: (productId, payload) =>
    api.patch(`/admin/products/${productId}/review`, payload),
  listOrders: (params) => api.get('/admin/orders', { params }),
  updateOrder: (orderId, payload) =>
    api.patch(`/admin/orders/${orderId}`, payload),
  listUsers: (params) => api.get('/admin/users', { params }),
  updateUserRole: (userId, payload) =>
    api.patch(`/admin/users/${userId}/role`, payload),
  createCategory: (payload) => api.post('/admin/categories', payload),
  updateCategory: (categoryId, payload) =>
    api.patch(`/admin/categories/${categoryId}`, payload),
  deleteCategory: (categoryId) => api.delete(`/admin/categories/${categoryId}`),
};

export const newsletterApi = {
  // Placeholder kept so untouched HomePage.jsx compiles cleanly until Phase 2+
  subscribe: (email) => Promise.resolve({ data: { email, queued: true } }),
};

export default api;
