import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import { toast } from "react-toastify";

const BASE_URI = import.meta.env.VITE_BACKEND_URI;

// Helper to extract clean API error messages
const getErrorMessage = (error, defaultMsg) => {
  return (
    error.response?.data?.message ||
    error.response?.data?.msg ||
    error.response?.data?.error ||
    defaultMsg
  );
};

// Config generator for authenticated requests
const getAuthConfig = () => {
  const token = localStorage.getItem("token");
  return {
    headers: { Authorization: `Bearer ${token}` },
  };
};

// --- Async Thunks ---

// 1. Core Products Fetching
export const fetchAllProducts = createAsyncThunk(
  "products/fetchAll",
  async (queryParams, thunkAPI) => {
    try {
      // queryParams: { category, search, page, limit }
      const response = await axios.get(`${BASE_URI}/api/products`, { params: queryParams });
      console.log('fetchallproducts response.data', response.data)
      return response.data; // { products, page, limit }
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to load products"));
    }
  }
);

export const fetchProductById = createAsyncThunk(
  "products/fetchById",
  async (id, thunkAPI) => {
    try {
      const response = await axios.get(`${BASE_URI}/api/products/${id}`);
      return response.data; // { product: { ... } }
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Product not found"));
    }
  }
);

// 2. Admin Management Dashboard
export const fetchAllProductsAdmin = createAsyncThunk(
  "products/fetchAllAdmin",
  async (queryParams, thunkAPI) => {
    try {
      // Route uses router.post("/admin", ...)
      const response = await axios.post(`${BASE_URI}/api/products/admin`, null, {
        ...getAuthConfig(),
        params: queryParams
      });
      console.log('fetchallproductsadmin response.data', response.data)
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Unauthorized view"));
    }
  }
);

