import { createSlice } from '@reduxjs/toolkit';

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    searchOpen: false,
    toast: null,
  },
  reducers: {
    setSearchOpen: (state, action) => {
      state.searchOpen = action.payload;
    },
    showToast: (state, action) => {
      state.toast = {
        id: Date.now(),
        message: action.payload.message,
        type: action.payload.type || 'default',
      };
    },
    clearToast: (state) => {
      state.toast = null;
    },
  },
});

export const { setSearchOpen, showToast, clearToast } = uiSlice.actions;
export const selectSearchOpen = (state) => state.ui.searchOpen;
export const selectToast = (state) => state.ui.toast;

export default uiSlice.reducer;
