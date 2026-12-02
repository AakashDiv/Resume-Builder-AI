import axios from "axios";

const ADMIN_TOKEN_KEY = "superadmin_token";

const adminApi = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  timeout: 120000
});

adminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/* An expired admin token is dropped and the admin is sent back to sign in. */
adminApi.interceptors.response.use(
  (response) => response,
  (error) => {
    const sentToken = error.config?.headers?.Authorization;
    const isLogin = String(error.config?.url || "").includes("/admin-auth/login");
    if (error.response?.status === 401 && sentToken && !isLogin && sentToken === `Bearer ${localStorage.getItem(ADMIN_TOKEN_KEY)}`) {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      if (window.location.pathname.startsWith("/admin") && window.location.pathname !== "/admin/login") {
        window.location.assign("/admin/login?expired=1");
      }
    }
    return Promise.reject(error);
  }
);

export default adminApi;
