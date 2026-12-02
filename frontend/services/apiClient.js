import axios from "axios";
import { clearToken, getToken } from "./authStorage.js";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  timeout: 120000
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/* An expired or rejected token is dropped, so the app never stays "half logged in". */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const sentToken = error.config?.headers?.Authorization;
    const isAuthCall = String(error.config?.url || "").startsWith("/auth/");
    // A newer token (fresh login in another tab) must survive a late reply for the old one.
    if (error.response?.status === 401 && sentToken && !isAuthCall && sentToken === `Bearer ${getToken()}`) {
      clearToken();
      const { pathname } = window.location;
      if (pathname.startsWith("/app")) {
        window.location.assign(`/login?expired=1&next=${encodeURIComponent(pathname)}`);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
