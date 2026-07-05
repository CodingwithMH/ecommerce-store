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

// Config helper for authenticated requests (all vendor routes are protected admin routes)
const getAuthConfig = () => {
  const token = localStorage.getItem("token");
  return {
    headers: { Authorization: `Bearer ${token}` },
  };
};

// --- Async Thunks ---

export const fetchVendors = createAsyncThunk(
  "vendors/fetchAll",
  async (_, thunkAPI) => {
    try {
      const response = await axios.get(`${BASE_URI}/api/vendors`, getAuthConfig());
      return response.data; // Expected { vendors: [...] }
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to load vendors"));
    }
  }
);

export const fetchVendorById = createAsyncThunk(
  "vendors/fetchById",
  async (id, thunkAPI) => {
    try {
      const response = await axios.get(`${BASE_URI}/api/vendors/${id}`, getAuthConfig());
      return response.data; // Expected { vendor: { ... } }
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Vendor not found"));
    }
  }
);

export const createVendor = createAsyncThunk(
  "vendors/create",
  async (vendorData, thunkAPI) => {
    try {
      const response = await axios.post(
        `${BASE_URI}/api/vendors`,
        vendorData,
        getAuthConfig()
      );
      toast.success("Vendor created successfully!");
      return response.data; // Expected { message, vendor }
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to create vendor");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const updateVendor = createAsyncThunk(
  "vendors/update",
  async ({ id, vendorData }, thunkAPI) => {
    try {
      const response = await axios.put(
        `${BASE_URI}/api/vendors/${id}`,
        vendorData,
        getAuthConfig()
      );
      toast.success("Vendor updated successfully!");
      return response.data; // Expected { message, vendor }
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to update vendor");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const deleteVendor = createAsyncThunk(
  "vendors/delete",
  async (id, thunkAPI) => {
    try {
      await axios.delete(`${BASE_URI}/api/vendors/${id}`, getAuthConfig());
      toast.success("Vendor deleted successfully!");
      return id;
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to delete vendor");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

// --- Slice Definition ---

const vendorSlice = createSlice({
  name: "vendors",
  initialState: {
    vendors: [],          // Admin dashboard array listing all vendors
    selectedVendor: null,  // Focused single vendor object details
    loading: false,
    error: null,
  },
  reducers: {
    clearVendorError: (state) => {
      state.error = null;
    },
    clearSelectedVendor: (state) => {
      state.selectedVendor = null;
    },
  },
  extraReducers: (builder) => {
    builder
    
    // Fetch All Vendors Success
    .addCase(fetchVendors.fulfilled, (state, action) => {
        state.loading = false;
        state.vendors = action.payload.vendors || [];
      })

      // Fetch Individual Vendor Success
      .addCase(fetchVendorById.fulfilled, (state, action) => {
          state.loading = false;
        state.selectedVendor = action.payload.vendor || null;
      })
      
      // Create Vendor Success
      .addCase(createVendor.fulfilled, (state, action) => {
        state.loading = false;
        // Placed at front because backend queries sort by created_at DESC
        state.vendors.unshift(action.payload.vendor);
      })

      // Update Vendor Success
      .addCase(updateVendor.fulfilled, (state, action) => {
        state.loading = false;
        const updated = action.payload.vendor;
        
        state.vendors = state.vendors.map((v) =>
          v.id === updated.id ? updated : v
    );
    
        if (state.selectedVendor && state.selectedVendor.id === updated.id) {
            state.selectedVendor = updated;
        }
    })

    // Delete Vendor Success
    .addCase(deleteVendor.fulfilled, (state, action) => {
        state.loading = false;
        state.vendors = state.vendors.filter((v) => v.id !== action.payload);
        
        if (state.selectedVendor && state.selectedVendor.id === action.payload) {
          state.selectedVendor = null;
        }
      })
      // Intercept all pending lifecycle states to trigger load overlays
      .addMatcher(
        (action) => action.type.endsWith("/pending"),
        (state) => {
          state.loading = true;
          state.error = null;
        }
      )
      // Generic failure state handler
      .addMatcher(
        (action) => action.type.endsWith("/rejected"),
        (state, action) => {
          state.loading = false;
          state.error = action.payload;
        }
      );
    },
});

export const { clearVendorError, clearSelectedVendor } = vendorSlice.actions;
export default vendorSlice.reducer;