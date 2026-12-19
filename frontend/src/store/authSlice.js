import { createSlice } from '@reduxjs/toolkit';

const USER_KEY = 'kova_user';
const ORDERS_KEY = 'kova_orders';

const DEFAULT_SAMPLE_ORDERS = [
  {
    id: 'KOVA-2026-0842',
    date: 'Dec 11, 2026',
    status: 'Delivered',
    paymentMethod: 'Card •••• 4242',
    shippingAddress: {
      fullName: 'Aarav Mehta',
      line1: '14 Mercer St, Apt 4B',
      city: 'New York',
      state: 'NY',
      postalCode: '10013',
      country: 'United States',
    },
    subtotal: 186,
    shipping: 0,
    tax: 14.88,
    total: 200.88,
    items: [
      {
        productId: 'kova-hoodie-01',
        slug: 'heavy-480-oversized-hoodie-obsidian',
        name: 'Heavy 480 Oversized Hoodie',
        image: '/images/hoodie-oversized-black.jpg',
        colorName: 'Obsidian',
        size: 'L',
        quantity: 1,
        price: 128,
      },
      {
        productId: 'kova-tee-02',
        slug: 'atelier-280-oversized-tee-bone',
        name: 'Atelier 280 Oversized Tee',
        image: '/images/tee-oversized-bone.jpg',
        colorName: 'Bone',
        size: 'L',
        quantity: 1,
        price: 58,
      },
    ],
  },
];

const loadJSON = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const saveJSON = (key, val) => {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage errors
  }
};

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: loadJSON(USER_KEY, null),
    orders: loadJSON(ORDERS_KEY, DEFAULT_SAMPLE_ORDERS),
  },
  reducers: {
    setAuthUser: (state, action) => {
      state.user = action.payload.user;
      if (action.payload.token) {
        localStorage.setItem('kova_token', action.payload.token);
      }
      saveJSON(USER_KEY, state.user);
    },
    updateProfile: (state, action) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
        saveJSON(USER_KEY, state.user);
      }
    },
    logoutUser: (state) => {
      state.user = null;
      localStorage.removeItem('kova_token');
      localStorage.removeItem(USER_KEY);
    },
    addOrder: (state, action) => {
      state.orders.unshift(action.payload);
      saveJSON(ORDERS_KEY, state.orders);
    },
  },
});

export const { setAuthUser, updateProfile, logoutUser, addOrder } = authSlice.actions;
export const selectCurrentUser = (state) => state.auth.user;
export const selectOrders = (state) => state.auth.orders;

export default authSlice.reducer;
