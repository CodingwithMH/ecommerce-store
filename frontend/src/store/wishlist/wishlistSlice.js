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

// Config helper for authenticated routes (All wishlist endpoints require fetchUser)
const getAuthConfig = () => {
  const token = localStorage.getItem("token");
  return {
    headers: { Authorization: `Bearer ${token}` },
  };
};

// --- Async Thunks ---

export const fetchWishlist = createAsyncThunk(
  "wishlist/fetchWishlist",
  async (_, thunkAPI) => {
    try {
      const response = await axios.get(`${BASE_URI}/api/wishlist`, getAuthConfig());
      return response.data; // Expected { success: true, wishlist: [...] }
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to load wishlist"));
    }
  }
);

export const addToWishlist = createAsyncThunk(
  "wishlist/addToWishlist",
  async (productId, thunkAPI) => {
    try {
      const response = await axios.post(`${BASE_URI}/api/wishlist/${productId}`, {}, getAuthConfig());
      toast.success("Added to wishlist!");
      
      // The backend returns the raw wishlist record: { user_id, product_id, added_at }.
      // If your UI needs the full product object instantly (title, slug, etc.), 
      // you can fetch the updated list or pass the product object to action.meta.arg.
      return response.data; // Expected { success: true, message, wishlist }
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to add item to wishlist");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const removeFromWishlist = createAsyncThunk(
  "wishlist/removeFromWishlist",
  async (productId, thunkAPI) => {
    try {
      await axios.delete(`${BASE_URI}/api/wishlist/${productId}`, getAuthConfig());
      toast.success("Removed from wishlist.");
      return productId; // Return the product ID to filter it out from state
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to remove item from wishlist");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

// --- Slice Definition ---

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState: {
    wishlistItems: [], // Populated via fetchWishlist with joined product details
    loading: false,
    error: null,
  },
  reducers: {
    clearWishlistError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Wishlist Success
      .addCase(fetchWishlist.fulfilled, (state, action) => {
        state.loading = false;
        state.wishlistItems = action.payload.wishlist || [];
      })

      // Add To Wishlist Success
      .addCase(addToWishlist.fulfilled, (state, action) => {
        state.loading = false;
        
        // Check if item already exists locally before pushing to prevent visual duplicates
        const exists = state.wishlistItems.some(
          (item) => item.product_id === action.payload.wishlist.product_id
        );
        if (!exists) {
          // Unshift to place it at the top, matching backend's `ORDER BY added_at DESC`
          state.wishlistItems.unshift(action.payload.wishlist);
        }
      })

      // Remove From Wishlist Success
      .addCase(removeFromWishlist.fulfilled, (state, action) => {
        state.loading = false;
        // Filters item out based on the returned productId string/number
        state.wishlistItems = state.wishlistItems.filter(
          (item) => item.product_id !== action.payload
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

export const { clearWishlistError } = wishlistSlice.actions;
export default wishlistSlice.reducer;