import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { cartApi } from '../services/api';
import { getColorHex } from '../utils/productAdapter';

const STORAGE_KEY = 'kova_cart';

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

function loadGuestCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Never retain stale mock string IDs or items without a valid numeric variantId
    return parsed.filter(
      (item) =>
        item &&
        isValidPositiveInt(item.variantId) &&
        isValidPositiveInt(item.productId)
    );
  } catch {
    return [];
  }
}

function saveGuestCart(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

function clearGuestCartStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function adaptCartItem(item) {
  const unitPrice = Number(item.unit_price ?? 0);
  const quantity = Number(item.quantity ?? 1);
  return {
    id: Number(item.id),
    key: String(item.id),
    variantId: Number(item.variant_id),
    productId: Number(item.product_id),
    name: item.product_name || '',
    slug: item.product_slug || '',
    image: item.image || '',
    colorName: item.color || '',
    colorHex: getColorHex(item.color),
    size: item.size || '',
    unitPrice,
    price: unitPrice,
    quantity,
    availableStock: Number(item.available_stock ?? 0),
    lineTotal: Number(item.line_total ?? unitPrice * quantity),
  };
}

function computeGuestTotals(items) {
  const itemCount = items.reduce((sum, i) => sum + Number(i.quantity || 0), 0);
  const subtotal = items.reduce(
    (sum, i) => sum + Number(i.unitPrice ?? i.price ?? 0) * Number(i.quantity || 0),
    0
  );
  return { itemCount, subtotal };
}

export const fetchCart = createAsyncThunk(
  'cart/fetchCart',
  async (_, { getState, rejectWithValue }) => {
    if (!getState().auth.user) {
      const items = loadGuestCart();
      return { items, ...computeGuestTotals(items), isGuest: true };
    }
    try {
      const { data } = await cartApi.get();
      return {
        items: Array.isArray(data?.items) ? data.items.map(adaptCartItem) : [],
        itemCount: Number(data?.item_count ?? 0),
        subtotal: Number(data?.subtotal ?? 0),
        isGuest: false,
      };
    } catch (err) {
      return rejectWithValue(extractError(err, 'Failed to load your bag.'));
    }
  }
);

export const syncCartOnLogin = createAsyncThunk(
  'cart/syncCartOnLogin',
  async (_, { getState, rejectWithValue }) => {
    if (!getState().auth.user) {
      return null;
    }
    const guestItems = loadGuestCart();
    if (guestItems.length > 0) {
      for (const item of guestItems) {
        try {
          await cartApi.addItem({
            variant_id: item.variantId,
            quantity: item.quantity,
          });
        } catch {
          // Skip items that are out of stock or invalid without blocking login sync
        }
      }
      clearGuestCartStorage();
    }

    try {
      const { data } = await cartApi.get();
      return {
        items: Array.isArray(data?.items) ? data.items.map(adaptCartItem) : [],
        itemCount: Number(data?.item_count ?? 0),
        subtotal: Number(data?.subtotal ?? 0),
      };
    } catch (err) {
      return rejectWithValue(extractError(err, 'Failed to load your bag.'));
    }
  }
);

export const addCartItem = createAsyncThunk(
  'cart/addCartItem',
  async (
    { product, color, size, variantId, quantity = 1, availableStock },
    { getState, rejectWithValue }
  ) => {
    if (!isValidPositiveInt(variantId)) {
      return rejectWithValue('Please select a valid color and size.');
    }

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      return rejectWithValue('Quantity must be at least 1.');
    }

    const isAuthenticated = Boolean(getState().auth.user);
    if (typeof availableStock === 'number') {
      if (availableStock <= 0) {
        return rejectWithValue('Selected variant is out of stock.');
      }
      const existingItem = getState().cart.items.find(
        (i) => Number(i.variantId) === Number(variantId)
      );
      const existingQty = Number(existingItem?.quantity || 0);
      if (existingQty + qty > availableStock) {
        return rejectWithValue(
          existingQty >= availableStock
            ? `Maximum available stock (${availableStock}) is already in your bag.`
            : `Only ${availableStock - existingQty} more unit(s) available in stock.`
        );
      }
    }

    if (isAuthenticated) {
      try {
        const { data } = await cartApi.addItem({
          variant_id: Number(variantId),
          quantity: qty,
        });
        return {
          items: Array.isArray(data?.items) ? data.items.map(adaptCartItem) : [],
          itemCount: Number(data?.item_count ?? 0),
          subtotal: Number(data?.subtotal ?? 0),
          isGuest: false,
        };
      } catch (err) {
        return rejectWithValue(
          extractError(err, 'Could not add item to your bag.')
        );
      }
    }

    // Guest cart path (requires valid numeric productId & variantId)
    if (!isValidPositiveInt(product?.id)) {
      return rejectWithValue('Invalid product.');
    }
    const currentItems = [...getState().cart.items];
    const selectedColor = color || product.colors?.[0] || { name: '', hex: '#111111' };
    const key = String(variantId);
    const existingIdx = currentItems.findIndex(
      (i) => Number(i.variantId) === Number(variantId)
    );
    const maxStock =
      typeof availableStock === 'number' ? availableStock : 50;

    if (existingIdx >= 0) {
      const nextQty = currentItems[existingIdx].quantity + qty;
      if (nextQty > maxStock) {
        return rejectWithValue(`Only ${maxStock} left in stock.`);
      }
      const updated = {
        ...currentItems[existingIdx],
        quantity: nextQty,
        availableStock: maxStock,
        lineTotal: Number(currentItems[existingIdx].unitPrice) * nextQty,
      };
      currentItems[existingIdx] = updated;
    } else {
      const unitPrice = Number(product.effectivePrice ?? product.price ?? 0);
      currentItems.push({
        id: null,
        key,
        variantId: Number(variantId),
        productId: Number(product.id),
        name: product.name,
        slug: product.slug,
        image: selectedColor.image || product.image || '',
        colorName: selectedColor.name || '',
        colorHex: selectedColor.hex || getColorHex(selectedColor.name),
        size: size || '',
        unitPrice,
        price: unitPrice,
        quantity: qty,
        availableStock: maxStock,
        lineTotal: unitPrice * qty,
      });
    }

    saveGuestCart(currentItems);
    return {
      items: currentItems,
      ...computeGuestTotals(currentItems),
      isGuest: true,
    };
  }
);

