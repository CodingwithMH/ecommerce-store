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

// Config helper for authenticated routes
const getAuthConfig = () => {
  const token = localStorage.getItem("token");
  return {
    headers: { Authorization: `Bearer ${token}` },
  };
};

// --- Async Thunks ---

// User action: Submit a return request for a specific order item
export const requestReturn = createAsyncThunk(
  "returns/requestReturn",
  async ({ orderItemId, reason }, thunkAPI) => {
    try {
      const response = await axios.post(
        `${BASE_URI}/api/returns`,
        { order_item_id: orderItemId, reason },
        getAuthConfig()
      );
      toast.success("Return request submitted successfully!");
      return response.data; // Expected { return: { ... } }
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to submit return request");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

// User action: Fetch user's own returns
export const fetchMyReturns = createAsyncThunk(
  "returns/fetchMyReturns",
  async (_, thunkAPI) => {
    try {
      const response = await axios.get(`${BASE_URI}/api/returns/my-returns`, getAuthConfig());
      return response.data; // Expected { returns: [...] }
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to load your returns"));
    }
  }
);

// Admin action: Fetch all system return requests (supports status filter)
export const fetchAllReturnsAdmin = createAsyncThunk(
  "returns/fetchAllAdmin",
  async (queryParams, thunkAPI) => {
    try {
      // queryParams: { status }
      const response = await axios.get(`${BASE_URI}/api/returns`, {
        ...getAuthConfig(),
        params: queryParams,
      });
      return response.data; // Expected { returns: [...] }
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to load return dashboard data"));
    }
  }
);

// Admin action: Update return processing status and add administration notes
export const updateReturnStatus = createAsyncThunk(
  "returns/updateStatus",
  async ({ id, status, adminNotes }, thunkAPI) => {
    try {
      const response = await axios.put(
        `${BASE_URI}/api/returns/${id}/status`,
        { status, admin_notes: adminNotes },
        getAuthConfig()
      );
      toast.success(`Return request updated to: ${status}`);
      return response.data; // Expected { return: { ... } }
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to update return state");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

// --- Slice Definition ---

const returnSlice = createSlice({
  name: "returns",
  initialState: {
    returnsList: [],       // Array managing current query records (User list or Admin view)
    loading: false,
    error: null,
  },
  reducers: {
    clearReturnError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Collections Success
      .addCase(fetchMyReturns.fulfilled, (state, action) => {
        state.loading = false;
        state.returnsList = action.payload.returns || [];
      })
      .addCase(fetchAllReturnsAdmin.fulfilled, (state, action) => {
        state.loading = false;
        state.returnsList = action.payload.returns || [];
      })

      // Creation Mutation Success
      .addCase(requestReturn.fulfilled, (state, action) => {
        state.loading = false;
        // Prepend to front to mirror requested_at DESC database order
        state.returnsList.unshift(action.payload.return);
      })

      // State Modification Success 
      .addCase(updateReturnStatus.fulfilled, (state, action) => {
        state.loading = false;
        const updated = action.payload.return;
        
        // Maps the updated return item back into active lists safely
        state.returnsList = state.returnsList.map((item) =>
          item.id === updated.id ? { ...item, ...updated } : item
        );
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

export const { clearReturnError } = returnSlice.actions;
export default returnSlice.reducer;