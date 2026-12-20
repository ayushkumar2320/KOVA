import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { authApi } from '../services/api';

function extractErrorMessage(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  if (typeof err?.message === 'string' && err.message.trim()) return err.message;
  return fallback;
}

function buildUserState(authUser, profile) {
  if (!authUser) return null;
  const fullName =
    profile?.full_name ||
    authUser.user_metadata?.full_name ||
    authUser.user_metadata?.name ||
    '';
  const email = profile?.email || authUser.email || '';
  return {
    id: authUser.id,
    email,
    full_name: fullName,
    name: fullName || email || 'KOVA Member',
    phone: profile?.phone || '',
    role: profile?.role || 'customer',
  };
}

export const fetchProfile = createAsyncThunk(
  'auth/fetchProfile',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await authApi.me();
      return data;
    } catch (err) {
      return rejectWithValue(
        extractErrorMessage(err, 'Could not load your profile.')
      );
    }
  },
  {
    condition: (_, { getState }) => !getState().auth.profileLoading,
  }
);

export const initializeAuth = createAsyncThunk(
  'auth/initializeAuth',
  async (_, { dispatch, rejectWithValue }) => {
    if (!isSupabaseConfigured || !supabase) {
      return { user: null, profile: null };
    }

    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        return rejectWithValue(error.message);
      }

      const sessionUser = data?.session?.user || null;
      if (!sessionUser) {
        return { user: null, profile: null };
      }

      let profile = null;
      try {
        const { data: meData } = await authApi.me();
        profile = meData;
      } catch (meErr) {
        if (meErr?.response?.status === 401) {
          await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
          return { user: null, profile: null };
        }
        // Keep the Supabase session user only if the profile API is temporarily unreachable (network/5xx).
        profile = null;
      }

      return { user: sessionUser, profile };
    } catch (err) {
      return rejectWithValue(
        extractErrorMessage(err, 'Failed to restore authentication session.')
      );
    }
  }
);

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async ({ email, password }, { dispatch, rejectWithValue }) => {
    if (!isSupabaseConfigured || !supabase) {
      return rejectWithValue(
        'Supabase authentication is not configured. Check frontend environment variables.'
      );
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        return rejectWithValue(error.message || 'Invalid email or password.');
      }

      const sessionUser = data?.user || data?.session?.user || null;
      if (!sessionUser || !data?.session) {
        return rejectWithValue('Unable to establish an active session.');
      }

      const profile = await dispatch(fetchProfile()).unwrap();
      return { user: sessionUser, profile };
    } catch (err) {
      return rejectWithValue(
        extractErrorMessage(err, 'Invalid email or password. Please try again.')
      );
    }
  }
);

export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async ({ name, email, password }, { dispatch, rejectWithValue }) => {
    if (!isSupabaseConfigured || !supabase) {
      return rejectWithValue(
        'Supabase authentication is not configured. Check frontend environment variables.'
      );
    }

    try {
      const trimmedName = name.trim();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: trimmedName,
          },
        },
      });

      if (error) {
        return rejectWithValue(
          error.message || 'Could not create account. Please try again.'
        );
      }

      const hasSession = Boolean(data?.session && data?.user);
      if (!hasSession) {
        return {
          user: null,
          profile: null,
          requiresEmailConfirmation: true,
        };
      }

      let profile = null;
      try {
        profile = await dispatch(fetchProfile()).unwrap();
      } catch {
        profile = null;
      }

      return {
        user: data.user,
        profile,
        requiresEmailConfirmation: false,
      };
    } catch (err) {
      return rejectWithValue(
        extractErrorMessage(err, 'Could not create account. Please try again.')
      );
    }
  }
);

export const updateUserProfile = createAsyncThunk(
  'auth/updateUserProfile',
  async ({ full_name, phone }, { rejectWithValue }) => {
    try {
      const payload = {};
      if (typeof full_name === 'string' && full_name.trim()) {
        payload.full_name = full_name.trim();
      }
      if (typeof phone === 'string' && phone.trim()) {
        payload.phone = phone.trim();
      }
      const { data } = await authApi.updateMe(payload);
      return data;
    } catch (err) {
      return rejectWithValue(
        extractErrorMessage(err, 'Could not update profile. Please try again.')
      );
    }
  }
);

export const logoutUser = createAsyncThunk(
  'auth/logoutUser',
  async (_, { rejectWithValue }) => {
    if (!isSupabaseConfigured || !supabase) {
      return null;
    }
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        return rejectWithValue(error.message);
      }
      return null;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Failed to sign out.'));
    }
  }
);

const initialState = {
  user: null,
  profile: null,
  initialized: false,
  loading: false,
  profileLoading: false,
  error: null,
  orders: [],
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setSessionUser: (state, action) => {
      const authUser = action.payload || null;
      if (!authUser) {
        state.user = null;
        state.profile = null;
      } else {
        state.user = buildUserState(authUser, state.profile);
      }
      state.initialized = true;
    },
    clearAuth: (state) => {
      state.user = null;
      state.profile = null;
      state.loading = false;
      state.error = null;
      state.initialized = true;
    },
    clearAuthError: (state) => {
      state.error = null;
    },
    addOrder: (state, action) => {
      state.orders.unshift(action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(initializeAuth.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(initializeAuth.fulfilled, (state, action) => {
        state.loading = false;
        state.initialized = true;
        state.profile = action.payload.profile;
        state.user = buildUserState(action.payload.user, action.payload.profile);
      })
      .addCase(initializeAuth.rejected, (state, action) => {
        state.loading = false;
        state.initialized = true;
        state.error = action.payload || 'Session restoration failed.';
      })
      .addCase(fetchProfile.pending, (state) => {
        state.profileLoading = true;
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.profileLoading = false;
        state.profile = action.payload;
        if (state.user) {
          state.user = buildUserState(state.user, action.payload);
        }
      })
      .addCase(fetchProfile.rejected, (state) => {
        state.profileLoading = false;
      })
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.initialized = true;
        state.error = null;
        state.profile = action.payload.profile;
        state.user = buildUserState(action.payload.user, action.payload.profile);
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Sign in failed.';
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.initialized = true;
        state.error = null;
        if (!action.payload.requiresEmailConfirmation && action.payload.user) {
          state.profile = action.payload.profile;
          state.user = buildUserState(action.payload.user, action.payload.profile);
        }
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Registration failed.';
      })
      .addCase(updateUserProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        state.profile = { ...state.profile, ...action.payload };
        if (state.user) {
          state.user = buildUserState(state.user, state.profile);
        }
      })
      .addCase(updateUserProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Profile update failed.';
      })
      .addCase(logoutUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.loading = false;
        state.user = null;
        state.profile = null;
        state.error = null;
      })
      .addCase(logoutUser.rejected, (state) => {
        state.loading = false;
        state.user = null;
        state.profile = null;
      });
  },
});

export const { setSessionUser, clearAuth, clearAuthError, addOrder } =
  authSlice.actions;

export const selectCurrentUser = (state) => state.auth.user;
export const selectUserProfile = (state) => state.auth.profile;
export const selectAuthInitialized = (state) => state.auth.initialized;
export const selectAuthLoading = (state) => state.auth.loading;
export const selectAuthError = (state) => state.auth.error;
export const selectIsAuthenticated = (state) => Boolean(state.auth.user);
export const selectOrders = (state) => state.auth.orders;

export default authSlice.reducer;
