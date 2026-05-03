import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { loginApi, meApi } from "../../services/authService";
import { storageKeys } from "../../services/httpClient";

function loadUserFromStorage() {
  try {
    const raw = localStorage.getItem(storageKeys.user);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const initialState = {
  user: loadUserFromStorage(),
  accessToken: localStorage.getItem(storageKeys.accessToken),
  refreshToken: localStorage.getItem(storageKeys.refreshToken),
  loading: false,
  error: null,
};

export const loginThunk = createAsyncThunk("auth/login", async (payload) => {
  return loginApi(payload);
});

export const loadMeThunk = createAsyncThunk("auth/me", async () => {
  return meApi();
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logout(state) {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      localStorage.removeItem(storageKeys.accessToken);
      localStorage.removeItem(storageKeys.refreshToken);
      localStorage.removeItem(storageKeys.user);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.user = {
          userId: action.payload.UserId,
          fullName: action.payload.FullName,
          email: action.payload.Email,
          role: action.payload.Role,
        };
        state.accessToken = action.payload.AccessToken || action.payload.Token;
        state.refreshToken = action.payload.RefreshToken || null;

        localStorage.setItem(storageKeys.user, JSON.stringify(state.user));
        if (state.accessToken) localStorage.setItem(storageKeys.accessToken, state.accessToken);
        if (state.refreshToken) localStorage.setItem(storageKeys.refreshToken, state.refreshToken);
      })
      .addCase(loginThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Login failed";
      })
      .addCase(loadMeThunk.fulfilled, (state, action) => {
        state.user = {
          userId: action.payload.UserId,
          fullName: action.payload.FullName,
          email: action.payload.Email,
          role: action.payload.Role,
        };
        localStorage.setItem(storageKeys.user, JSON.stringify(state.user));
      });
  },
});

export const { logout } = authSlice.actions;
export default authSlice.reducer;
