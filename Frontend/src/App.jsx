import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Bookmarks from "./pages/Bookmarks";
import Opportunities from "./pages/Opportunities";
import OpportunityDetail from "./pages/OpportunityDetail";
import Profile from "./pages/Profile";
import Notifications from "./pages/Notifications";
import Applications from "./pages/Applications";
import Chat from "./pages/Chat";
import Settings from "./pages/Settings";

// ── Auth guard: blocks unauthenticated users ──────────────────────────────────
function ProtectedRoute({ children }) {
  const token = localStorage.getItem("access_token");
  return token ? children : <Navigate to="/login" replace />;
}

// ── Public guard: blocks authenticated users from login/register ──────────────
function PublicRoute({ children }) {
  const token = localStorage.getItem("access_token");
  return token ? <Navigate to="/dashboard" replace /> : children;
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Public routes — redirect to dashboard if already logged in */}
        <Route path="/login"    element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

        {/* Protected shell — entire Layout is gated */}
        <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />

          <Route path="dashboard"         element={<Dashboard />} />
          <Route path="chat"              element={<Chat />} />
          <Route path="opportunities"     element={<Opportunities />} />
          <Route path="opportunities/:id" element={<OpportunityDetail />} />
          <Route path="bookmarks"         element={<Bookmarks />} />
          <Route path="applications"      element={<Applications />} />
          <Route path="notifications"     element={<Notifications />} />
          <Route path="profile"           element={<Profile />} />
          <Route path="settings"          element={<Settings />} /> {/* ← fixed: removed leading slash */}

        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/login" replace />} />

      </Routes>
    </BrowserRouter>
  );
}