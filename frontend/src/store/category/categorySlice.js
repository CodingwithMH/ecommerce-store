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
  return {
    headers: { Authorization: `Bearer ${token}` },
  };
};

// --- Async Thunks ---

export const fetchCategories = createAsyncThunk(
  "categories/fetchAll",
  async (_, thunkAPI) => {
    try {
      const response = await axios.get(`${BASE_URI}/api/category`);
      return response.data; // Expected { categories: [...] }
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to load categories"));
    }
  }
);

export const fetchCategoryById = createAsyncThunk(
  "categories/fetchById",
  async (id, thunkAPI) => {
    try {
      const response = await axios.get(`${BASE_URI}/api/category/${id}`);
      return response.data; // Expected { category: { ... } }
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Category not found"));
    }
  }
);

export const createCategory = createAsyncThunk(
  "categories/create",
  async (categoryData, thunkAPI) => {
    try {
      const response = await axios.post(
        `${BASE_URI}/api/category`,
        categoryData,
        getAuthConfig()
      );
      toast.success("Category created successfully!");
      return response.data; // Expected { message, category }
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to create category");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const updateCategory = createAsyncThunk(
  "categories/update",
  async ({ id, categoryData }, thunkAPI) => {
    try {
      const response = await axios.put(
        `${BASE_URI}/api/category/${id}`,
        categoryData,
        getAuthConfig()
      );
      toast.success("Category updated successfully!");
      return response.data; // Expected { message, category }
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to update category");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const deleteCategory = createAsyncThunk(
  "categories/delete",
  async (id, thunkAPI) => {
    try {
      await axios.delete(`${BASE_URI}/api/category/${id}`, getAuthConfig());
      toast.success("Category deleted successfully!");
      return id;
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to delete category");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

// --- Slice Definition ---

const categorySlice = createSlice({
  name: "categories",
  initialState: {
    categories: [],          // Full listing of categories
    selectedCategory: null,  // Single focus category item
    loading: false,
    error: null,
  },
  reducers: {
    clearCategoryError: (state) => {
      state.error = null;
    },
    clearSelectedCategory: (state) => {
      state.selectedCategory = null;
    },
  },
  extraReducers: (builder) => {
    builder
    
    // Fetch All Categories Success
    .addCase(fetchCategories.fulfilled, (state, action) => {
        state.loading = false;
        state.categories = action.payload.categories || [];
      })
      
      // Fetch Individual Category Success
      .addCase(fetchCategoryById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedCategory = action.payload.category || null;
      })

      // Admin Management Success Mutations
      .addCase(createCategory.fulfilled, (state, action) => {
        state.loading = false;
        state.categories.push(action.payload.category);
        // Resort alphabetically instantly in frontend state after insertion
        state.categories.sort((a, b) => a.name.localeCompare(b.name));
      })
      .addCase(updateCategory.fulfilled, (state, action) => {
        state.loading = false;
        const updated = action.payload.category;
        
        state.categories = state.categories.map((cat) =>
          cat.id === updated.id ? updated : cat
        );
        state.categories.sort((a, b) => a.name.localeCompare(b.name));

        if (state.selectedCategory && state.selectedCategory.id === updated.id) {
          state.selectedCategory = updated;
        }
      })
      .addCase(deleteCategory.fulfilled, (state, action) => {
        state.loading = false;
        state.categories = state.categories.filter((cat) => cat.id !== action.payload);
        
        if (state.selectedCategory && state.selectedCategory.id === action.payload) {
          state.selectedCategory = null;
        }
    })
    // Intercept all starting actions to show loading indicators
    .addMatcher(
      (action) => action.type.endsWith("/pending"),
      (state) => {
        state.loading = true;
        state.error = null;
      }
    )
    // Catch any generic slice failure scenarios
    .addMatcher(
      (action) => action.type.endsWith("/rejected"),
      (state, action) => {
        state.loading = false;
        state.error = action.payload;
      }
    );
  },
});

export const { clearCategoryError, clearSelectedCategory } = categorySlice.actions;
export default categorySlice.reducer;