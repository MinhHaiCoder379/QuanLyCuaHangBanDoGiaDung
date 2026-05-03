import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { cancelOrderApi, createOrderApi, fetchMyOrdersApi } from "../../services/orderService";

const initialState = {
  items: [],
  pagination: { page: 1, pageSize: 10, total: 0, totalPages: 1 },
  loading: false,
  error: null,
};

export const fetchOrdersThunk = createAsyncThunk("orders/fetch", async (params = {}) => {
  return fetchMyOrdersApi(params);
});

export const createOrderThunk = createAsyncThunk("orders/create", async (payload) => {
  return createOrderApi(payload);
});

export const cancelOrderThunk = createAsyncThunk("orders/cancel", async (orderId) => {
  await cancelOrderApi(orderId);
  return orderId;
});

const ordersSlice = createSlice({
  name: "orders",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrdersThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOrdersThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items || [];
        state.pagination = action.payload.pagination || initialState.pagination;
      })
      .addCase(fetchOrdersThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Load orders failed";
      })
      .addCase(cancelOrderThunk.fulfilled, (state, action) => {
        const order = state.items.find((i) => i.OrderId === action.payload);
        if (order) order.Status = "Đã hủy";
      });
  },
});

export default ordersSlice.reducer;
