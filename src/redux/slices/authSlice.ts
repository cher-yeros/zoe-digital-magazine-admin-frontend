import {
  createSlice,
  createAsyncThunk,
  type PayloadAction,
} from "@reduxjs/toolkit";

// Types - aligned with magazine API UserFragment and login UserInfo
export interface User {
  id: string | number;
  email?: string;
  display_name?: string;
  bio?: string | null;
  avatar_url?: string | null;
  role: string | { name?: string };
  is_active?: boolean;
  phone?: string;
  member?: {
    id: number;
    full_name: string;
    contact_no?: string | null;
    family?: { id: number; name: string } | null;
    role?: { id: number; name: string; description: string } | null;
    status?: { id: number; name: string } | null;
    ministries?: Array<{ id: number; name?: string }>;
  } | null;
}

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface LoginCredentials {
  email?: string;
  phone?: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

// Initial state
const initialState: AuthState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

// Async thunks
export const loginUser = createAsyncThunk<
  LoginResponse,
  LoginCredentials,
  { rejectValue: string }
>("auth/loginUser", async (_, { rejectWithValue }) => {
  try {
    // This will be handled by the GraphQL hook, but we need to structure it for Redux
    // The actual API call will be made in the component using the GraphQL hook
    // and then dispatched to Redux
    throw new Error("Login should be handled by GraphQL hook");
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : "Login failed";
    return rejectWithValue(errorMessage);
  }
});

export const logoutUser = createAsyncThunk(
  "auth/logoutUser",
  async (_, { rejectWithValue }) => {
    try {
      // This will be handled by the GraphQL hook
      throw new Error("Logout should be handled by GraphQL hook");
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Logout failed";
      return rejectWithValue(errorMessage);
    }
  },
);

// Auth slice
const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    // Synchronous actions
    setCredentials: (state, action: PayloadAction<LoginResponse>) => {
      const { accessToken, refreshToken, user } = action.payload;
      state.accessToken = accessToken;
      state.refreshToken = refreshToken;
      state.user = user;
      state.isAuthenticated = true;
      state.error = null;

      // Note: Tokens are stored in localStorage/sessionStorage by the Login component
      // We just store user data here
      localStorage.setItem("user", JSON.stringify(user));
    },

    updateAccessToken: (state, action: PayloadAction<string>) => {
      state.accessToken = action.payload;
    },

    updateTokens: (
      state,
      action: PayloadAction<{ accessToken: string; refreshToken?: string }>,
    ) => {
      state.accessToken = action.payload.accessToken;
      if (action.payload.refreshToken) {
        state.refreshToken = action.payload.refreshToken;
      }
      if (state.user) {
        state.isAuthenticated = true;
      }
    },

    clearCredentials: (state) => {
      state.accessToken = null;
      state.refreshToken = null;
      state.user = null;
      state.isAuthenticated = false;
      state.error = null;

      // Clear all storage
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      localStorage.removeItem("user");
      sessionStorage.removeItem("access_token");
      sessionStorage.removeItem("refresh_token");
    },

    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },

    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },

    updateCurrentUser: (
      state,
      action: PayloadAction<Partial<User> & { id?: string | number }>,
    ) => {
      if (!state.user) return;
      state.user = { ...state.user, ...action.payload };
      localStorage.setItem("user", JSON.stringify(state.user));
    },

    // Initialize auth state from localStorage/sessionStorage
    initializeAuth: (state) => {
      const storedAccessToken =
        localStorage.getItem("access_token") ||
        sessionStorage.getItem("access_token");
      const storedRefreshToken =
        localStorage.getItem("refresh_token") ||
        sessionStorage.getItem("refresh_token");
      const storedUser = localStorage.getItem("user");

      if (storedAccessToken && storedRefreshToken && storedUser) {
        try {
          const parsedUser = JSON.parse(storedUser);
          state.accessToken = storedAccessToken;
          state.refreshToken = storedRefreshToken;
          state.user = parsedUser;
          state.isAuthenticated = true;
        } catch (error) {
          console.error("Error parsing stored user data:", error);
          // Clear invalid data
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          localStorage.removeItem("user");
          sessionStorage.removeItem("access_token");
          sessionStorage.removeItem("refresh_token");
        }
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Login cases
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.accessToken = action.payload.accessToken;
        state.refreshToken = action.payload.refreshToken;
        state.user = action.payload.user;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = (action.payload as string) ?? "Login failed";
      })

      // Logout cases
      .addCase(logoutUser.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.isLoading = false;
        state.accessToken = null;
        state.refreshToken = null;
        state.user = null;
        state.isAuthenticated = false;
        state.error = null;
      })
      .addCase(logoutUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = (action.payload as string) ?? "Logout failed";
      });
  },
});

// Export actions
export const {
  setCredentials,
  updateAccessToken,
  updateTokens,
  clearCredentials,
  setLoading,
  setError,
  updateCurrentUser,
  initializeAuth,
} = authSlice.actions;

// Export reducer
export default authSlice.reducer;

/** Get role as a string for display or comparison (handles role: string | { name?: string }) */
export function getRoleName(user: User | null): string {
  if (!user?.role) return "";
  return typeof user.role === "string"
    ? user.role
    : ((user.role as { name?: string }).name ?? "");
}

// Selectors
export const selectCurrentUser = (state: { auth: AuthState }) =>
  state.auth.user;
export const selectAccessToken = (state: { auth: AuthState }) =>
  state.auth.accessToken;
export const selectRefreshToken = (state: { auth: AuthState }) =>
  state.auth.refreshToken;
export const selectIsAuthenticated = (state: { auth: AuthState }) =>
  state.auth.isAuthenticated;
export const selectAuthLoading = (state: { auth: AuthState }) =>
  state.auth.isLoading;
export const selectAuthError = (state: { auth: AuthState }) => state.auth.error;
