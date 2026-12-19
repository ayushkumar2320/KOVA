import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

export const USE_MOCK_DATA =
  String(import.meta.env.VITE_USE_MOCK_DATA ?? 'true').toLowerCase() === 'true';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('kova_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem('kova_token');
    }
    return Promise.reject(error);
  }
);

export const productApi = {
  list: (params) => api.get('/products', { params }),
  getBySlug: (slug) => api.get(`/products/${slug}`),
  trending: () => api.get('/products/trending'),
  newArrivals: () => api.get('/products/new-arrivals'),
};

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  me: () => api.get('/auth/me'),
};

export const orderApi = {
  create: (payload) => api.post('/orders', payload),
  listMine: () => api.get('/orders/me'),
  getById: (id) => api.get(`/orders/${id}`),
};

export const newsletterApi = {
  subscribe: (email) => api.post('/newsletter/subscribe', { email }),
};

export default api;
