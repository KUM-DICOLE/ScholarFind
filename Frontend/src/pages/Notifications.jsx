import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Bell, CheckCheck, Trash2, Clock, Sparkles, Bookmark,
  AlertTriangle, Trophy, Info, ChevronRight, Settings, X,
  RefreshCw,
} from "lucide-react";
import {
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  clearAllNotifications,
} from "../utils/axiosNotification";

// ── Fallback demo data (shown while API loads or on error) ───────────────────
const DEMO_NOTIFICATIONS = [
  { id:1, type:"match",    title:"New scholarship matches found",               body:"We found 8 new scholarships matching your profile — GPA 3.7, Computer Science, Cameroonian.",  time:"2026-06-04T09:15:00", unread:true,  link:"/dashboard"       },
  { id:2, type:"deadline", title:"Deadline in 7 days: Commonwealth Scholarship", body:"The Commonwealth Shared Scholarship closes on June 30, 2026. Don't miss this opportunity!",   time:"2026-06-04T08:00:00", unread:true,  link:"/opportunities/1" },
  { id:3, type:"deadline", title:"Deadline tomorrow: Aga Khan Foundation",       body:"Your saved scholarship — Aga Khan Foundation — closes tomorrow!",                              time:"2026-06-03T17:00:00", unread:true,  link:"/opportunities/3" },
  { id:4, type:"saved",    title:"Scholarship saved to your list",               body:"Mastercard Foundation Scholars Program has been added to your bookmarks.",                    time:"2026-06-03T14:32:00", unread:false, link:"/bookmarks"       },
  { id:5, type:"tip",      title:"Tip: Complete your profile for 40% better matches", body:"Students with a complete profile receive up to 40% more relevant scholarship matches.",   time:"2026-06-02T11:00:00", unread:false, link:"/profile"         },
  { id:6, type:"match",    title:"95% match found: Fulbright Program",           body:"A new scholarship has been listed with a 95% match. Deadline in 45 days.",                   time:"2026-06-01T09:00:00", unread:false, link:"/opportunities/6" },
  { id:7, type:"milestone",title:"🎉 You've saved 3 scholarships!",              body:"Great progress! Keep exploring to find more matches.",                                         time:"2026-05-31T16:00:00", unread:false, link:"/bookmarks"       },
  { id:8, type:"deadline", title:"Deadline in 30 days: Chevening Scholarships",  body:"The Chevening Scholarship deadline is approaching. Make sure your application is ready.",    time:"2026-05-30T08:00:00", unread:false, link:"/opportunities/4" },
];

const TYPE_CONFIG = {
  match:     { icon:Sparkles,      color:"var(--indigo)",   bg:"var(--indigo-light)",   label:"New Match"  },
  deadline:  { icon:AlertTriangle, color:"var(--amber)",    bg:"var(--amber-light)",    label:"Deadline"   },
  saved:     { icon:Bookmark,      color:"var(--gold-dark)",bg:"var(--gold-light)",     label:"Saved"      },
  tip:       { icon:Info,          color:"#0891b2",         bg:"#ecfeff",               label:"Tip"        },
  milestone: { icon:Trophy,        color:"var(--emerald)",  bg:"var(--emerald-light)",  label:"Milestone"  },
  system:    { icon:Bell,          color:"#6b7280",         bg:"#f3f4f6",               label:"System"     },
};

const FILTERS = ["All", "Unread", "Matches", "Deadlines", "Tips"];

// ── Helpers ───────────────────────────────────────────────────────────────────
function timeAgo(iso) {
  const diff = (Date.now() - new Date(iso)) / 1000;
  if (diff < 60)     return "just now";
  if (diff < 3600)   return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400)  return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day:"numeric", month:"short" });
}

function groupByDate(notifs) {
  const groups = {};
  notifs.forEach((n) => {
    const d         = new Date(n.time || n.created_at);
    const today     = new Date(); today.setHours(0,0,0,0);
    const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
    let label;
    if (d >= today)          label = "Today";
    else if (d >= yesterday) label = "Yesterday";
    else                     label = d.toLocaleDateString("en-GB", { weekday:"long", day:"numeric", month:"long" });
    if (!groups[label]) groups[label] = [];
    groups[label].push(n);
  });
  return groups;
}

/**
 * Normalise a notification from the API into the shape the UI expects.
 * The backend returns: { id, text, type, is_read, created_at, link? }
 * The UI expects:      { id, type, title, body, time, unread, link }
 */
function normalise(n) {
  return {
    id:     n.id,
    type:   n.type    || "system",
    title:  n.title   || n.text  || "",
    body:   n.body    || n.detail || "",
    time:   n.time    || n.created_at,
    unread: n.unread  !== undefined ? n.unread : !n.is_read,
    link:   n.link    || "/notifications",
  };
}

