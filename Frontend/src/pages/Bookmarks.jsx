import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Bookmark, Trash2, ExternalLink, Clock, DollarSign,
  Globe, Search, BookOpen
} from "lucide-react";
import api from "../utils/api";   

const DEMO_BOOKMARKS = [
  {
    id: 1, opportunity_id: 1,
    opportunity: { id: 1, title: "Commonwealth Shared Scholarship", amount: "$18,000/yr", deadline: "2026-07-30", type: "Full Funding", study_level: "Masters/PhD", host_country: "UK", match_score: 94, nationality_restriction: "Commonwealth" },
  },
  {
    id: 2, opportunity_id: 2,
    opportunity: { id: 2, title: "Mastercard Foundation Scholars Program", amount: "Full Funding", deadline: "2026-08-15", type: "Full Funding", study_level: "Undergraduate", host_country: "Various", match_score: 88, nationality_restriction: "Africa" },
  },
  {
    id: 3, opportunity_id: 4,
    opportunity: { id: 4, title: "Chevening Scholarships", amount: "Full Funding", deadline: "2026-11-01", type: "Full Funding", study_level: "Masters", host_country: "UK", match_score: 79, nationality_restriction: "Eligible Countries" },
  },
];

function getDaysLeft(d) {
  if (!d) return null;
  return Math.ceil((new Date(d) - new Date()) / 86400000);
}

function EmptyState() {
  const navigate = useNavigate();
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "80px 20px", textAlign: "center" }}>
      <div style={{ width: 72, height: 72, borderRadius: "50%", background: "var(--indigo-light)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--indigo)", marginBottom: 20 }}>
        <Bookmark size={30} />
      </div>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 800, color: "var(--text-1)", marginBottom: 8 }}>No saved scholarships yet</h2>
      <p style={{ fontSize: 14, color: "var(--text-2)", maxWidth: 320, lineHeight: 1.7, marginBottom: 24 }}>
        Browse scholarships and hit the save button to keep track of your top opportunities.
      </p>
      <button className="btn-primary" onClick={() => navigate("/opportunities")}>
        <Search size={15} /> Browse Scholarships
      </button>
    </div>
  );
}

