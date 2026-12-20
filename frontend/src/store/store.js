import { configureStore } from '@reduxjs/toolkit';
import cartReducer from './cartSlice';
import wishlistReducer from './wishlistSlice';
import authReducer from './authSlice';
import uiReducer from './uiSlice';
import productReducer from './productSlice';
import sellerReducer from './sellerSlice';

export const store = configureStore({
  reducer: {
    cart: cartReducer,
    wishlist: wishlistReducer,
    auth: authReducer,
    ui: uiReducer,
    products: productReducer,
    seller: sellerReducer,
  },
});

export default store;
