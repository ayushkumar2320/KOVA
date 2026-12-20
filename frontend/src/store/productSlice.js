import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { categoryApi, productApi } from '../services/api';
import { adaptProduct } from '../utils/productAdapter';

function extractError(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  if (typeof err?.message === 'string' && err.message.trim()) return err.message;
  return fallback;
}

export const fetchCategories = createAsyncThunk(
  'products/fetchCategories',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await categoryApi.list();
      return Array.isArray(data) ? data : [];
    } catch (err) {
      return rejectWithValue(extractError(err, 'Failed to load categories.'));
    }
  }
);

export const fetchFeaturedProducts = createAsyncThunk(
  'products/fetchFeaturedProducts',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await productApi.list({
        sort: 'newest',
        page: 1,
        page_size: 12,
      });
      const items = Array.isArray(data?.items)
        ? data.items.map(adaptProduct).filter(Boolean)
        : [];
      return items;
    } catch (err) {
      return rejectWithValue(extractError(err, 'Failed to load products.'));
    }
  }
);

export const fetchCatalogProducts = createAsyncThunk(
  'products/fetchCatalogProducts',
  async (params = {}, { rejectWithValue }) => {
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(
          ([, v]) => v !== undefined && v !== null && v !== ''
        )
      );
      const { data } = await productApi.list(cleanParams);
      const items = Array.isArray(data?.items)
        ? data.items.map(adaptProduct).filter(Boolean)
        : [];
      return {
        items,
        total: Number(data?.total ?? items.length),
        page: Number(data?.page ?? cleanParams.page ?? 1),
        pageSize: Number(data?.page_size ?? cleanParams.page_size ?? 12),
        totalPages: Number(data?.total_pages ?? 1),
      };
    } catch (err) {
      return rejectWithValue(
        extractError(err, 'Failed to load catalog products.')
      );
    }
  }
);

export const fetchProductBySlug = createAsyncThunk(
  'products/fetchProductBySlug',
  async (slug, { rejectWithValue }) => {
    try {
      const { data } = await productApi.getBySlug(slug);
      return adaptProduct(data);
    } catch (err) {
      return rejectWithValue({
        message: extractError(err, 'Failed to load product details.'),
        status: err?.response?.status ?? null,
      });
    }
  }
);

export const searchProducts = createAsyncThunk(
  'products/searchProducts',
  async (query, { rejectWithValue }) => {
    try {
      const trimmed = String(query || '').trim();
      const params = {
        page: 1,
        page_size: 8,
        sort: 'newest',
      };
      if (trimmed) {
        params.search = trimmed;
      }
      const { data } = await productApi.list(params);
      const items = Array.isArray(data?.items)
        ? data.items.map(adaptProduct).filter(Boolean)
        : [];
      return {
        items,
        total: Number(data?.total ?? items.length),
        query: trimmed,
      };
    } catch (err) {
      return rejectWithValue(extractError(err, 'Search request failed.'));
    }
  }
);

const initialState = {
  categories: [],
  categoriesLoading: false,
  categoriesError: null,

  homeProducts: [],
  homeLoading: false,
  homeError: null,

  catalogItems: [],
  catalogTotal: 0,
  catalogPage: 1,
  catalogPageSize: 12,
  catalogTotalPages: 1,
  catalogLoading: false,
  catalogError: null,

  currentProduct: null,
  detailLoading: false,
  detailError: null,
  detailNotFound: false,

  searchResults: [],
  searchTotal: 0,
  searchLoading: false,
  searchError: null,
};

const productSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {
    clearCurrentProduct: (state) => {
      state.currentProduct = null;
      state.detailError = null;
      state.detailNotFound = false;
    },
  },
  extraReducers: (builder) => {
    builder
      // Categories
      .addCase(fetchCategories.pending, (state) => {
        state.categoriesLoading = true;
        state.categoriesError = null;
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.categoriesLoading = false;
        state.categories = action.payload;
      })
      .addCase(fetchCategories.rejected, (state, action) => {
        state.categoriesLoading = false;
        state.categoriesError = action.payload || 'Failed to load categories.';
      })
      // Home / Featured
      .addCase(fetchFeaturedProducts.pending, (state) => {
        state.homeLoading = true;
        state.homeError = null;
      })
      .addCase(fetchFeaturedProducts.fulfilled, (state, action) => {
        state.homeLoading = false;
        state.homeProducts = action.payload;
      })
      .addCase(fetchFeaturedProducts.rejected, (state, action) => {
        state.homeLoading = false;
        state.homeError = action.payload || 'Failed to load products.';
      })
      // Catalog
      .addCase(fetchCatalogProducts.pending, (state) => {
        state.catalogLoading = true;
        state.catalogError = null;
      })
      .addCase(fetchCatalogProducts.fulfilled, (state, action) => {
        state.catalogLoading = false;
        state.catalogItems = action.payload.items;
        state.catalogTotal = action.payload.total;
        state.catalogPage = action.payload.page;
        state.catalogPageSize = action.payload.pageSize;
        state.catalogTotalPages = action.payload.totalPages;
      })
      .addCase(fetchCatalogProducts.rejected, (state, action) => {
        state.catalogLoading = false;
        state.catalogError = action.payload || 'Failed to load catalog.';
      })
      // Product Detail
      .addCase(fetchProductBySlug.pending, (state) => {
        state.detailLoading = true;
        state.detailError = null;
        state.detailNotFound = false;
      })
      .addCase(fetchProductBySlug.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.currentProduct = action.payload;
      })
      .addCase(fetchProductBySlug.rejected, (state, action) => {
        state.detailLoading = false;
        state.currentProduct = null;
        const status = action.payload?.status;
        state.detailNotFound = status === 404;
        state.detailError =
          action.payload?.message || 'Failed to load product details.';
      })
      // Search
      .addCase(searchProducts.pending, (state) => {
        state.searchLoading = true;
        state.searchError = null;
      })
      .addCase(searchProducts.fulfilled, (state, action) => {
        state.searchLoading = false;
        state.searchResults = action.payload.items;
        state.searchTotal = action.payload.total;
      })
      .addCase(searchProducts.rejected, (state, action) => {
        state.searchLoading = false;
        state.searchError = action.payload || 'Search failed.';
      });
  },
});

export const { clearCurrentProduct } = productSlice.actions;

export const selectCategories = (state) => state.products.categories;
export const selectHomeProducts = (state) => state.products.homeProducts;
export const selectHomeLoading = (state) => state.products.homeLoading;
export const selectHomeError = (state) => state.products.homeError;

export const selectCatalogItems = (state) => state.products.catalogItems;
export const selectCatalogTotal = (state) => state.products.catalogTotal;
export const selectCatalogPage = (state) => state.products.catalogPage;
export const selectCatalogTotalPages = (state) => state.products.catalogTotalPages;
export const selectCatalogLoading = (state) => state.products.catalogLoading;
export const selectCatalogError = (state) => state.products.catalogError;

export const selectCurrentProduct = (state) => state.products.currentProduct;
export const selectDetailLoading = (state) => state.products.detailLoading;
export const selectDetailError = (state) => state.products.detailError;
export const selectDetailNotFound = (state) => state.products.detailNotFound;

export const selectSearchResults = (state) => state.products.searchResults;
export const selectSearchTotal = (state) => state.products.searchTotal;
export const selectSearchLoading = (state) => state.products.searchLoading;
export const selectSearchError = (state) => state.products.searchError;

export default productSlice.reducer;