// ── Single notification row ───────────────────────────────────────────────────
function NotifRow({ notif, onRead, onDelete }) {
  const navigate = useNavigate();
  const cfg  = TYPE_CONFIG[notif.type] || TYPE_CONFIG.system;
  const Icon = cfg.icon;

  const handleClick = () => {
    onRead(notif.id);
    navigate(notif.link || "/dashboard");
  };

  return (
    <motion.div
      layout
      exit={{ opacity:0, height:0, marginBottom:0 }}
      transition={{ duration:.2 }}
      className="notif-row"
      style={{
        display:"flex", alignItems:"flex-start", gap:14,
        padding:"14px 20px", borderBottom:"1px solid var(--border)",
        cursor:"pointer", position:"relative",
        background: notif.unread ? "rgba(61,90,241,.025)" : "transparent",
        transition:"background .15s",
      }}
      onClick={handleClick}
      onMouseEnter={(e) => e.currentTarget.style.background = "var(--bg-surface-2)"}
      onMouseLeave={(e) => e.currentTarget.style.background = notif.unread ? "rgba(61,90,241,.025)" : "transparent"}
    >
      {/* Unread dot */}
      {notif.unread && (
        <span style={{
          position:"absolute", left:8, top:"50%", transform:"translateY(-50%)",
          width:6, height:6, borderRadius:"50%", background:"var(--indigo)", flexShrink:0,
        }} />
      )}

      {/* Icon */}
      <div style={{
        width:40, height:40, borderRadius:"var(--r-sm)",
        background:cfg.bg, display:"flex", alignItems:"center",
        justifyContent:"center", color:cfg.color, flexShrink:0,
      }}>
        <Icon size={18} />
      </div>

      {/* Content */}
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:12, marginBottom:3 }}>
          <span style={{
            fontSize:13.5, fontWeight: notif.unread ? 700 : 600,
            color:"var(--text-1)", lineHeight:1.3,
          }}>
            {notif.title}
          </span>
          <div style={{ display:"flex", alignItems:"center", gap:6, flexShrink:0 }}>
            <span style={{ fontSize:11, color:"var(--text-3)", whiteSpace:"nowrap" }}>{timeAgo(notif.time)}</span>
            <span className="badge" style={{ background:cfg.bg, color:cfg.color, fontSize:10, padding:"1px 7px" }}>{cfg.label}</span>
          </div>
        </div>
        <p style={{ fontSize:12.5, color:"var(--text-2)", lineHeight:1.55, margin:0 }}>{notif.body}</p>
        {notif.link && (
          <div style={{ display:"flex", alignItems:"center", gap:3, marginTop:6, fontSize:12, fontWeight:600, color:"var(--indigo)" }}>
            View details <ChevronRight size={12} />
          </div>
        )}
      </div>

      {/* Delete button */}
      <button
        className="notif-del-btn"
        onClick={(e) => { e.stopPropagation(); onDelete(notif.id); }}
        style={{
          width:28, height:28, borderRadius:"var(--r-xs)",
          background:"none", border:"none", cursor:"pointer",
          color:"var(--text-3)", display:"flex", alignItems:"center",
          justifyContent:"center", flexShrink:0, opacity:0, transition:"opacity .15s, color .12s",
        }}
        onMouseEnter={(e) => { e.currentTarget.style.opacity=1; e.currentTarget.style.color="var(--red)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.opacity=0; }}
      >
        <X size={14} />
      </button>
    </motion.div>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────
function EmptyState({ filter }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", padding:"72px 20px", textAlign:"center" }}>
      <div style={{ width:64, height:64, borderRadius:"50%", background:"var(--indigo-light)", display:"flex", alignItems:"center", justifyContent:"center", color:"var(--indigo)", marginBottom:16 }}>
        <Bell size={26} />
      </div>
      <h3 style={{ fontFamily:"var(--font-display)", fontSize:17, fontWeight:800, color:"var(--text-1)", marginBottom:8 }}>
        {filter === "Unread" ? "No unread notifications" : "You're all caught up!"}
      </h3>
      <p style={{ fontSize:13.5, color:"var(--text-2)", maxWidth:280, lineHeight:1.7 }}>
        {filter === "Unread"
          ? "All your notifications have been read."
          : "We'll notify you about new matches, deadline alerts, and scholarship tips."}
      </p>
    </div>
  );
}

// ── Loading skeleton ──────────────────────────────────────────────────────────
function LoadingSkeleton() {
  return (
    <div style={{ padding:"0 20px" }}>
      {[1,2,3,4].map((i) => (
        <div key={i} style={{ display:"flex", gap:14, padding:"14px 0", borderBottom:"1px solid var(--border)" }}>
          <div style={{ width:40, height:40, borderRadius:"var(--r-sm)", background:"#e5e7eb", flexShrink:0, animation:"pulse 1.5s infinite" }} />
          <div style={{ flex:1 }}>
            <div style={{ width:"60%", height:13, background:"#e5e7eb", borderRadius:6, marginBottom:8, animation:"pulse 1.5s infinite" }} />
            <div style={{ width:"90%", height:11, background:"#f3f4f6", borderRadius:6, animation:"pulse 1.5s infinite" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main Notifications page ───────────────────────────────────────────────────
export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [activeFilter,  setActiveFilter]  = useState("All");
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState(null);

  // ── Load notifications from API ───────────────────────────────────────────
  const loadNotifications = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await fetchNotifications();
      // data may be an array already, or wrapped: { results: [...] }
      const raw = Array.isArray(data) ? data : (data.results ?? []);
      setNotifications(raw.length > 0 ? raw.map(normalise) : DEMO_NOTIFICATIONS);
    } catch (err) {
      // Fall back to demo data so the page never looks broken
      setNotifications(DEMO_NOTIFICATIONS);
      setError("Could not load live notifications — showing demo data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadNotifications(); }, []);

  // ── Actions ───────────────────────────────────────────────────────────────
  const markRead = async (id) => {
    // Optimistic UI update
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, unread:false } : n));
    try { await markNotificationRead(id); } catch {}
  };

  const markAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread:false })));
    try { await markAllNotificationsRead(); } catch {}
  };

  const deleteNotif = async (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    try { await deleteNotification(id); } catch {
      // Re-fetch if delete fails so the UI stays in sync
      loadNotifications();
    }
  };

  const clearAll = async () => {
    setNotifications([]);
    try { await clearAllNotifications(); } catch {
      loadNotifications();
    }
  };

  // ── Filter ────────────────────────────────────────────────────────────────
  const filtered = notifications.filter((n) => {
    if (activeFilter === "All")       return true;
    if (activeFilter === "Unread")    return n.unread;
    if (activeFilter === "Matches")   return n.type === "match";
    if (activeFilter === "Deadlines") return n.type === "deadline";
    if (activeFilter === "Tips")      return n.type === "tip" || n.type === "milestone";
    return true;
  });

  const grouped      = groupByDate(filtered);
  const unreadCount  = notifications.filter((n) => n.unread).length;
  const deadlineCount = notifications.filter((n) => n.type === "deadline").length;
  const matchCount   = notifications.filter((n) => n.type === "match").length;

  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} style={{ maxWidth:780, margin:"0 auto" }}>
      <style>{`
        .notif-row:hover .notif-del-btn { opacity: 1 !important; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
      `}</style>

      {/* Page header */}
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:28, gap:16, flexWrap:"wrap" }}>
        <div>
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:6 }}>
            <h1 style={{ fontFamily:"var(--font-display)", fontSize:28, fontWeight:800, color:"var(--text-1)", letterSpacing:"-0.5px", margin:0 }}>
              Notifications
            </h1>
            {unreadCount > 0 && (
              <span style={{ background:"var(--indigo)", color:"#fff", fontSize:12, fontWeight:700, padding:"2px 9px", borderRadius:20 }}>
                {unreadCount}
              </span>
            )}
          </div>
          <p style={{ fontSize:14, color:"var(--text-2)" }}>Stay on top of deadlines, new matches, and tips</p>
        </div>

        <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
          {/* Refresh */}
          <button
            onClick={loadNotifications}
            disabled={loading}
            style={{ display:"flex", alignItems:"center", gap:6, padding:"8px 14px", borderRadius:"var(--r-md)", border:"1.5px solid var(--border)", background:"transparent", color:"var(--text-2)", fontWeight:600, fontSize:13, cursor:loading?"not-allowed":"pointer", fontFamily:"var(--font-body)", transition:"all .12s", opacity: loading ? 0.6 : 1 }}
            onMouseEnter={(e) => { if (!loading) { e.currentTarget.style.borderColor="var(--indigo)"; e.currentTarget.style.color="var(--indigo)"; }}}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor="var(--border)"; e.currentTarget.style.color="var(--text-2)"; }}>
            <RefreshCw size={14} style={{ animation: loading ? "spin 1s linear infinite" : "none" }} />
            Refresh
          </button>

          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              style={{ display:"flex", alignItems:"center", gap:6, padding:"8px 14px", borderRadius:"var(--r-md)", border:"1.5px solid var(--border)", background:"transparent", color:"var(--text-2)", fontWeight:600, fontSize:13, cursor:"pointer", fontFamily:"var(--font-body)", transition:"all .12s" }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor="var(--indigo)"; e.currentTarget.style.color="var(--indigo)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor="var(--border)"; e.currentTarget.style.color="var(--text-2)"; }}>
              <CheckCheck size={14} /> Mark all read
            </button>
          )}

          {notifications.length > 0 && (
            <button
              onClick={clearAll}
              style={{ display:"flex", alignItems:"center", gap:6, padding:"8px 14px", borderRadius:"var(--r-md)", border:"1.5px solid #fca5a5", background:"transparent", color:"var(--red)", fontWeight:600, fontSize:13, cursor:"pointer", fontFamily:"var(--font-body)", transition:"background .12s" }}
              onMouseEnter={(e) => e.currentTarget.style.background="var(--red-light)"}
              onMouseLeave={(e) => e.currentTarget.style.background="transparent"}>
              <Trash2 size={14} /> Clear all
            </button>
          )}
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div style={{ background:"#fef3c7", border:"1px solid #f0a500", borderRadius:10, padding:"10px 16px", marginBottom:16, fontSize:13, color:"#92400e", display:"flex", alignItems:"center", gap:8 }}>
          <AlertTriangle size={14} />
          {error}
        </div>
      )}

      {/* Stats strip */}
      <div style={{ display:"flex", gap:12, marginBottom:24, flexWrap:"wrap" }}>
        {[
          { label:"Unread",    value:unreadCount,          color:"var(--indigo)"  },
          { label:"Deadlines", value:deadlineCount,        color:"var(--amber)"   },
          { label:"Matches",   value:matchCount,           color:"var(--emerald)" },
          { label:"Total",     value:notifications.length, color:"var(--text-2)"  },
        ].map(({ label, value, color }) => (
          <div key={label} className="card" style={{ padding:"12px 18px", display:"flex", alignItems:"center", gap:10, minWidth:110 }}>
            <span style={{ fontFamily:"var(--font-display)", fontSize:22, fontWeight:800, color }}>{value}</span>
            <span style={{ fontSize:12.5, color:"var(--text-2)", fontWeight:500 }}>{label}</span>
          </div>
        ))}
      </div>

      {/* Main panel */}
      <div className="card" style={{ overflow:"hidden" }}>
        {/* Filter tabs */}
        <div style={{ display:"flex", borderBottom:"1px solid var(--border)", padding:"0 20px", overflowX:"auto" }}>
          {FILTERS.map((f) => (
            <button key={f} onClick={() => setActiveFilter(f)} style={{
              padding:"13px 14px", background:"none", border:"none",
              borderBottom: activeFilter === f ? "2px solid var(--indigo)" : "2px solid transparent",
              cursor:"pointer", fontSize:13.5, fontWeight:600, fontFamily:"var(--font-body)",
              color: activeFilter === f ? "var(--indigo)" : "var(--text-3)",
              marginBottom:-1, transition:"color .12s,border-color .12s", whiteSpace:"nowrap",
            }}>
              {f}
              {f === "Unread" && unreadCount > 0 && (
                <span style={{ marginLeft:6, background:"var(--indigo)", color:"#fff", fontSize:10, fontWeight:700, padding:"1px 6px", borderRadius:20 }}>
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <LoadingSkeleton />
        ) : filtered.length === 0 ? (
          <EmptyState filter={activeFilter} />
        ) : (
          <AnimatePresence mode="popLayout">
            {Object.entries(grouped).map(([dateLabel, notifs]) => (
              <div key={dateLabel}>
                <div style={{ padding:"10px 20px 6px", background:"var(--bg-surface-2)", borderBottom:"1px solid var(--border)" }}>
                  <span style={{ fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:".08em", color:"var(--text-3)" }}>
                    {dateLabel}
                  </span>
                </div>
                {notifs.map((n) => (
                  <NotifRow key={n.id} notif={n} onRead={markRead} onDelete={deleteNotif} />
                ))}
              </div>
            ))}
          </AnimatePresence>
        )}

        {/* Footer */}
        {!loading && filtered.length > 0 && (
          <div style={{ padding:"14px 20px", borderTop:"1px solid var(--border)", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
            <span style={{ fontSize:12.5, color:"var(--text-3)" }}>
              {filtered.length} notification{filtered.length !== 1 ? "s" : ""}
            </span>
            <a href="/settings/notifications" style={{ display:"flex", alignItems:"center", gap:5, fontSize:12.5, fontWeight:600, color:"var(--indigo)", textDecoration:"none" }}>
              <Settings size={13} /> Notification settings
            </a>
          </div>
        )}
      </div>
    </motion.div>
  );
}