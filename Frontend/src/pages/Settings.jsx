import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell, Shield, Palette, Globe, Trash2, LogOut,
  ChevronRight, Check, Moon, Sun, Monitor,
  AlertCircle, Lock,
  Eye, EyeOff, Save, User, RefreshCw,
} from "lucide-react";
import {
  fetchNotificationPrefs,
  saveNotificationPrefs,
  fetchAppearanceSettings,
  saveAppearanceSettings,
  fetchPrivacySettings,
  savePrivacySettings,
  changePassword,
  deleteAccount,
} from "../utils/axiosSettings";

const FONT = `system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`;

// ─────────────────────────────────────────────────────────────────────────────
//  UI PRIMITIVES
// ─────────────────────────────────────────────────────────────────────────────

function Toggle({ checked, onChange, disabled = false }) {
  return (
    <button
      onClick={() => !disabled && onChange(!checked)}
      style={{ opacity: disabled ? 0.5 : 1, cursor: disabled ? "not-allowed" : "pointer" }}
      className={`relative w-11 h-6 rounded-full border-0 transition-colors duration-200 shrink-0 ${
        checked ? "bg-indigo-600" : "bg-gray-200"
      }`}
    >
      <span
        className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-all duration-200 ${
          checked ? "left-[22px]" : "left-0.5"
        }`}
      />
    </button>
  );
}

function Section({ title, icon: Icon, children, loading = false }) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm mb-5">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
            <Icon size={16} />
          </div>
          <h2 className="text-[15px] font-bold text-gray-800">{title}</h2>
        </div>
        {loading && (
          <RefreshCw size={14} className="text-gray-400 animate-spin" />
        )}
      </div>
      <div className="px-6 py-2">{children}</div>
    </div>
  );
}

function SettingRow({ label, sub, children, border = true }) {
  return (
    <div
      className={`flex items-center justify-between gap-4 py-4 ${
        border ? "border-b border-gray-100 last:border-b-0" : ""
      }`}
    >
      <div className="flex-1 min-w-0">
        <p className="text-[13.5px] font-semibold text-gray-800">{label}</p>
        {sub && <p className="text-[12px] text-gray-400 mt-0.5">{sub}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Toast({ msg, type = "success", onClose }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      className="fixed bottom-7 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 text-white text-[13.5px] font-semibold px-5 py-3 rounded-xl shadow-xl whitespace-nowrap"
      style={{ background: type === "error" ? "#dc2626" : "#111827" }}
    >
      {type === "error"
        ? <AlertCircle size={15} className="text-red-300" />
        : <Check size={15} className="text-emerald-400" />}
      {msg}
      <button
        onClick={onClose}
        className="ml-1 text-white/50 hover:text-white border-0 bg-transparent cursor-pointer p-0 flex"
      >
        ✕
      </button>
    </motion.div>
  );
}

function SkeletonRow() {
  return (
    <div className="flex items-center justify-between gap-4 py-4 border-b border-gray-100 last:border-b-0">
      <div className="flex-1">
        <div className="h-3.5 w-40 bg-gray-100 rounded-md mb-2 animate-pulse" />
        <div className="h-3 w-64 bg-gray-50 rounded-md animate-pulse" />
      </div>
      <div className="w-11 h-6 bg-gray-100 rounded-full animate-pulse shrink-0" />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  MAIN SETTINGS PAGE
// ─────────────────────────────────────────────────────────────────────────────
export default function Settings() {
  const navigate = useNavigate();
  const username = localStorage.getItem("username") || "Student";

  // ── Toast ──────────────────────────────────────────────────────────────────
  const [toast, setToast] = useState(null); // { msg, type }
  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Loading states per section ─────────────────────────────────────────────
  const [notifLoading,      setNotifLoading]      = useState(true);
  const [appearanceLoading, setAppearanceLoading] = useState(true);
  const [privacyLoading,    setPrivacyLoading]    = useState(true);
  const [notifSaving,       setNotifSaving]       = useState(false);
  const [appearanceSaving,  setAppearanceSaving]  = useState(false);
  const [privacySaving,     setPrivacySaving]     = useState(false);
  const [pwLoading,         setPwLoading]         = useState(false);

  // ── Notification state ─────────────────────────────────────────────────────
  const [emailNotifs,    setEmailNotifs]    = useState(true);
  const [deadlineAlerts, setDeadlineAlerts] = useState(true);
  const [matchAlerts,    setMatchAlerts]    = useState(true);
  const [weeklyDigest,   setWeeklyDigest]   = useState(false);
  const [pushNotifs,     setPushNotifs]     = useState(false);

  // ── Appearance state ───────────────────────────────────────────────────────
  const [theme,    setTheme]    = useState("system");
  const [language, setLanguage] = useState("en");

  // ── Privacy state ──────────────────────────────────────────────────────────
  const [profileVisible,  setProfileVisible]  = useState(true);
  const [activityVisible, setActivityVisible] = useState(false);

  // ── Security state ─────────────────────────────────────────────────────────
  const [showPw,    setShowPw]    = useState(false);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw,     setNewPw]     = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwError,   setPwError]   = useState("");

  // ─────────────────────────────────────────────────────────────────────────
  //  LOAD ALL SETTINGS ON MOUNT
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    // Notification prefs
    fetchNotificationPrefs()
      .then(({ data }) => {
        if (data.email_enabled   !== undefined) setEmailNotifs(data.email_enabled);
        if (data.notify_deadlines !== undefined) setDeadlineAlerts(data.notify_deadlines);
        if (data.notify_matches  !== undefined) setMatchAlerts(data.notify_matches);
        if (data.weekly_digest   !== undefined) setWeeklyDigest(data.weekly_digest);
        if (data.push_enabled    !== undefined) setPushNotifs(data.push_enabled);
      })
      .catch(() => {}) // keep defaults on error
      .finally(() => setNotifLoading(false));

    // Appearance
    fetchAppearanceSettings()
      .then(({ data }) => {
        if (data.theme)    setTheme(data.theme);
        if (data.language) setLanguage(data.language);
      })
      .catch(() => {})
      .finally(() => setAppearanceLoading(false));

    // Privacy
    fetchPrivacySettings()
      .then(({ data }) => {
        if (data.profile_visible  !== undefined) setProfileVisible(data.profile_visible);
        if (data.activity_visible !== undefined) setActivityVisible(data.activity_visible);
      })
      .catch(() => {})
      .finally(() => setPrivacyLoading(false));
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  //  SAVE HANDLERS
  // ─────────────────────────────────────────────────────────────────────────

  const handleSaveNotifications = async () => {
    setNotifSaving(true);
    try {
      await saveNotificationPrefs({
        email_enabled:      emailNotifs,
        notify_deadlines:   deadlineAlerts,
        notify_matches:     matchAlerts,
        weekly_digest:      weeklyDigest,
        push_enabled:       pushNotifs,
      });
      showToast("Notification preferences saved");
    } catch {
      showToast("Failed to save notifications", "error");
    } finally {
      setNotifSaving(false);
    }
  };

  const handleSaveAppearance = async (newTheme, newLang) => {
    setAppearanceSaving(true);
    try {
      await saveAppearanceSettings({ theme: newTheme, language: newLang });
      showToast(`Appearance updated`);
    } catch {
      showToast("Failed to save appearance", "error");
    } finally {
      setAppearanceSaving(false);
    }
  };

  const handleSavePrivacy = async (profileVal, activityVal) => {
    setPrivacySaving(true);
    try {
      await savePrivacySettings({
        profile_visible:  profileVal,
        activity_visible: activityVal,
      });
      showToast("Privacy settings updated");
    } catch {
      showToast("Failed to save privacy settings", "error");
    } finally {
      setPrivacySaving(false);
    }
  };

  const handleChangePassword = async () => {
    setPwError("");
    if (!currentPw || !newPw || !confirmPw) {
      setPwError("Please fill in all password fields.");
      return;
    }
    if (newPw !== confirmPw) {
      setPwError("New passwords do not match.");
      return;
    }
    if (newPw.length < 8) {
      setPwError("Password must be at least 8 characters.");
      return;
    }
    setPwLoading(true);
    try {
      await changePassword({
        current_password: currentPw,
        new_password:     newPw,
        confirm:          confirmPw,
      });
      setCurrentPw(""); setNewPw(""); setConfirmPw("");
      showToast("Password updated successfully");
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.response?.data?.detail ||
        err.response?.data?.current_password?.[0] ||
        "Password change failed. Check your current password.";
      setPwError(msg);
    } finally {
      setPwLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete your account? This cannot be undone."
    );
    if (!confirmed) return;
    try {
      await deleteAccount();
      ["access_token", "refresh_token", "username"].forEach((k) =>
        localStorage.removeItem(k)
      );
      navigate("/login");
    } catch {
      showToast("Account deletion failed. Please try again.", "error");
    }
  };

  const handleLogout = () => {
    ["access_token", "refresh_token", "username"].forEach((k) =>
      localStorage.removeItem(k)
    );
    navigate("/login");
  };

  // ─────────────────────────────────────────────────────────────────────────
  //  RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{ fontFamily: FONT }}
      className="max-w-2xl mx-auto"
    >
      <style>{`
        .theme-btn {
          display:flex; align-items:center; gap:6px; padding:8px 14px;
          border-radius:10px; border:1.5px solid; font-size:13px; font-weight:600;
          cursor:pointer; transition:all .15s; font-family:${FONT};
        }
        .theme-btn.active  { background:#3d5af1; color:#fff; border-color:#3d5af1; }
        .theme-btn.inactive { background:transparent; color:#64748b; border-color:#e4e9f2; }
        .theme-btn.inactive:hover { border-color:#3d5af1; color:#3d5af1; }
        .settings-input {
          width:100%; padding:10px 14px; border:1.5px solid #e4e9f2;
          border-radius:12px; font-size:13.5px; color:#1e293b;
          outline:none; background:#f8fafc; transition:border-color .15s, box-shadow .15s;
          font-family:${FONT};
        }
        .settings-input:focus {
          border-color:#3d5af1;
          box-shadow: 0 0 0 3px rgba(61,90,241,.1);
        }
        .settings-input-icon { position:relative; }
        .settings-input-icon .icon {
          position:absolute; left:13px; top:50%; transform:translateY(-50%);
          color:#94a3b8; pointer-events:none;
        }
        .settings-input-icon input { padding-left:38px; }
      `}</style>

      {/* Page header */}
      <div className="mb-7">
        <h1
          className="text-[28px] font-extrabold text-gray-900 tracking-tight mb-1.5"
          style={{ letterSpacing: "-0.5px" }}
        >
          Settings
        </h1>
        <p className="text-[14px] text-gray-500">
          Manage your account preferences and security
        </p>
      </div>

      {/* Quick profile link */}
      <Link
        to="/profile"
        className="flex items-center gap-3.5 bg-indigo-50 border border-indigo-100 rounded-2xl px-5 py-4 no-underline hover:bg-indigo-100 transition-colors mb-5 group"
      >
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold text-[15px] shrink-0">
          {username.slice(0, 2).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[14px] font-bold text-gray-800">{username}</p>
          <p className="text-[12.5px] text-indigo-600 font-medium">
            Edit academic profile, bio, and preferences →
          </p>
        </div>
        <ChevronRight
          size={16}
          className="text-indigo-400 group-hover:translate-x-0.5 transition-transform"
        />
      </Link>

      {/* ══ NOTIFICATIONS ════════════════════════════════════════════════════ */}
      <Section title="Notifications" icon={Bell} loading={notifSaving}>
        {notifLoading ? (
          <>{[1, 2, 3, 4, 5].map((i) => <SkeletonRow key={i} />)}</>
        ) : (
          <>
            <SettingRow
              label="Email notifications"
              sub="Receive scholarship updates and alerts by email"
            >
              <Toggle checked={emailNotifs} onChange={setEmailNotifs} />
            </SettingRow>

            <SettingRow
              label="Deadline alerts"
              sub="Get reminded 7 days before a saved scholarship closes"
            >
              <Toggle checked={deadlineAlerts} onChange={setDeadlineAlerts} />
            </SettingRow>

            <SettingRow
              label="New match alerts"
              sub="Notify me when new scholarships match my profile"
            >
              <Toggle checked={matchAlerts} onChange={setMatchAlerts} />
            </SettingRow>

            <SettingRow
              label="Weekly digest"
              sub="A summary of top new opportunities every Monday"
            >
              <Toggle checked={weeklyDigest} onChange={setWeeklyDigest} />
            </SettingRow>

            <SettingRow
              label="Push notifications"
              sub="Browser push notifications for urgent deadline alerts"
              border={false}
            >
              <Toggle checked={pushNotifs} onChange={setPushNotifs} />
            </SettingRow>

            <div className="pb-4 pt-1">
              <button
                onClick={handleSaveNotifications}
                disabled={notifSaving}
                className="flex items-center gap-2 text-[13px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 px-4 py-2 rounded-lg border-0 cursor-pointer transition-colors"
              >
                {notifSaving ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Save size={14} /> Save Notifications
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </Section>

      {/* ══ APPEARANCE ═══════════════════════════════════════════════════════ */}
      <Section title="Appearance" icon={Palette} loading={appearanceSaving}>
        {appearanceLoading ? (
          <>{[1, 2].map((i) => <SkeletonRow key={i} />)}</>
        ) : (
          <>
            <SettingRow label="Theme" sub="Choose your preferred colour scheme">
              <div className="flex gap-2 flex-wrap">
                {[
                  { id: "light",  icon: Sun,     label: "Light"  },
                  { id: "dark",   icon: Moon,    label: "Dark"   },
                  { id: "system", icon: Monitor, label: "System" },
                ].map(({ id, icon: Icon, label }) => (
                  <button
                    key={id}
                    onClick={() => {
                      setTheme(id);
                      handleSaveAppearance(id, language);
                    }}
                    className={`theme-btn ${theme === id ? "active" : "inactive"}`}
                  >
                    <Icon size={14} /> {label}
                  </button>
                ))}
              </div>
            </SettingRow>

            <SettingRow
              label="Language"
              sub="Interface display language"
              border={false}
            >
              <select
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value);
                  handleSaveAppearance(theme, e.target.value);
                }}
                className="text-[13px] font-semibold text-gray-700 border border-gray-200 rounded-lg px-3 py-1.5 outline-none bg-white cursor-pointer focus:border-indigo-500"
                style={{ fontFamily: FONT }}
              >
                <option value="en">English</option>
                <option value="fr">Français</option>
                <option value="es">Español</option>
                <option value="pt">Português</option>
              </select>
            </SettingRow>
          </>
        )}
      </Section>

      {/* ══ PRIVACY ══════════════════════════════════════════════════════════ */}
      <Section title="Privacy" icon={Eye} loading={privacySaving}>
        {privacyLoading ? (
          <>{[1, 2].map((i) => <SkeletonRow key={i} />)}</>
        ) : (
          <>
            <SettingRow
              label="Public profile"
              sub="Allow other ScholarFind users to view your general academic profile"
            >
              <Toggle
                checked={profileVisible}
                onChange={(v) => {
                  setProfileVisible(v);
                  handleSavePrivacy(v, activityVisible);
                }}
              />
            </SettingRow>

            <SettingRow
              label="Activity visibility"
              sub="Show when you were last active on the platform"
              border={false}
            >
              <Toggle
                checked={activityVisible}
                onChange={(v) => {
                  setActivityVisible(v);
                  handleSavePrivacy(profileVisible, v);
                }}
              />
            </SettingRow>
          </>
        )}
      </Section>

      {/* ══ SECURITY ═════════════════════════════════════════════════════════ */}
      <Section title="Security" icon={Shield}>
        <div className="py-4 flex flex-col gap-4">
          <p className="text-[13.5px] font-bold text-gray-700">Change Password</p>

          {/* Error banner */}
          <AnimatePresence>
            {pwError && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 text-[13px] font-medium px-4 py-2.5 rounded-xl"
              >
                <AlertCircle size={14} /> {pwError}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Current password */}
          <div>
            <label className="block text-[11.5px] font-bold uppercase tracking-wide text-gray-400 mb-1.5">
              Current password
            </label>
            <div className="settings-input-icon relative">
              <Lock size={15} className="icon" />
              <input
                type={showPw ? "text" : "password"}
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                placeholder="••••••••"
                className="settings-input"
                style={{ paddingLeft: 38, paddingRight: 38 }}
              />
              <button
                type="button"
                onClick={() => setShowPw((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 border-0 bg-transparent cursor-pointer flex"
              >
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {/* New + confirm password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: "New password",     val: newPw,     set: setNewPw,     ph: "Min. 8 characters" },
              { label: "Confirm password", val: confirmPw, set: setConfirmPw, ph: "Re-enter password"  },
            ].map(({ label, val, set, ph }) => (
              <div key={label}>
                <label className="block text-[11.5px] font-bold uppercase tracking-wide text-gray-400 mb-1.5">
                  {label}
                </label>
                <input
                  type="password"
                  value={val}
                  onChange={(e) => set(e.target.value)}
                  placeholder={ph}
                  className="settings-input"
                  onKeyDown={(e) => e.key === "Enter" && handleChangePassword()}
                />
              </div>
            ))}
          </div>

          {/* Password strength indicator */}
          {newPw && (
            <div className="flex items-center gap-2">
              {[
                { min: 1,  color: "#dc2626", label: "Weak"   },
                { min: 6,  color: "#f0a500", label: "Fair"   },
                { min: 10, color: "#059669", label: "Strong" },
              ].map((tier, i) => (
                <div
                  key={i}
                  className="h-1 flex-1 rounded-full transition-colors duration-300"
                  style={{
                    background:
                      newPw.length >= tier.min ? tier.color : "#e5e7eb",
                  }}
                />
              ))}
              <span className="text-[11px] font-bold text-gray-400 shrink-0">
                {newPw.length < 6  ? "Weak"
                 : newPw.length < 10 ? "Fair"
                 : "Strong"}
              </span>
            </div>
          )}

          <button
            onClick={handleChangePassword}
            disabled={pwLoading}
            className="self-start flex items-center gap-2 text-[13px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-4 py-2 rounded-lg border-0 cursor-pointer transition-colors"
          >
            {pwLoading ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Updating…
              </>
            ) : (
              <>
                <Lock size={13} /> Update Password
              </>
            )}
          </button>

          <div className="border-t border-gray-100 pt-3">
            <div className="flex items-center gap-2 text-[13px] text-gray-500">
              <Shield size={13} className="text-emerald-500" />
              Account secured with password authentication
            </div>
          </div>
        </div>
      </Section>

      {/* ══ ACCOUNT ══════════════════════════════════════════════════════════ */}
      <Section title="Account" icon={User}>
        <SettingRow
          label="Sign out"
          sub="Log out of your ScholarFind account on this device"
        >
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-[13px] font-bold text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-4 py-2 rounded-lg border-0 cursor-pointer transition-colors"
          >
            <LogOut size={14} /> Sign Out
          </button>
        </SettingRow>

        <SettingRow
          label="Delete account"
          sub="Permanently remove your account and all associated data. This cannot be undone."
          border={false}
        >
          <button
            onClick={handleDeleteAccount}
            className="flex items-center gap-2 text-[13px] font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-4 py-2 rounded-lg cursor-pointer transition-colors"
          >
            <Trash2 size={14} /> Delete Account
          </button>
        </SettingRow>
      </Section>

      {/* ── Toast ─────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {toast && (
          <Toast
            msg={toast.msg}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}