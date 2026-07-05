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

// Config helper for authenticated routes (User & Admin actions)
const getAuthConfig = () => {
  const token = localStorage.getItem("token");
  return {
    headers: { Authorization: `Bearer ${token}` },
  };
};

// --- Async Thunks ---

// Public action: Fetch approved reviews for a single product page
export const fetchProductReviews = createAsyncThunk(
  "reviews/fetchProductReviews",
  async (productId, thunkAPI) => {
    try {
      const response = await axios.get(`${BASE_URI}/api/reviews/product/${productId}`);
      return response.data; // Expected { reviews: [...] }
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to load product reviews"));
    }
  }
);

// User action: Submit a new product review with optional photo URLs
export const createReview = createAsyncThunk(
  "reviews/create",
  async (reviewPayload, thunkAPI) => {
    try {
      // reviewPayload: { order_item_id, rating, description, images: [url, ...] }
      const response = await axios.post(`${BASE_URI}/api/reviews`, reviewPayload, getAuthConfig());
      toast.success("Review submitted successfully! It is pending approval.");
      return response.data; // Expected { review: { ... } }
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to submit review");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

// User action: Modify a previous review (Resets backend approval status to FALSE)
export const updateReview = createAsyncThunk(
  "reviews/update",
  async ({ id, rating, description }, thunkAPI) => {
    try {
      const response = await axios.put(`${BASE_URI}/api/reviews/${id}`, { rating, description }, getAuthConfig());
      toast.info("Review updated and sent back for moderation.");
      return response.data; // Expected { review: { ... } }
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to update review");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

// User action: Remove review completely from backend
export const deleteReview = createAsyncThunk(
  "reviews/delete",
  async (id, thunkAPI) => {
    try {
      await axios.delete(`${BASE_URI}/api/reviews/${id}`, getAuthConfig());
      toast.success("Review deleted successfully.");
      return id;
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to remove review");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

// Admin action: Fetch complete review list or filtered view by parameter flag
export const fetchAllReviewsAdmin = createAsyncThunk(
  "reviews/fetchAllAdmin",
  async (queryParams, thunkAPI) => {
    try {
      // queryParams: { approved: 'true' | 'false' } or undefined
      const response = await axios.get(`${BASE_URI}/api/reviews`, {
        ...getAuthConfig(),
        params: queryParams,
      });
      return response.data; // Expected { reviews: [...] }
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to load admin review dashboard"));
    }
  }
);

// Admin action: Moderate and approve a public display review
export const approveReview = createAsyncThunk(
  "reviews/approve",
  async (id, thunkAPI) => {
    try {
      const response = await axios.put(`${BASE_URI}/api/reviews/${id}/approve`, {}, getAuthConfig());
      toast.success("Review approved for storefront display.");
      return response.data; // Expected { review: { ... } }
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to approve review");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

// --- Slice Definition ---

const reviewSlice = createSlice({
  name: "reviews",
  initialState: {
    reviewsList: [], // Holds current query arrays (Public product page array or Admin overview array)
    loading: false,
    error: null,
  },
  reducers: {
    clearReviewError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Target Arrays Success
      .addCase(fetchProductReviews.fulfilled, (state, action) => {
        state.loading = false;
        state.reviewsList = action.payload.reviews || [];
      })
      .addCase(fetchAllReviewsAdmin.fulfilled, (state, action) => {
        state.loading = false;
        state.reviewsList = action.payload.reviews || [];
      })

      // Creation Mutation Success
      .addCase(createReview.fulfilled, (state, action) => {
        state.loading = false;
        // Prepend to top to match database sorting by created_at DESC
        state.reviewsList.unshift(action.payload.review);
      })

      // Update Review Success
      .addCase(updateReview.fulfilled, (state, action) => {
        state.loading = false;
        const updated = action.payload.review;
        
        // If viewing as an admin, keep and update it; if a customer updates it on a product page, 
        // it turns unapproved (approved=false) and must be filtered out of the display array.
        if (updated.approved === false) {
          state.reviewsList = state.reviewsList.filter((r) => r.id !== updated.id);
        } else {
          state.reviewsList = state.reviewsList.map((r) => (r.id === updated.id ? updated : r));
        }
      })

      // Admin Review Verification Success
      .addCase(approveReview.fulfilled, (state, action) => {
        state.loading = false;
        const updated = action.payload.review;
        state.reviewsList = state.reviewsList.map((r) => (r.id === updated.id ? updated : r));
      })

      // Removal Success Interaction
      .addCase(deleteReview.fulfilled, (state, action) => {
        state.loading = false;
        state.reviewsList = state.reviewsList.filter((r) => r.id !== action.payload);
      })

      // --- Dynamic Matchers appended sequentially here ---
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

export const { clearReviewError } = reviewSlice.actions;
export default reviewSlice.reducer;