function BookmarkCard({ bookmark, onRemove }) {
  const navigate  = useNavigate();
  const opp       = bookmark.opportunity || bookmark;
  const days      = getDaysLeft(opp?.deadline);
  const [removing, setRemoving] = useState(false);

  const handleRemove = async () => {
    setRemoving(true);
    await onRemove(bookmark.opportunity_id ?? opp?.id);
  };

  return (
    <motion.div
      className="card"
      style={{ overflow: "hidden" }}
      layout
      exit={{ opacity: 0, scale: .95, y: -8 }}
      transition={{ duration: .2 }}
    >
      {/* Colour accent bar */}
      <div style={{ height: 3, background: (opp?.match_score ?? 0) >= 80 ? "var(--emerald)" : (opp?.match_score ?? 0) >= 60 ? "var(--indigo)" : "var(--text-3)" }} />

      <div style={{ padding: "16px 18px" }}>
        {/* Title + match score */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 7 }}>
              {opp?.type && <span className="badge badge-indigo" style={{ fontSize: 10 }}>{opp.type}</span>}
              {days != null && days <= 30 && days >= 0 && (
                <span className={`badge ${days <= 7 ? "badge-red" : "badge-amber"}`} style={{ fontSize: 10 }}>
                  {days <= 7 ? `⚠ ${days}d left` : `🕐 ${days}d left`}
                </span>
              )}
            </div>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 700, color: "var(--text-1)", lineHeight: 1.3 }}>
              {opp?.title ?? "Untitled Scholarship"}
            </h3>
          </div>
          {opp?.match_score && (
            <div style={{ flexShrink: 0, textAlign: "center", background: opp.match_score >= 80 ? "var(--emerald-light)" : "var(--indigo-light)", borderRadius: "var(--r-sm)", padding: "6px 10px" }}>
              <div style={{ fontSize: 15, fontWeight: 800, color: opp.match_score >= 80 ? "var(--emerald)" : "var(--indigo)", lineHeight: 1 }}>{opp.match_score}%</div>
              <div style={{ fontSize: 9, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".06em", color: "var(--text-3)", marginTop: 1 }}>Match</div>
            </div>
          )}
        </div>

        {/* Info grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 12px", marginBottom: 14 }}>
          {[
            { icon: DollarSign, value: opp?.amount },
            { icon: Globe,      value: opp?.host_country },
            { icon: BookOpen,   value: opp?.study_level },
            { icon: Clock,      value: opp?.deadline ? new Date(opp.deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—" },
          ].map(({ icon: Icon, value }) => value && (
            <div key={value} style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <Icon size={11} style={{ color: "var(--text-3)", flexShrink: 0 }} />
              <span style={{ fontSize: 12.5, color: "var(--text-2)", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{value}</span>
            </div>
          ))}
        </div>

        {/* Action buttons */}
        <div style={{ display: "flex", gap: 8 }}>
          <button
            className="btn-primary"
            style={{ flex: 1, justifyContent: "center", padding: "8px 12px", fontSize: 13 }}
            onClick={() => navigate(`/opportunities/${opp?.id}`)}
          >
            <ExternalLink size={13} /> View Details
          </button>

          {opp?.url && (
            <button
              onClick={() => window.open(opp.url, "_blank", "noopener,noreferrer")}
              style={{ padding: "8px 12px", borderRadius: "var(--r-md)", border: "1.5px solid var(--indigo)", background: "var(--indigo-light)", color: "var(--indigo)", cursor: "pointer", display: "flex", alignItems: "center", gap: 5, fontWeight: 600, fontSize: 13, fontFamily: "var(--font-body)" }}
            >
              <ExternalLink size={13} /> Apply
            </button>
          )}

          <button
            onClick={handleRemove}
            disabled={removing}
            style={{ padding: "8px 12px", borderRadius: "var(--r-md)", border: "1.5px solid #fca5a5", background: removing ? "var(--red-light)" : "transparent", color: "var(--red)", cursor: removing ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 5, fontWeight: 600, fontSize: 13, fontFamily: "var(--font-body)", transition: "background .12s" }}
            onMouseEnter={(e) => !removing && (e.currentTarget.style.background = "var(--red-light)")}
            onMouseLeave={(e) => !removing && (e.currentTarget.style.background = "transparent")}
          >
            <Trash2 size={13} /> {removing ? "Removing…" : "Remove"}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default function Bookmarks() {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState(null);
  const [search,    setSearch]    = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        // ── Fixed URL: was "dashboard/bookmarks/" ──────────────────────────
        const res = await api.get("/bookmarks/");
        // Handle plain array and DRF paginated { results: [...] } shape
        const list = Array.isArray(res.data) ? res.data : (res.data.results ?? []);
        setBookmarks(list);
      } catch (err) {
        console.error("Bookmarks fetch error:", err.response?.status, err.response?.data);
        setError(err.response?.status);
        setBookmarks(DEMO_BOOKMARKS);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const removeBookmark = async (oppId) => {
    setBookmarks((prev) =>
      prev.filter((b) => (b.opportunity_id ?? b.opportunity?.id) !== oppId)
    );
    try {
      await api.delete(`/bookmarks/${oppId}/`);
    } catch (err) {
      console.error("Remove bookmark error:", err.response?.status, err.response?.data);
      try {
        const res = await api.get("/bookmarks/");
        const list = Array.isArray(res.data) ? res.data : (res.data.results ?? []);
        setBookmarks(list);
      } catch {}
    }
  };

  const filtered = bookmarks.filter((b) => {
    const title = b.opportunity?.title ?? b.title ?? "";
    return !search || title.toLowerCase().includes(search.toLowerCase());
  });

  const stats = [
    {
      label: "Total Saved",
      value: bookmarks.length,
      color: "var(--indigo)",
    },
    {
      label: "Expiring Soon",
      value: bookmarks.filter((b) => {
        const d = getDaysLeft(b.opportunity?.deadline ?? b.deadline);
        return d != null && d <= 30 && d >= 0;
      }).length,
      color: "var(--amber)",
    },
    {
      label: "Full Funding",
      value: bookmarks.filter((b) => (b.opportunity?.type ?? b.type) === "Full Funding").length,
      color: "var(--emerald)",
    },
  ];

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 320, gap: 12, color: "var(--text-3)" }}>
      <div style={{ width: 20, height: 20, border: "2px solid var(--indigo)", borderTopColor: "transparent", borderRadius: "50%", animation: "spin .7s linear infinite" }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      Loading saved scholarships…
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {/* ── Page header ──────────────────────────────────────────────────── */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 800, color: "var(--text-1)", letterSpacing: "-0.5px", marginBottom: 6 }}>
          Saved Scholarships
        </h1>
        <p style={{ fontSize: 14, color: "var(--text-2)" }}>Your personal shortlist of funding opportunities</p>
        {error === 401 && (
          <p style={{ fontSize: 13, color: "var(--red)", marginTop: 6 }}>
            ⚠ Authentication error — please log out and log back in.
          </p>
        )}
      </div>

      {/* ── Stats row ────────────────────────────────────────────────────── */}
      {bookmarks.length > 0 && (
        <div style={{ display: "flex", gap: 14, marginBottom: 24, flexWrap: "wrap" }}>
          {stats.map(({ label, value, color }) => (
            <div key={label} className="card" style={{ padding: "14px 20px", display: "flex", alignItems: "center", gap: 12, minWidth: 150 }}>
              <span style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 800, color }}>{value}</span>
              <span style={{ fontSize: 13, color: "var(--text-2)", fontWeight: 500 }}>{label}</span>
            </div>
          ))}
        </div>
      )}

      {/* ── Search filter ─────────────────────────────────────────────────── */}
      {bookmarks.length > 0 && (
        <div style={{ position: "relative", maxWidth: 360, marginBottom: 24 }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-3)", pointerEvents: "none" }} />
          <input
            className="input-field"
            style={{ paddingLeft: 38 }}
            placeholder="Filter saved scholarships…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      )}

      {/* ── Content ───────────────────────────────────────────────────────── */}
      {bookmarks.length === 0 ? (
        <EmptyState />
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--text-3)" }}>
          <Search size={32} style={{ marginBottom: 10, opacity: .35 }} />
          <p style={{ fontSize: 14 }}>No matches found for "{search}"</p>
        </div>
      ) : (
        <motion.div layout style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 18 }}>
          <AnimatePresence mode="popLayout">
            {filtered.map((bm, i) => (
              <motion.div
                key={bm.id ?? i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <BookmarkCard bookmark={bm} onRemove={removeBookmark} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </motion.div>
  );
}