export const createProduct = createAsyncThunk(
  "products/create",
  async (productData, thunkAPI) => {
    try {
      const response = await axios.post(`${BASE_URI}/api/products`, productData, getAuthConfig());
      toast.success("Product created safely!");
      return response.data;
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to create product");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const updateProduct = createAsyncThunk(
  "products/update",
  async ({ id, productData }, thunkAPI) => {
    try {
      const response = await axios.put(`${BASE_URI}/api/products/${id}`, productData, getAuthConfig());
      toast.success("Product updated successfully!");
      return response.data;
    } catch (error) {
      const errMsg = getErrorMessage(error, "Update failed");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const deleteProduct = createAsyncThunk(
  "products/delete",
  async (id, thunkAPI) => {
    try {
      await axios.delete(`${BASE_URI}/api/products/${id}`, getAuthConfig());
      toast.success("Product deactivated.");
      return id;
    } catch (error) {
      const errMsg = getErrorMessage(error, "Deactivation failed");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

// 3. Variant Management
export const fetchProductVariants = createAsyncThunk(
  "products/fetchVariants",
  async (productId, thunkAPI) => {
    try {
      const response = await axios.get(`${BASE_URI}/api/products/${productId}/variants`);
      return { productId, variants: response.data.variants };
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to load variants"));
    }
  }
);

export const createVariant = createAsyncThunk(
  "products/createVariant",
  async ({ productId, variantData }, thunkAPI) => {
    try {
      const response = await axios.post(`${BASE_URI}/api/products/${productId}/variants`, variantData, getAuthConfig());
      toast.success("Variant Added!");
      return { productId, variant: response.data.variant };
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to add variant");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const updateVariant = createAsyncThunk(
  "products/updateVariant",
  async ({ productId, variantId, variantData }, thunkAPI) => {
    try {
      const response = await axios.put(`${BASE_URI}/api/products/${productId}/variants/${variantId}`, variantData, getAuthConfig());
      toast.success("Variant Updated!");
      return { productId, variantId, variant: response.data.variant };
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to update variant");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const deleteVariant = createAsyncThunk(
  "products/deleteVariant",
  async ({ productId, variantId }, thunkAPI) => {
    try {
      await axios.delete(`${BASE_URI}/api/products/${productId}/variants/${variantId}`, getAuthConfig());
      toast.success("Variant removed.");
      return { productId, variantId };
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to remove variant");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

// 4. Image Upload & Management
export const addProductImage = createAsyncThunk(
  "products/addImage",
  async ({ productId, imageFormData }, thunkAPI) => {
    try {
      // Must use explicit Multipart/Form-Data header adjustments for files
      const config = getAuthConfig();
      config.headers["Content-Type"] = "multipart/form-data";

      const response = await axios.post(`${BASE_URI}/api/products/${productId}/images`, imageFormData, config);
      toast.success("Image uploaded successfully!");
      return { productId, image: response.data.image };
    } catch (error) {
      const errMsg = getErrorMessage(error, "Image upload failed");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const deleteProductImage = createAsyncThunk(
  "products/deleteImage",
  async ({ productId, imageId }, thunkAPI) => {
    try {
      await axios.delete(`${BASE_URI}/api/products/${productId}/images/${imageId}`, getAuthConfig());
      toast.success("Image removed.");
      return { productId, imageId };
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to remove image");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

// --- Missing Async Thunks Added ---

export const fetchProductImages = createAsyncThunk(
  "products/fetchImages",
  async (productId, thunkAPI) => {
    try {
      const response = await axios.get(`${BASE_URI}/api/products/${productId}/images`);
      return { productId, images: response.data.images };
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to load images"));
    }
  }
);

export const assignCategoryToProduct = createAsyncThunk(
  "products/assignCategory",
  async ({ productId, categoryId }, thunkAPI) => {
    console.log('categoryId', categoryId)
    try {
      // Endpoint expects { category_id } in req.body
      await axios.post(
        `${BASE_URI}/api/products/${productId}/categories`, 
        { category_id: categoryId }, 
        getAuthConfig()
      );
      toast.success("Category linked successfully!");
      return { productId, categoryId };
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to assign category");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const deleteProductCategory = createAsyncThunk(
  "products/deleteCategory",
  async ({ productId, categoryId }, thunkAPI) => {
    try {
      await axios.delete(
        `${BASE_URI}/api/products/${productId}/categories/${categoryId}`, 
        getAuthConfig()
      );
      toast.success("Category removed from product.");
      return { productId, categoryId };
    } catch (error) {
      const errMsg = getErrorMessage(error, "Failed to remove category");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

// --- Slice Definition ---

const productSlice = createSlice({
  name: "products",
  initialState: {
    products: [],          // Active consumer market view listings
    adminProducts: [],     // Unfiltered backend administration grid records
    selectedProduct: null, // Detailed object view hydration including variants array and image maps
    page: 1,
    limit: 20,
    loading: false,
    error: null,
  },
  reducers: {
    clearProductError: (state) => {
      state.error = null;
    },
    clearSelectedProduct: (state) => {
      state.selectedProduct = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // General handling patterns for cleaner files
      
      // Catalog Listing Collections
      .addCase(fetchAllProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.products = action.payload.products;
        state.page = action.payload.page;
        state.limit = action.payload.limit;
      })
      .addCase(fetchAllProductsAdmin.fulfilled, (state, action) => {
        state.loading = false;
        state.adminProducts = action.payload.products;
        state.page = action.payload.page;
        state.limit = action.payload.limit;
      })
      .addCase(fetchProductById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedProduct = action.payload.product;
      })
      
      // Admin CRUD mutations
      .addCase(createProduct.fulfilled, (state, action) => {
        state.loading = false;
        state.adminProducts.unshift(action.payload.product);
      })
      .addCase(updateProduct.fulfilled, (state, action) => {
        state.loading = false;
        const updated = action.payload.product;
        state.adminProducts = state.adminProducts.map((p) => (p.id === updated.id ? updated : p));
        if (state.selectedProduct && state.selectedProduct.id === updated.id) {
          state.selectedProduct = { ...state.selectedProduct, ...updated };
        }
      })
      .addCase(deleteProduct.fulfilled, (state, action) => {
        state.loading = false;
        // The API flips is_active to false instead of removing row completely
        state.adminProducts = state.adminProducts.map((p) =>
          p.id === action.payload ? { ...p, is_active: false } : p
        );
        state.products = state.products.filter((p) => p.id !== action.payload);
      })

      // Live Variants Sub-State Tracking updates
      .addCase(fetchProductVariants.fulfilled, (state, action) => {
        state.loading = false;
        if (state.selectedProduct && state.selectedProduct.id === action.payload.productId) {
          state.selectedProduct.variants = action.payload.variants;
        }
      })
      .addCase(createVariant.fulfilled, (state, action) => {
        state.loading = false;
        if (state.selectedProduct && state.selectedProduct.id === action.payload.productId) {
          state.selectedProduct.variants.push(action.payload.variant);
        }
      })
      .addCase(updateVariant.fulfilled, (state, action) => {
        state.loading = false;
        if (state.selectedProduct && state.selectedProduct.id === action.payload.productId) {
          state.selectedProduct.variants = state.selectedProduct.variants.map((v) =>
            v.id === action.payload.variantId ? action.payload.variant : v
          );
        }
      })
      .addCase(deleteVariant.fulfilled, (state, action) => {
        state.loading = false;
        if (state.selectedProduct && state.selectedProduct.id === action.payload.productId) {
          state.selectedProduct.variants = state.selectedProduct.variants.filter(
            (v) => v.id !== action.payload.variantId
          );
        }
      })

      // Image Handling Hydrations
      .addCase(addProductImage.fulfilled, (state, action) => {
        state.loading = false;
        if (state.selectedProduct && state.selectedProduct.id === action.payload.productId) {
          state.selectedProduct.images.push(action.payload.image);
        }
      })
      // Image Handling Hydrations (Enhanced with Fetch)
      .addCase(fetchProductImages.fulfilled, (state, action) => {
        state.loading = false;
        if (state.selectedProduct && state.selectedProduct.id === action.payload.productId) {
          state.selectedProduct.images = action.payload.images;
        }
      })

      // Product Categories Hydrations (New Handlers)
      .addCase(assignCategoryToProduct.fulfilled, (state, action) => {
        state.loading = false;
        if (state.selectedProduct && state.selectedProduct.id === action.payload.productId) {
          // Fallback array creation if categories field isn't safely initialized
          if (!state.selectedProduct.categories) {
            state.selectedProduct.categories = [];
          }
          // Note: If your UI needs the full category details object {id, name, slug}, 
          // you can pass the object through your thunk dispatch payload instead.
          state.selectedProduct.categories.push({ id: action.payload.categoryId });
        }
      })
      .addCase(deleteProductCategory.fulfilled, (state, action) => {
        state.loading = false;
        if (state.selectedProduct && state.selectedProduct.id === action.payload.productId) {
          state.selectedProduct.categories = state.selectedProduct.categories.filter(
            (cat) => cat.id !== action.payload.categoryId
          );
        }
      })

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

export const { clearProductError, clearSelectedProduct } = productSlice.actions;
export default productSlice.reducer;