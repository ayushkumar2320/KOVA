import { createSlice } from '@reduxjs/toolkit';

const STORAGE_KEY = 'kova_cart';

const loadCart = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveCart = (items) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
};

const cartSlice = createSlice({
  name: 'cart',
  initialState: {
    items: loadCart(),
  },
  reducers: {
    addToCart: (state, action) => {
      const { product, color, size, quantity = 1 } = action.payload;
      const selectedColor = color || product.colors[0];
      const selectedSize = size || 'L';
      const itemKey = `${product.id}__${selectedColor.name}__${selectedSize}`;
      const existing = state.items.find((i) => i.key === itemKey);

      if (existing) {
        existing.quantity += quantity;
      } else {
        state.items.push({
          key: itemKey,
          productId: product.id,
          slug: product.slug,
          name: product.name,
          category: product.category,
          price: product.price,
          image: selectedColor.image || product.image,
          colorName: selectedColor.name,
          colorHex: selectedColor.hex,
          size: selectedSize,
          quantity,
        });
      }
      saveCart(state.items);
    },
    updateQuantity: (state, action) => {
      const { key, quantity } = action.payload;
      const item = state.items.find((i) => i.key === key);
      if (item) {
        if (quantity <= 0) {
          state.items = state.items.filter((i) => i.key !== key);
        } else {
          item.quantity = quantity;
        }
        saveCart(state.items);
      }
    },
    removeFromCart: (state, action) => {
      state.items = state.items.filter((i) => i.key !== action.payload);
      saveCart(state.items);
    },
    clearCart: (state) => {
      state.items = [];
      saveCart(state.items);
    },
  },
});

export const { addToCart, updateQuantity, removeFromCart, clearCart } = cartSlice.actions;

export const selectCartItems = (state) => state.cart.items;
export const selectCartCount = (state) =>
  state.cart.items.reduce((sum, item) => sum + item.quantity, 0);
export const selectCartSubtotal = (state) =>
  state.cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

export default cartSlice.reducer;
