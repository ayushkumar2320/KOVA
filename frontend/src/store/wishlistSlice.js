import { createSlice } from '@reduxjs/toolkit';

const STORAGE_KEY = 'kova_wishlist';

const loadWishlist = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveWishlist = (ids) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
};

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState: {
    ids: loadWishlist(),
  },
  reducers: {
    toggleWishlist: (state, action) => {
      const id = action.payload;
      if (state.ids.includes(id)) {
        state.ids = state.ids.filter((item) => item !== id);
      } else {
        state.ids.push(id);
      }
      saveWishlist(state.ids);
    },
    removeFromWishlist: (state, action) => {
      state.ids = state.ids.filter((item) => item !== action.payload);
      saveWishlist(state.ids);
    },
    clearWishlist: (state) => {
      state.ids = [];
      saveWishlist(state.ids);
    },
  },
});

export const { toggleWishlist, removeFromWishlist, clearWishlist } = wishlistSlice.actions;
export const selectWishlistIds = (state) => state.wishlist.ids;

export default wishlistSlice.reducer;