export const updateCartItemQuantity = createAsyncThunk(
  'cart/updateCartItemQuantity',
  async ({ itemId, key, quantity }, { getState, dispatch, rejectWithValue }) => {
    const nextQty = Number(quantity);
    if (nextQty <= 0) {
      return dispatch(removeCartItem({ itemId, key })).unwrap();
    }

    const currentItems = getState().cart.items;
    const target = currentItems.find(
      (i) => (itemId && i.id === itemId) || i.key === key
    );
    if (target && target.availableStock > 0 && nextQty > target.availableStock) {
      return rejectWithValue(
        `Only ${target.availableStock} left in stock for this variant.`
      );
    }

    if (getState().auth.user) {
      try {
        const { data } = await cartApi.updateItem(itemId, { quantity: nextQty });
        return {
          items: Array.isArray(data?.items) ? data.items.map(adaptCartItem) : [],
          itemCount: Number(data?.item_count ?? 0),
          subtotal: Number(data?.subtotal ?? 0),
          isGuest: false,
        };
      } catch (err) {
        return rejectWithValue(extractError(err, 'Could not update quantity.'));
      }
    }

    const updatedItems = currentItems.map((item) =>
      item.key === key
        ? {
            ...item,
            quantity: nextQty,
            lineTotal: Number(item.unitPrice ?? item.price) * nextQty,
          }
        : item
    );
    saveGuestCart(updatedItems);
    return {
      items: updatedItems,
      ...computeGuestTotals(updatedItems),
      isGuest: true,
    };
  }
);

