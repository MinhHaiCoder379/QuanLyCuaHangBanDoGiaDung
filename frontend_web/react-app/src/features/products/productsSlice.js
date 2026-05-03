import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchProductsApi } from "../../services/productService";

const initialState = {
  items: [],
  pagination: { page: 1, pageSize: 10, total: 0, totalPages: 1 },
  loading: false,
  error: null,
  filters: { search: "", page: 1, pageSize: 10 },
};

export const fetchProductsThunk = createAsyncThunk("products/fetch", async (params) => {
  console.log("🔵 Redux Thunk: Fetching products with params:", params);
  const result = await fetchProductsApi(params);
  console.log("🔵 Redux Thunk: Got result from API:", result);
  return result;
});

const productsSlice = createSlice({
  name: "products",
  initialState,
  reducers: {
    setFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProductsThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProductsThunk.fulfilled, (state, action) => {
        console.log("✅ Redux: Products fulfilled", action.payload);
        state.loading = false;
        state.items = action.payload.items || [];
        state.pagination = action.payload.pagination || initialState.pagination;
        console.log("✅ Redux: State updated, items count:", state.items.length);
      })
      .addCase(fetchProductsThunk.rejected, (state, action) => {
        console.error("❌ Redux: Products rejected", action.error);
        state.loading = false;
        state.error = action.error.message || "Load products failed";
      });
  },
});

export const { setFilters } = productsSlice.actions;
export default productsSlice.reducer;
