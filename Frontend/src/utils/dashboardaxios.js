// ─────────────────────────────────────────────────────────────────────────────
//  dashboardAxios.js
//  Central Axios instance + all API calls for Dashboard & Layout
// ─────────────────────────────────────────────────────────────────────────────
import axios from "axios";

// ── Base instance ─────────────────────────────────────────────────────────────
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api/",
  //                                          ADD TRAILING SLASH HERE ↑
  headers: { "Content-Type": "application/json" },
});

// ── Request interceptor: attach Knox token on every call ───────────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
});

// ── Response interceptor: handle 401 globally ─────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      ["access_token", "refresh_token", "username"].forEach((k) =>
        localStorage.removeItem(k)
      );
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// ── AUTH helpers ─────────────────────────────────────────────────────────────
export const getStoredUsername = () => localStorage.getItem("username") || "";
export const clearAuth = () =>
  ["access_token", "refresh_token", "username"].forEach((k) =>
    localStorage.removeItem(k)
  );

// ── USER / PROFILE ───────────────────────────────────────────────────────────
export const fetchUserProfile = () => api.get("dashboard/profile/");        // ← no leading /
export const updateUserProfile = (data) => api.patch("dashboard/profile/", data);

// ── DASHBOARD STATS ──────────────────────────────────────────────────────────
export const fetchDashboardStats = () => api.get("dashboard/stats/");          // ← no leading /

// ── RECOMMENDATIONS ──────────────────────────────────────────────────────────
export const fetchRecommendations = (params = {}) =>
  api.get("dashboard/recommendations/", { params });                          // ← no leading /

// ── BOOKMARKS ────────────────────────────────────────────────────────────────
export const fetchBookmarks = () => api.get("dashboard/bookmarks/");           // ← no leading /
export const saveBookmark = (opportunityId) =>
  api.post("dashboard/bookmarks/", { opportunity_id: opportunityId });
export const removeBookmark = (opportunityId) =>
  api.delete(`dashboard/bookmarks/${opportunityId}/`);

// ── DEADLINES ──────────────────────────────────────────────────────────────
export const fetchUpcomingDeadlines = () => api.get("dashboard/deadlines/");   // ← no leading /

// ── ACTIVITY FEED ────────────────────────────────────────────────────────────
export const fetchActivityFeed = () => api.get("dashboard/activity/");          // ← no leading /

// ── NOTIFICATIONS ────────────────────────────────────────────────────────────
export const fetchNotifications = () => api.get("notifications/");     // ← no leading /
export const markNotificationRead = (id) =>
  api.patch(`notifications/${id}/`, { is_read: true });

// ── AI CHAT ──────────────────────────────────────────────────────────────────
export const sendChatMessage = (message) =>
  api.post("chat/", { message });                                    // ← no leading /

// ── NEWSLETTER ─────────────────────────────────────────────────────────────────
export const subscribeNewsletter = (email) =>
  api.post("dashboard/newsletter/", { email });

export default api;