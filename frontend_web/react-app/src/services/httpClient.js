import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";
const BASE_URL_WITH_API = API_BASE_URL.endsWith('/api') ? API_BASE_URL : `${API_BASE_URL}/api`;

export const storageKeys = {
  accessToken: "accessToken",
  refreshToken: "refreshToken",
  user: "user",
};

export const httpClient = axios.create({
  baseURL: BASE_URL_WITH_API,
  timeout: 12000,
});

httpClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(storageKeys.accessToken);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error?.response?.status === 401 && !originalRequest._retried) {
      originalRequest._retried = true;
      const refreshToken = localStorage.getItem(storageKeys.refreshToken);
      if (!refreshToken) return Promise.reject(error);

      try {
        const refreshResponse = await axios.post(`${BASE_URL_WITH_API}/auth/refresh-token`, { refreshToken });
        const nextAccessToken = refreshResponse.data?.data?.accessToken;
        const nextRefreshToken = refreshResponse.data?.data?.refreshToken;
        if (nextAccessToken && nextRefreshToken) {
          localStorage.setItem(storageKeys.accessToken, nextAccessToken);
          localStorage.setItem(storageKeys.refreshToken, nextRefreshToken);
          originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`;
          return httpClient(originalRequest);
        }
      } catch {
        localStorage.removeItem(storageKeys.accessToken);
        localStorage.removeItem(storageKeys.refreshToken);
        localStorage.removeItem(storageKeys.user);
      }
    }
    return Promise.reject(error);
  }
);
