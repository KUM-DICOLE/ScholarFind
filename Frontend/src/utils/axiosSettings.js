// ─────────────────────────────────────────────────────────────────────────────
//  axiosSettings.js
//  All API calls for the Settings page.
// ─────────────────────────────────────────────────────────────────────────────
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Token ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      ["access_token", "refresh_token", "username"].forEach((k) =>
        localStorage.removeItem(k)
      );
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

// ── Notification preferences ──────────────────────────────────────────────────
export const fetchNotificationPrefs  = ()     => api.get("/settings/notifications/");
export const saveNotificationPrefs   = (data) => api.patch("/settings/notifications/", data);

// ── Appearance / language ─────────────────────────────────────────────────────
export const fetchAppearanceSettings  = ()     => api.get("/settings/appearance/");
export const saveAppearanceSettings   = (data) => api.patch("/settings/appearance/", data);

// ── Privacy ───────────────────────────────────────────────────────────────────
export const fetchPrivacySettings  = ()     => api.get("/settings/privacy/");
export const savePrivacySettings   = (data) => api.patch("/settings/privacy/", data);

// ── Security / password ───────────────────────────────────────────────────────
export const changePassword = (data) => api.post("/settings/password/change/", data);

// ── Account actions ───────────────────────────────────────────────────────────
export const deleteAccount = () => api.delete("/settings/account/");

export default api;