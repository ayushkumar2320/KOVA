import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { wishlistApi } from '../services/api';

const STORAGE_KEY = 'kova_wishlist';

function extractError(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  if (typeof err?.message === 'string' && err.message.trim()) return err.message;
  return fallback;
}

function isValidPositiveInt(val) {
  const num = Number(val);
  return Number.isInteger(num) && num > 0;
}

function loadGuestWishlistIds() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(Number).filter(isValidPositiveInt);
  } catch {
    return [];
  }
}

function saveGuestWishlistIds(ids) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

function clearGuestWishlistStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function adaptWishlistItem(item) {
  const price = Number(item.price ?? 0);
  const discountPrice =
    item.discount_price !== null && item.discount_price !== undefined
      ? Number(item.discount_price)
      : null;
  const effectivePrice =
    item.effective_price !== null && item.effective_price !== undefined
      ? Number(item.effective_price)
      : discountPrice ?? price;
  const images = Array.isArray(item.images) ? item.images.filter(Boolean) : [];
  return {
    id: Number(item.id),
    productId: Number(item.product_id),
    name: item.name || '',
    slug: item.slug || '',
    price: effectivePrice,
    originalPrice: price,
    discountPrice,
    compareAtPrice:
      discountPrice !== null && discountPrice < price ? price : null,
    image: images[0] || '',
    images,
    isActive: item.is_active !== false,
    createdAt: item.created_at || null,
  };
}

export const fetchWishlist = createAsyncThunk(
  'wishlist/fetchWishlist',
  async (_, { getState, rejectWithValue }) => {
    if (!getState().auth.user) {
      const ids = loadGuestWishlistIds();
      return { ids, items: [], isGuest: true };
    }
    try {
      const { data } = await wishlistApi.list();
      const items = Array.isArray(data) ? data.map(adaptWishlistItem) : [];
      const ids = items.map((i) => i.productId);
      return { ids, items, isGuest: false };
    } catch (err) {
      return rejectWithValue(extractError(err, 'Failed to load wishlist.'));
    }
  }
);

export const syncWishlistOnLogin = createAsyncThunk(
  'wishlist/syncWishlistOnLogin',
  async (_, { getState, rejectWithValue }) => {
    if (!getState().auth.user) {
      return null;
    }
    const guestIds = loadGuestWishlistIds();
    if (guestIds.length > 0) {
      for (const productId of guestIds) {
        try {
          await wishlistApi.add(productId);
        } catch {
          // Ignore individual failures (e.g. inactive/missing product)
        }
      }
      clearGuestWishlistStorage();
    }

    try {
      const { data } = await wishlistApi.list();
      const items = Array.isArray(data) ? data.map(adaptWishlistItem) : [];
      const ids = items.map((i) => i.productId);
      return { ids, items };
    } catch (err) {
      return rejectWithValue(extractError(err, 'Failed to sync wishlist.'));
    }
  }
);

export const toggleWishlistItem = createAsyncThunk(
  'wishlist/toggleWishlistItem',
  async (productId, { getState, rejectWithValue }) => {
    if (!isValidPositiveInt(productId)) {
      return rejectWithValue('Invalid product ID.');
    }
    const numericId = Number(productId);
    const currentlySaved = getState().wishlist.ids.includes(numericId);

    if (getState().auth.user) {
      try {
        if (currentlySaved) {
          await wishlistApi.remove(numericId);
        } else {
          await wishlistApi.add(numericId);
        }
        const { data } = await wishlistApi.list();
        const items = Array.isArray(data) ? data.map(adaptWishlistItem) : [];
        return {
          ids: items.map((i) => i.productId),
          items,
          inWishlist: !currentlySaved,
        };
      } catch (err) {
        return rejectWithValue(extractError(err, 'Could not update wishlist.'));
      }
    }

    const currentIds = getState().wishlist.ids;
    const nextIds = currentlySaved
      ? currentIds.filter((id) => id !== numericId)
      : [...currentIds, numericId];
    saveGuestWishlistIds(nextIds);
    return {
      ids: nextIds,
      items: getState().wishlist.items,
      inWishlist: !currentlySaved,
    };
  }
);

export const removeWishlistItem = createAsyncThunk(
  'wishlist/removeWishlistItem',
  async (productId, { getState, rejectWithValue }) => {
    if (!isValidPositiveInt(productId)) {
      return rejectWithValue('Invalid product ID.');
    }
    const numericId = Number(productId);

    if (getState().auth.user) {
      try {
        await wishlistApi.remove(numericId);
        const items = getState().wishlist.items.filter(
          (item) => item.productId !== numericId
        );
        const ids = items.map((item) => item.productId);
        return { ids, items };
      } catch (err) {
        return rejectWithValue(extractError(err, 'Could not remove item.'));
      }
    }

    const nextIds = getState().wishlist.ids.filter((id) => id !== numericId);
    saveGuestWishlistIds(nextIds);
    return { ids: nextIds, items: [] };
  }
);

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState: {
    ids: loadGuestWishlistIds(),
    items: [],
    loading: false,
    error: null,
  },
  reducers: {
    resetWishlistOnLogout: (state) => {
      state.ids = [];
      state.items = [];
      state.loading = false;
      state.error = null;
      clearGuestWishlistStorage();
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlist.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchWishlist.fulfilled, (state, action) => {
        state.loading = false;
        state.ids = action.payload.ids;
        state.items = action.payload.items;
      })
      .addCase(fetchWishlist.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load wishlist.';
      })
      .addCase(syncWishlistOnLogin.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(syncWishlistOnLogin.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload) {
          state.ids = action.payload.ids;
          state.items = action.payload.items;
        }
      })
      .addCase(syncWishlistOnLogin.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to sync wishlist.';
      })
      .addCase(toggleWishlistItem.fulfilled, (state, action) => {
        state.ids = action.payload.ids;
        state.items = action.payload.items;
        state.error = null;
      })
      .addCase(toggleWishlistItem.rejected, (state, action) => {
        state.error = action.payload || 'Could not update wishlist.';
      })
      .addCase(removeWishlistItem.fulfilled, (state, action) => {
        state.ids = action.payload.ids;
        state.items = action.payload.items;
        state.error = null;
      })
      .addCase(removeWishlistItem.rejected, (state, action) => {
        state.error = action.payload || 'Could not remove item.';
      });
  },
});

export const { resetWishlistOnLogout } = wishlistSlice.actions;

export const selectWishlistIds = (state) => state.wishlist.ids;
export const selectWishlistItems = (state) => state.wishlist.items;
export const selectWishlistLoading = (state) => state.wishlist.loading;
export const selectWishlistError = (state) => state.wishlist.error;

export default wishlistSlice.reducer;