export const removeCartItem = createAsyncThunk(
  'cart/removeCartItem',
  async ({ itemId, key }, { getState, rejectWithValue }) => {
    if (getState().auth.user) {
      try {
        const { data } = await cartApi.removeItem(itemId);
        return {
          items: Array.isArray(data?.items) ? data.items.map(adaptCartItem) : [],
          itemCount: Number(data?.item_count ?? 0),
          subtotal: Number(data?.subtotal ?? 0),
          isGuest: false,
        };
      } catch (err) {
        return rejectWithValue(extractError(err, 'Could not remove item.'));
      }
    }

    const updatedItems = getState().cart.items.filter((i) => i.key !== key);
    saveGuestCart(updatedItems);
    return {
      items: updatedItems,
      ...computeGuestTotals(updatedItems),
      isGuest: true,
    };
  }
);

export const clearUserCart = createAsyncThunk(
  'cart/clearUserCart',
  async (_, { getState, rejectWithValue }) => {
    if (getState().auth.user) {
      try {
        const { data } = await cartApi.clear();
        return {
          items: Array.isArray(data?.items) ? data.items.map(adaptCartItem) : [],
          itemCount: Number(data?.item_count ?? 0),
          subtotal: Number(data?.subtotal ?? 0),
          isGuest: false,
        };
      } catch (err) {
        return rejectWithValue(extractError(err, 'Could not clear your bag.'));
      }
    }

    clearGuestCartStorage();
    return { items: [], itemCount: 0, subtotal: 0, isGuest: true };
  }
);

const initialGuestItems = loadGuestCart();
const initialGuestTotals = computeGuestTotals(initialGuestItems);

const cartSlice = createSlice({
  name: 'cart',
  initialState: {
    items: initialGuestItems,
    itemCount: initialGuestTotals.itemCount,
    subtotal: initialGuestTotals.subtotal,
    loading: false,
    mutating: false,
    error: null,
  },
  reducers: {
    clearCart: (state) => {
      state.items = [];
      state.itemCount = 0;
      state.subtotal = 0;
      state.error = null;
      clearGuestCartStorage();
    },
    resetCartOnLogout: (state) => {
      state.items = [];
      state.itemCount = 0;
      state.subtotal = 0;
      state.loading = false;
      state.mutating = false;
      state.error = null;
      clearGuestCartStorage();
    },
  },
  extraReducers: (builder) => {
    const applyCartPayload = (state, action) => {
      if (!action.payload) return;
      state.items = action.payload.items;
      state.itemCount = action.payload.itemCount;
      state.subtotal = action.payload.subtotal;
      state.error = null;
    };

    builder
      .addCase(fetchCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.loading = false;
        applyCartPayload(state, action);
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load your bag.';
      })
      .addCase(syncCartOnLogin.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(syncCartOnLogin.fulfilled, (state, action) => {
        state.loading = false;
        applyCartPayload(state, action);
      })
      .addCase(syncCartOnLogin.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to sync your bag.';
      })
      .addCase(addCartItem.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(addCartItem.fulfilled, (state, action) => {
        state.mutating = false;
        applyCartPayload(state, action);
      })
      .addCase(addCartItem.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.payload || 'Failed to add item.';
      })
      .addCase(updateCartItemQuantity.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(updateCartItemQuantity.fulfilled, (state, action) => {
        state.mutating = false;
        applyCartPayload(state, action);
      })
      .addCase(updateCartItemQuantity.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.payload || 'Failed to update quantity.';
      })
      .addCase(removeCartItem.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(removeCartItem.fulfilled, (state, action) => {
        state.mutating = false;
        applyCartPayload(state, action);
      })
      .addCase(removeCartItem.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.payload || 'Failed to remove item.';
      })
      .addCase(clearUserCart.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(clearUserCart.fulfilled, (state, action) => {
        state.mutating = false;
        applyCartPayload(state, action);
      })
      .addCase(clearUserCart.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.payload || 'Failed to clear bag.';
      });
  },
});

export const { clearCart, resetCartOnLogout } = cartSlice.actions;

export const selectCartItems = (state) => state.cart.items;
export const selectCartCount = (state) => state.cart.itemCount;
export const selectCartSubtotal = (state) => state.cart.subtotal;
export const selectCartLoading = (state) => state.cart.loading;
export const selectCartMutating = (state) => state.cart.mutating;
export const selectCartError = (state) => state.cart.error;

export default cartSlice.reducer;
