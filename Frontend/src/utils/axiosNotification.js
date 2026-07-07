// ─────────────────────────────────────────────────────────────────────────────
//  axiosNotification.js
//  All API calls for the Notifications page.
//  Import and use these functions in Notifications.jsx instead of raw fetch.
// ─────────────────────────────────────────────────────────────────────────────
import axios from "axios";

// ── Shared base instance (reuse the same config as dashboardAxios) ────────────
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api",
  headers: { "Content-Type": "application/json" },
});

// Attach token on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Token ${token}`;
  return config;
});

// Redirect to login on 401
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

// ─────────────────────────────────────────────────────────────────────────────
//  NOTIFICATION API FUNCTIONS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/notifications/
 * Fetch all notifications for the logged-in user.
 * Returns an array of notification objects.
 */
export const fetchNotifications = () => api.get("/notifications/");

/**
 * PATCH /api/notifications/<id>/read/
 * Mark a single notification as read.
 */
export const markNotificationRead = (id) =>
  api.patch(`/notifications/${id}/read/`);

/**
 * POST /api/notifications/mark-all-read/
 * Mark every notification as read in one request.
 */
export const markAllNotificationsRead = () =>
  api.post("/notifications/mark-all-read/");

/**
 * DELETE /api/notifications/<id>/
 * Delete a single notification by id.
 */
export const deleteNotification = (id) =>
  api.delete(`/notifications/${id}/`);

/**
 * DELETE /api/notifications/clear/
 * Delete ALL notifications for the current user.
 */
export const clearAllNotifications = () =>
  api.delete("/notifications/clear/");

/**
 * GET /api/notifications/stats/
 * Returns aggregate counts: { total, unread, deadlines, matches }
 */
export const fetchNotificationStats = () =>
  api.get("/notifications/stats/");

/**
 * GET /api/notifications/settings/
 * Returns the user's notification preference settings.
 */
export const fetchNotificationSettings = () =>
  api.get("/notifications/settings/");

/**
 * PATCH /api/notifications/settings/
 * Update notification preferences (email alerts, deadline days, etc.)
 */
export const updateNotificationSettings = (data) =>
  api.patch("/notifications/settings/", data);

export default api;