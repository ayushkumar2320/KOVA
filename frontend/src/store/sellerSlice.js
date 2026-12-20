import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { sellerApi } from '../services/api';

function extractError(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail) && detail[0]?.msg) {
    const field = Array.isArray(detail[0]?.loc)
      ? detail[0].loc[detail[0].loc.length - 1]
      : '';
    return field ? `${field}: ${detail[0].msg}` : detail[0].msg;
  }
  const msg = err?.response?.data?.message;
  if (typeof msg === 'string' && msg.trim()) return msg;
  return fallback;
}

export const fetchSellerProfile = createAsyncThunk(
  'seller/fetchSellerProfile',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await sellerApi.me();
      return { profile: data, notFound: false };
    } catch (err) {
      if (err?.response?.status === 404) {
        return { profile: null, notFound: true };
      }
      return rejectWithValue(
        extractError(err, 'Could not load seller application status.')
      );
    }
  }
);

export const applyAsSeller = createAsyncThunk(
  'seller/applyAsSeller',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await sellerApi.apply(payload);
      return data;
    } catch (err) {
      return rejectWithValue(
        extractError(err, 'Could not submit seller application.')
      );
    }
  }
);

export const updateSellerProfile = createAsyncThunk(
  'seller/updateSellerProfile',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await sellerApi.updateMe(payload);
      return data;
    } catch (err) {
      return rejectWithValue(
        extractError(err, 'Could not update store settings.')
      );
    }
  }
);

const initialState = {
  profile: null,
  checked: false,
  loading: false,
  error: null,
};

const sellerSlice = createSlice({
  name: 'seller',
  initialState,
  reducers: {
    clearSellerState: (state) => {
      state.profile = null;
      state.checked = false;
      state.loading = false;
      state.error = null;
    },
    clearSellerError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSellerProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSellerProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.checked = true;
        state.profile = action.payload.profile;
      })
      .addCase(fetchSellerProfile.rejected, (state, action) => {
        state.loading = false;
        state.checked = true;
        state.error = action.payload || 'Failed to load seller status.';
      })
      .addCase(applyAsSeller.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(applyAsSeller.fulfilled, (state, action) => {
        state.loading = false;
        state.checked = true;
        state.profile = action.payload;
      })
      .addCase(applyAsSeller.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Application failed.';
      })
      .addCase(updateSellerProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateSellerProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.profile = action.payload;
      })
      .addCase(updateSellerProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Store update failed.';
      });
  },
});

export const { clearSellerState, clearSellerError } = sellerSlice.actions;

export const selectSellerProfile = (state) => state.seller.profile;
export const selectSellerChecked = (state) => state.seller.checked;
export const selectSellerLoading = (state) => state.seller.loading;
export const selectSellerError = (state) => state.seller.error;

export default sellerSlice.reducer;
