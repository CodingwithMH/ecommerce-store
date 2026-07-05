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

// Config helper for authenticated admin routes
const getAuthConfig = () => {
  const token = localStorage.getItem("token");
  return {
    headers: { Authorization: `Bearer ${token}` },
  };
};

// --- Async Thunks ---

export const fetchAllCoupons = createAsyncThunk(
  "coupons/fetchAll",
  async (_, thunkAPI) => {
    try {
      const response = await axios.get(`${BASE_URI}/api/coupons`, getAuthConfig());
      return response.data; // Expected { success: true, coupons: [...] }
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to load coupons"));
    }
  }
);

export const fetchCouponByCode = createAsyncThunk(
  "coupons/fetchByCode",
  async (code, thunkAPI) => {
    try {
      const response = await axios.get(`${BASE_URI}/api/coupons/${code}`, getAuthConfig());
      return response.data; // Expected { success: true, coupon: { ... } }
    } catch (error) {
      const errMsg = getErrorMessage(error, "Coupon not found");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const createCoupon = createAsyncThunk(
  "coupons/create",
  async (couponData, thunkAPI) => {
    try {
      const response = await axios.post(`${BASE_URI}/api/coupons`, couponData, getAuthConfig());
      toast.success("Coupon created successfully!");
      return response.data; // Expected { success: true, coupon: { ... } }
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to create coupon");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const updateCoupon = createAsyncThunk(
  "coupons/update",
  async ({ id, couponData }, thunkAPI) => {
    try {
      const response = await axios.put(`${BASE_URI}/api/coupons/${id}`, couponData, getAuthConfig());
      toast.success("Coupon updated successfully!");
      return response.data; // Expected { success: true, coupon: { ... } }
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to update coupon");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const deleteCoupon = createAsyncThunk(
  "coupons/delete",
  async (id, thunkAPI) => {
    try {
      await axios.delete(`${BASE_URI}/api/coupons/${id}`, getAuthConfig());
      toast.success("Coupon removed safely.");
      return id;
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to delete coupon");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

// --- Slice Definition ---

const couponSlice = createSlice({
  name: "coupons",
  initialState: {
    coupons: [],
    selectedCoupon: null,
    loading: false,
    error: null,
  },
  reducers: {
    clearCouponError: (state) => {
      state.error = null;
    },
    clearSelectedCoupon: (state) => {
      state.selectedCoupon = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Collections Success
      .addCase(fetchAllCoupons.fulfilled, (state, action) => {
        state.loading = false;
        state.coupons = action.payload.coupons || [];
      })

      // Fetch Single Coupon Success
      .addCase(fetchCouponByCode.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedCoupon = action.payload.coupon || null;
      })

      // Create Coupon Success
      .addCase(createCoupon.fulfilled, (state, action) => {
        state.loading = false;
        // Pushed to the front since the backend query fetches via `created_at DESC`
        state.coupons.unshift(action.payload.coupon);
      })

      // Update Coupon Success
      .addCase(updateCoupon.fulfilled, (state, action) => {
        state.loading = false;
        const updated = action.payload.coupon;
        state.coupons = state.coupons.map((c) => (c.id === updated.id ? updated : c));
        
        if (state.selectedCoupon && state.selectedCoupon.id === updated.id) {
          state.selectedCoupon = updated;
        }
      })

      // Delete Coupon Success
      .addCase(deleteCoupon.fulfilled, (state, action) => {
        state.loading = false;
        state.coupons = state.coupons.filter((c) => c.id !== action.payload);
        
        if (state.selectedCoupon && state.selectedCoupon.id === action.payload) {
          state.selectedCoupon = null;
        }
      })

      // --- Matchers evaluated sequentially after individual addCase hooks ---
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

export const { clearCouponError, clearSelectedCoupon } = couponSlice.actions;
export default couponSlice.reducer;