import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import { toast } from "react-toastify";

const BASE_URI = import.meta.env.VITE_BACKEND_URI;

// Helper to extract error messages dynamically
const getErrorMessage = (error, defaultMsg) => {
  return (
    error.response?.data?.message ||
    error.response?.data?.msg ||
    error.response?.data?.error ||
    defaultMsg
  );
};

// --- Async Thunks ---

export const registerUser = createAsyncThunk(
  "user/register",
  async (data, thunkAPI) => {
    try {
      const response = await axios.post(`${BASE_URI}/api/auth/register`, data);
      toast.success("Registered Successfully! Please check your email to verify.");
      return response.data;
    } catch (error) {
      const errorMsg = getErrorMessage(error, "Error in Registration");
      toast.error(errorMsg);
      return thunkAPI.rejectWithValue(errorMsg);
    }
  }
);

export const verifyEmail = createAsyncThunk(
  "user/verifyEmail",
  async (token, thunkAPI) => {
    try {
      const response = await axios.get(`${BASE_URI}/api/auth/verify-email?token=${token}`);
      toast.success(response.data.message || "Email verified successfully!");
      return response.data;
    } catch (error) {
      const errorMsg = getErrorMessage(error, "Email verification failed.");
      toast.error(errorMsg);
      return thunkAPI.rejectWithValue(errorMsg);
    }
  }
);

export const loginUser = createAsyncThunk(
  "user/login",
  async (formData, thunkAPI) => {
    try {
      const response = await axios.post(`${BASE_URI}/api/auth/login`, formData);
      toast.success("Logged In Successfully!");
      if (response.data.token) {
        localStorage.setItem("token", response.data.token);
      }
      return response.data;
    } catch (error) {
      const errorMsg = getErrorMessage(error, "Error in Login");
      toast.error(errorMsg);
      return thunkAPI.rejectWithValue(errorMsg);
    }
  }
);

export const checkAuth = createAsyncThunk(
  "user/checkAuth",
  async (_, thunkAPI) => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${BASE_URI}/api/auth/check-auth`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      localStorage.removeItem("token");
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Authentication failed"));
    }
  }
);

export const logoutUser = createAsyncThunk(
  "user/logout",
  async (_, thunkAPI) => {
    try {
      const response = await axios.post(`${BASE_URI}/api/auth/logout`, {}, { withCredentials: true });
      localStorage.removeItem("token");
      toast.success("Logged Out Successfully!");
      return response.data;
    } catch (error) {
      const errorMsg = getErrorMessage(error, "Error in Logout");
      toast.error(errorMsg);
      return thunkAPI.rejectWithValue(errorMsg);
    }
  }
);

export const fetchAllUsers = createAsyncThunk(
  "user/fetchAllUsers",
  async (_, thunkAPI) => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${BASE_URI}/api/auth/fetch-users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data; // Expected { results: [...] }
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to fetch users"));
    }
  }
);

export const updateUser = createAsyncThunk(
  "user/update",
  async ({ id, userData }, thunkAPI) => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.put(`${BASE_URI}/api/auth/update/${id}`, userData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("User Updated Successfully!");
      return { id, userData: userData, msg: res.data.msg };
    } catch (err) {
      const errMsg = getErrorMessage(err, "Error in Updation");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const deleteUser = createAsyncThunk(
  "user/delete",
  async (id, thunkAPI) => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.delete(`${BASE_URI}/api/auth/delete/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("User Deleted Successfully!");
      return id;
    } catch (err) {
      const errMsg = getErrorMessage(err, "Error in Deleting User");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const forgotPassword = createAsyncThunk(
  "user/forgotPassword",
  async (emailData, thunkAPI) => {
    try {
      const res = await axios.post(`${BASE_URI}/api/auth/forgot-password`, emailData);
      toast.success("Password reset email sent!");
      return res.data;
    } catch (err) {
      const errMsg = getErrorMessage(err, "Error processing request");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

export const resetPassword = createAsyncThunk(
  "user/resetPassword",
  async ({ token, newPassword }, thunkAPI) => {
    try {
      const res = await axios.put(`${BASE_URI}/api/auth/reset-password/${token}`, { newPassword });
      toast.success("Password reset successful!");
      return res.data;
    } catch (err) {
      const errMsg = getErrorMessage(err, "Error resetting password");
      toast.error(errMsg);
      return thunkAPI.rejectWithValue(errMsg);
    }
  }
);

// --- Slice Definition ---

const userSlice = createSlice({
  name: "user",
  initialState: {
    user: null,         
    usersList: [],     
    token: localStorage.getItem("token") || "",
    loading: false,
    error: null,
  },
  reducers: {
    clearUserError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Register, Login & Check Auth Pending states
      
      // Register Cases
      .addCase(registerUser.fulfilled, (state) => {
        state.loading = false;
      })

      // Login Cases
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token || "";
      })

      // Check Auth Cases
      .addCase(checkAuth.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
      })

      // Logout Cases
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.token = "";
        state.usersList = [];
        state.loading = false;
        state.error = null;
      })

      // Fetch All Users Cases (Admin Dashboard tool)
      .addCase(fetchAllUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.usersList = action.payload.results || [];
      })

      // Update User Cases
      .addCase(updateUser.fulfilled, (state, action) => {
        state.loading = false;
        // If updating currently logged-in user profile:
        if (state.user && state.user.id == action.payload.id) {
          state.user = { ...state.user, ...action.payload.userData };
        }
        // If admin updates user data dynamically inside lists:
        state.usersList = state.usersList.map((u) =>
          u.id == action.payload.id ? { ...u, ...action.payload.userData } : u
        );
      })

      // Delete User Cases
      .addCase(deleteUser.fulfilled, (state, action) => {
        state.loading = false;
        state.usersList = state.usersList.filter((u) => u.id !== action.payload);
      })

      // Static handling for straightforward responses
      .addCase(verifyEmail.fulfilled, (state) => { state.loading = false; })
      .addCase(forgotPassword.fulfilled, (state) => { state.loading = false; })
      .addCase(resetPassword.fulfilled, (state) => { state.loading = false; })
      
      .addMatcher(
        (action) => action.type.endsWith("/pending"),
        (state) => {
          state.loading = true;
          state.error = null;
        }
      )
      // Generic error catcher for rejections
      .addMatcher(
        (action) => action.type.endsWith("/rejected"),
        (state, action) => {
          state.loading = false;
          state.error = action.payload;
        }
      );
  },
});

export const { clearUserError } = userSlice.actions;
export default userSlice.reducer;