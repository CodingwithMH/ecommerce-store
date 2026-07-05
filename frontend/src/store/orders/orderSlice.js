import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import { toast } from "react-toastify";

const BASE_URI = import.meta.env.VITE_BACKEND_URI;

// Helper to extract clean error messages from API responses
const getErrorMessage = (error, defaultMsg) => {
  return (
    error.response?.data?.message ||
    error.response?.data?.msg ||
    error.response?.data?.error ||
    defaultMsg
  );
};

// Config helper for authenticated requests
const getAuthConfig = () => {
  const token = localStorage.getItem("token");
  return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
};

// --- Async Thunks ---

export const placeOrder = createAsyncThunk(
  "orders/placeOrder",
  async (orderPayload, thunkAPI) => {
    try {
      // Uses optionalAuth route: will send token headers dynamically if present
      const response = await axios.post(`${BASE_URI}/api/orders`, orderPayload, getAuthConfig());
      toast.success("Order placed successfully!");
      return response.data;
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to place order");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const fetchMyOrders = createAsyncThunk(
  "orders/fetchMyOrders",
  async (_, thunkAPI) => {
    try {
      const response = await axios.get(`${BASE_URI}/api/orders/my-orders`, getAuthConfig());
      return response.data; // Expected { orders: [...] }
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to fetch your orders"));
    }
  }
);

export const fetchGuestOrder = createAsyncThunk(
  "orders/fetchGuestOrder",
  async (guestOrderId, thunkAPI) => {
    try {
      const response = await axios.get(`${BASE_URI}/api/orders/guest/${guestOrderId}`);
      return response.data; // Expected { order: { ... }, items: [...] }
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Guest order not found"));
    }
  }
);

export const fetchAllOrders = createAsyncThunk(
  "orders/fetchAllOrders",
  async (queryParams, thunkAPI) => {
    try {
      // queryParams: { status }
      const response = await axios.get(`${BASE_URI}/api/orders`, {
        ...getAuthConfig(),
        params: queryParams,
      });
      return response.data; // Expected { orders: [...] }
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to fetch system orders"));
    }
  }
);

export const fetchOrderById = createAsyncThunk(
  "orders/fetchById",
  async (id, thunkAPI) => {
    try {
      const response = await axios.get(`${BASE_URI}/api/orders/${id}`, getAuthConfig());
      return response.data; // Expected { order: { ... }, items: [...] }
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Order details not available"));
    }
  }
);

export const updateOrderStatus = createAsyncThunk(
  "orders/updateStatus",
  async ({ id, status }, thunkAPI) => {
    try {
      const response = await axios.put(`${BASE_URI}/api/orders/${id}/status`, { status }, getAuthConfig());
      toast.success(`Order marked as ${status}`);
      return response.data; // Expected { order: { ... } }
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to update order status");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const cancelOrder = createAsyncThunk(
  "orders/cancelOrder",
  async (id, thunkAPI) => {
    try {
      const response = await axios.put(`${BASE_URI}/api/orders/${id}/cancel`, {}, getAuthConfig());
      toast.success("Order cancelled safely.");
      return response.data; // Expected { order: { ... } }
    } catch (error) {
      const errMsg = getErrorMessage(error, "Cancellation request rejected");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

// --- Slice Definition ---

const orderSlice = createSlice({
  name: "orders",
  initialState: {
    ordersList: [],        // Holds standard order query array results (Admin or personal tracking)
    currentOrder: null,     // Focused inspection order wrapper
    currentOrderItems: [],// Line item references loaded during inspection 
    loading: false,
    error: null,
  },
  reducers: {
    clearOrderError: (state) => {
      state.error = null;
    },
    clearCurrentOrder: (state) => {
      state.currentOrder = null;
      state.currentOrderItems = [];
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetching Orders Lists Success
      .addCase(fetchMyOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.ordersList = action.payload.orders || [];
      })
      .addCase(fetchAllOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.ordersList = action.payload.orders || [];
      })

      // Fetch Single Order Hydrations (Guest or Authenticated detailed views)
      .addCase(fetchOrderById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentOrder = action.payload.order || null;
        state.currentOrderItems = action.payload.items || [];
      })
      .addCase(fetchGuestOrder.fulfilled, (state, action) => {
        state.loading = false;
        state.currentOrder = action.payload.order || null;
        state.currentOrderItems = action.payload.items || [];
      })

      // Mutation Success Interactions
      .addCase(placeOrder.fulfilled, (state, action) => {
        state.loading = false;
        state.currentOrder = action.payload.order;
        state.ordersList.unshift(action.payload.order);
      })
      .addCase(updateOrderStatus.fulfilled, (state, action) => {
        state.loading = false;
        const updated = action.payload.order;
        state.ordersList = state.ordersList.map((o) => (o.id === updated.id ? updated : o));
        if (state.currentOrder && state.currentOrder.id === updated.id) {
          state.currentOrder = updated;
        }
      })
      .addCase(cancelOrder.fulfilled, (state, action) => {
        state.loading = false;
        const updated = action.payload.order;
        state.ordersList = state.ordersList.map((o) => (o.id === updated.id ? updated : o));
        if (state.currentOrder && state.currentOrder.id === updated.id) {
          state.currentOrder = updated;
        }
      })

      // --- Dynamic AddMatchers Appended Sequentially Here ---
      .addMatcher(
        (action) => action.type.endsWith("/pending"),
        (state) => {
          state.loading = true;
          state.error = null;
        }
      )
      .addMatcher(
        (action) => action.type.endsWith("/rejected"),
        (state, action) => {
          state.loading = false;
          state.error = action.payload;
        }
      );
  },
});

export const { clearOrderError, clearCurrentOrder } = orderSlice.actions;
export default orderSlice.reducer;