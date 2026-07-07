import axios from "axios";

// ── Base instance ───────────────────────────────────────────────────────────
const api = axios.create({
  baseURL: "http://localhost:8000/api/",  
  headers: {
    "Content-Type": "application/json",
  },
});

// ── Request interceptor: attach Knox token ──────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");
    if (token) {
      config.headers.Authorization = `Token ${token}`;  // ← Knox format, not "Bearer"
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response interceptor: handle 401 ────────────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Knox has no refresh endpoint — clear storage and redirect
      localStorage.removeItem("access_token");
      localStorage.removeItem("username");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// ── Profile API ─────────────────────────────────────────────────────────────
export const profileAPI = {
  get:    ()     => api.get("profile/"),
  update: (data) => api.patch("profile/", data),
};

// ── Applications API ────────────────────────────────────────────────────────
export const applicationAPI = {
  list:   ()         => api.get("applications/"),
  create: (data)     => api.post("applications/", data),
  update: (id, data) => api.patch(`applications/${id}/`, data),
  delete: (id)       => api.delete(`applications/${id}/`),
};

// ── Opportunity / Bookmark APIs ─────────────────────────────────────────────
export const opportunityAPI = {
  list:      () => api.get("opportunities/"),
  bookmarks: () => api.get("bookmarks/"),
};

export default api;