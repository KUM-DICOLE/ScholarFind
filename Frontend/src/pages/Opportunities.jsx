
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Search, SlidersHorizontal, ChevronLeft, ChevronRight,
  DollarSign, Clock, Globe, BookOpen, ExternalLink, Bookmark,
  X, Filter, TrendingUp
} from "lucide-react";
import api from "../utils/api";   


const DEMO_OPPORTUNITIES = [
  // Scholarships
  { id: 1, category: "scholarship", title: "Commonwealth Shared Scholarship", amount: "$18,000/yr", deadline: "2026-07-30", type: "Full Funding", study_level: "Masters/PhD", nationality_restriction: "Commonwealth", match_score: 94, host_country: "UK", major_keywords: ["Engineering", "Computer Science"] },
  { id: 2, category: "scholarship", title: "Mastercard Foundation Scholars Program", amount: "Full Funding", deadline: "2026-08-15", type: "Full Funding", study_level: "Undergraduate", nationality_restriction: "Africa", match_score: 88, host_country: "Various", major_keywords: ["All Fields"] },
  { id: 3, category: "scholarship", title: "Aga Khan Foundation International Scholarship", amount: "Up to $25,000", deadline: "2026-06-20", type: "Merit + Need", study_level: "Masters", nationality_restriction: "Developing Countries", match_score: 82, host_country: "International", major_keywords: ["Development", "Social Sciences"] },
  { id: 4, category: "scholarship", title: "Chevening Scholarships", amount: "Full Funding", deadline: "2026-11-01", type: "Full Funding", study_level: "Masters", nationality_restriction: "Eligible Countries", match_score: 79, host_country: "UK", major_keywords: ["All Fields", "Leadership"] },
  { id: 5, category: "scholarship", title: "DAAD Scholarships for Developing Countries", amount: "€1,200/month", deadline: "2026-09-30", type: "Research Funding", study_level: "PhD/Postdoc", nationality_restriction: "Developing Countries", match_score: 75, host_country: "Germany", major_keywords: ["STEM", "Arts"] },
  { id: 6, category: "scholarship", title: "Fulbright Foreign Student Program", amount: "Full Funding", deadline: "2026-10-15", type: "Full Funding", study_level: "Masters/PhD", nationality_restriction: "Non-US Citizens", match_score: 72, host_country: "USA", major_keywords: ["All Fields"] },
  { id: 7, category: "scholarship", title: "Swedish Institute Study Scholarships", amount: "SEK 11,000/month", deadline: "2027-02-10", type: "Merit-Based", study_level: "Masters", nationality_restriction: "Select Countries", match_score: 68, host_country: "Sweden", major_keywords: ["Sustainability", "Tech"] },
  { id: 8, category: "scholarship", title: "Australia Awards Scholarships", amount: "Full Funding", deadline: "2026-08-30", type: "Full Funding", study_level: "Undergraduate/Masters", nationality_restriction: "Indo-Pacific Region", match_score: 65, host_country: "Australia", major_keywords: ["STEM", "Agriculture"] },
  { id: 9, category: "scholarship", title: "Erasmus Mundus Joint Masters", amount: "€1,400/month", deadline: "2027-01-15", type: "EU Funded", study_level: "Masters", nationality_restriction: "Non-EU Students", match_score: 61, host_country: "Europe", major_keywords: ["Various"] },
  // Internships
  { id: 10, category: "internship", title: "Software Engineering Internship – Google", amount: "$7,500/month", deadline: "2026-07-15", type: "Paid Internship", study_level: "Undergraduate/Master's", nationality_restriction: "Open to all", match_score: 85, host_country: "USA", major_keywords: ["Computer Science", "Software Engineering"], duration: "12 weeks" },
  { id: 11, category: "internship", title: "UNICEF Youth Internship Program", amount: "$1,500/month", deadline: "2026-08-01", type: "Paid Internship", study_level: "Undergraduate", nationality_restriction: "UNICEF member states", match_score: 78, host_country: "Various", major_keywords: ["Social Sciences", "Development"] },
  // Grants
  { id: 12, category: "grant", title: "National Geographic Early Career Grant", amount: "$10,000", deadline: "2026-09-30", type: "Research Grant", study_level: "PhD/Postdoc", nationality_restriction: "Worldwide", match_score: 72, host_country: "Various", major_keywords: ["Conservation", "Environmental Science"], duration: "1 year" },
  { id: 13, category: "grant", title: "Spencer Foundation Research Grant", amount: "$50,000", deadline: "2026-10-15", type: "Research Grant", study_level: "PhD/Postdoc", nationality_restriction: "US/Canada", match_score: 68, host_country: "USA", major_keywords: ["Education", "Social Sciences"] },
];

const FILTERS = {
  type:   ["Full Funding", "Merit-Based", "Need-Based", "Research Funding", "Paid Internship", "Research Grant"],
  level:  ["Undergraduate", "Masters", "PhD", "Postdoc"],
  region: ["Africa", "Asia", "Europe", "North America", "Global"],
};

function getDaysLeft(d) {
  if (!d) return null;
  return Math.ceil((new Date(d) - new Date()) / 86400000);
}

function MatchBar({ score }) {
  const color = score >= 80 ? "var(--emerald)" : score >= 60 ? "var(--amber)" : "var(--text-3)";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
      <div style={{ flex: 1, height: 4, background: "#e2e8f0", borderRadius: 4, overflow: "hidden" }}>
        <div style={{ width: `${score}%`, height: "100%", background: color, borderRadius: 4, transition: "width .4s ease" }} />
      </div>
      <span style={{ fontSize: 11, fontWeight: 700, color, minWidth: 30 }}>{score}%</span>
    </div>
  );
}

function OppCard({ opp, onSave, isBookmarked }) {
  const navigate = useNavigate();
  const days = getDaysLeft(opp.deadline);

  const getCategoryStyle = () => {
    if (opp.category === "internship") return { background: "var(--gold-light)",    color: "var(--gold-dark)" };
    if (opp.category === "grant")      return { background: "var(--emerald-light)", color: "var(--emerald)"   };
    return null;
  };
  const catStyle = getCategoryStyle();

  return (
    <motion.div
      className="card"
      style={{ padding: 0, overflow: "hidden", cursor: "pointer" }}
      whileHover={{ y: -3, boxShadow: "var(--shadow-md)" }}
      transition={{ duration: .16 }}
      onClick={() => navigate(`/opportunities/${opp.id}`)}
    >
      {/* Colour accent bar */}
      <div style={{ height: 3, background: opp.match_score >= 80 ? "var(--emerald)" : opp.match_score >= 60 ? "var(--indigo)" : "var(--text-3)" }} />

      <div style={{ padding: "18px 18px 14px" }}>
        {/* Badges */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 10 }}>
          {catStyle && (
            <span className="badge" style={{ fontSize: 10, ...catStyle, border: "none" }}>
              {opp.category}
            </span>
          )}
          {opp.type && <span className="badge badge-indigo" style={{ fontSize: 10 }}>{opp.type}</span>}
          {days != null && days <= 30 && days >= 0 && (
            <span className={`badge ${days <= 7 ? "badge-red" : "badge-amber"}`} style={{ fontSize: 10 }}>
              {days <= 7 ? `⚠ ${days}d` : `🕐 ${days}d`}
            </span>
          )}
        </div>

        <h3 style={{ fontFamily: "var(--font-display)", fontSize: 14.5, fontWeight: 700, color: "var(--text-1)", lineHeight: 1.35, marginBottom: 10, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
          {opp.title}
        </h3>

        <MatchBar score={opp.match_score} />

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 8px", marginTop: 12, fontSize: 12 }}>
          {[
            { icon: DollarSign, value: opp.amount },
            { icon: Globe,      value: opp.host_country },
            { icon: BookOpen,   value: opp.study_level },
            { icon: Clock,      value: opp.deadline ? new Date(opp.deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "—" },
          ].map(({ icon: Icon, value }) => (
            <div key={value} style={{ display: "flex", alignItems: "center", gap: 5, color: "var(--text-3)" }}>
              <Icon size={11} style={{ flexShrink: 0 }} />
              <span style={{ fontSize: 12, color: "var(--text-2)", fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{value}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", borderTop: "1px solid var(--border)" }}>
        <button
          onClick={(e) => { e.stopPropagation(); onSave(opp.id); }}
          style={{ flex: 1, padding: "9px 0", display: "flex", alignItems: "center", justifyContent: "center", gap: 5, background: "none", border: "none", borderRight: "1px solid var(--border)", cursor: "pointer", fontSize: 12, fontWeight: 600, color: isBookmarked ? "var(--gold-dark)" : "var(--text-3)", fontFamily: "var(--font-body)", transition: "color .12s,background .12s" }}
          onMouseEnter={(e) => e.currentTarget.style.background = "var(--bg-surface-2)"}
          onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
        >
          <Bookmark size={13} fill={isBookmarked ? "var(--gold)" : "none"} style={{ color: isBookmarked ? "var(--gold)" : undefined }} />
          {isBookmarked ? "Saved" : "Save"}
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); navigate(`/opportunities/${opp.id}`); }}
          style={{ flex: 1, padding: "9px 0", display: "flex", alignItems: "center", justifyContent: "center", gap: 5, background: "none", border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600, color: "var(--indigo)", fontFamily: "var(--font-body)", transition: "background .12s" }}
          onMouseEnter={(e) => e.currentTarget.style.background = "var(--indigo-light)"}
          onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
        >
          <ExternalLink size={13} /> Details
        </button>
      </div>
    </motion.div>
  );
}

export default function Opportunities() {
  const [opportunities, setOpportunities]   = useState([]);
  const [search, setSearch]                 = useState("");
  const [loading, setLoading]               = useState(false);
  const [webSearchUsed, setWebSearchUsed]   = useState(false);
  const [webNewCount, setWebNewCount]       = useState(0);
  const [webSearching, setWebSearching]     = useState(false); 
  const [page, setPage]                     = useState(1);
  const [totalPages, setTotalPages]         = useState(1);
  const [showFilters, setShowFilters]       = useState(false);
  const [activeFilters, setActiveFilters]   = useState({ type: [], level: [], region: [] });
  const [bookmarkedIds, setBookmarkedIds]   = useState(new Set());
  const [sortBy, setSortBy]                 = useState("match");
  const [category, setCategory]             = useState("scholarship");

  const categoryTabs = [
    { value: "scholarship", label: "Scholarships", activeColor: "var(--indigo)",  bgLight: "var(--indigo-light)"  },
    { value: "internship",  label: "Internships",  activeColor: "var(--gold)",    bgLight: "var(--gold-light)"    },
    { value: "grant",       label: "Grants",       activeColor: "var(--emerald)", bgLight: "var(--emerald-light)" },
  ];

  // ── Fetch opportunities ───────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setWebSearchUsed(false);
      setWebNewCount(0);
      setWebSearching(false);

      try {
        const params = new URLSearchParams({
          search:   search,
          page:     page,
          category: category,
          sort:     sortBy,
          ...(activeFilters.type[0]   && { type:   activeFilters.type[0]   }),
          ...(activeFilters.level[0]  && { level:  activeFilters.level[0]  }),
          ...(activeFilters.region[0] && { region: activeFilters.region[0] }),
        });

        const res = await api.get(`/opportunities/?${params}`);
        const data = res.data;
        setOpportunities(data.results ?? []);
        // Calculate total pages from DRF pagination count
        if (data.count != null) {
          setTotalPages(Math.max(1, Math.ceil(data.count / 12)));
        }

        // ── Web-search fallback indicator ─────────────────────────────────
        // The backend sets web_search_used:true when it had to call Gemini.
        // If results are still loading (backend is slow because Gemini is
        // working), we show a "searching the web…" sub-state.
        if (data.web_search_used) {
          setWebSearchUsed(true);
          setWebNewCount(data.web_new_count ?? 0);
        }

      } catch {
        // Fallback to demo data when the API is unreachable
        const filtered = DEMO_OPPORTUNITIES.filter((o) =>
          o.category === category &&
          (!search ||
            o.title.toLowerCase().includes(search.toLowerCase()) ||
            o.major_keywords?.some((m) => m.toLowerCase().includes(search.toLowerCase())))
        );
        setOpportunities(filtered);
        setTotalPages(1);
      } finally {
        setLoading(false);
        setWebSearching(false);
      }
    };

    // Debounce — wait 300 ms after the user stops typing
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [search, page, category, sortBy, activeFilters]);

  // ── Fetch bookmarked IDs ──────────────────────────────────────────────────
  useEffect(() => {
    const fetchBookmarks = async () => {
      try {
        const res = await api.get("/bookmarks/");
        const blist = Array.isArray(res.data) ? res.data : (res.data.results ?? []);
        setBookmarkedIds(new Set(blist.map((b) => b.opportunity_id)));
      } catch {}
    };
    fetchBookmarks();
  }, []);

  // ── Save / unsave bookmark ────────────────────────────────────────────────
  const handleSave = async (oppId) => {
    const isBookmarked = bookmarkedIds.has(oppId);

    // Optimistic update — button flips immediately, no waiting
    setBookmarkedIds((prev) => {
      const n = new Set(prev);
      isBookmarked ? n.delete(oppId) : n.add(oppId);
      return n;
    });

    try {
      if (isBookmarked) {
        await api.delete(`/bookmarks/${oppId}/`);
      } else {
        await api.post("/bookmarks/", { opportunity_id: oppId });
      }
    } catch {
      // API failed — revert the optimistic update
      setBookmarkedIds((prev) => {
        const n = new Set(prev);
        isBookmarked ? n.add(oppId) : n.delete(oppId);
        return n;
      });
    }
  };

  // ── Filter helpers ────────────────────────────────────────────────────────
  const toggleFilter = (cat, val) => {
    setActiveFilters((prev) => {
      const arr = prev[cat].includes(val)
        ? prev[cat].filter((x) => x !== val)
        : [...prev[cat], val];
      return { ...prev, [cat]: arr };
    });
    setPage(1);
  };

  const totalActive = Object.values(activeFilters).flat().length;

  // Sorting is now done server-side, but keep client-side as a fallback
  const sorted = [...opportunities].sort((a, b) =>
    sortBy === "match"
      ? b.match_score - a.match_score
      : new Date(a.deadline) - new Date(b.deadline)
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <style>{`
        .filter-drawer { background:var(--bg-surface); border:1px solid var(--border); border-radius:var(--r-lg); padding:20px; box-shadow:var(--shadow-md); }
        .filter-chip-sm { padding:5px 12px; border-radius:20px; font-size:12px; font-weight:600; border:1.5px solid var(--border); background:transparent; cursor:pointer; color:var(--text-2); transition:all .12s; font-family:var(--font-body); }
        .filter-chip-sm.active { background:var(--indigo); color:#fff; border-color:var(--indigo); }
        .filter-chip-sm:hover:not(.active) { border-color:var(--indigo); color:var(--indigo); }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
      `}</style>

      {/* ── Page header ──────────────────────────────────────────────────── */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
          <span className="badge badge-indigo" style={{ fontSize: 11 }}>
            <TrendingUp size={11} /> {opportunities.length} opportunities
          </span>
        </div>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 800, color: "var(--text-1)", letterSpacing: "-0.5px", marginBottom: 6 }}>
          All Opportunities
        </h1>
        <p style={{ fontSize: 14, color: "var(--text-2)" }}>Scholarships, internships &amp; grants – one place</p>
      </div>

      {/* ── Category tabs ─────────────────────────────────────────────────── */}
      <div style={{ display: "flex", gap: 10, marginBottom: 20, borderBottom: "1px solid var(--border)" }}>
        {categoryTabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => { setCategory(tab.value); setPage(1); }}
            style={{
              padding: "8px 20px",
              borderRadius: "var(--r-md) var(--r-md) 0 0",
              border: "none",
              borderBottom: category === tab.value ? `2px solid ${tab.activeColor}` : "2px solid transparent",
              background: "transparent",
              color: category === tab.value ? tab.activeColor : "var(--text-2)",
              fontWeight: 600, fontSize: 14, cursor: "pointer",
              transition: "all 0.12s", fontFamily: "var(--font-body)",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Toolbar ───────────────────────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 200, maxWidth: 400 }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-3)", pointerEvents: "none" }} />
          <input
            className="input-field"
            style={{ paddingLeft: 38 }}
            placeholder="Search by title, major, country…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        <button
          onClick={() => setShowFilters((p) => !p)}
          style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 16px", borderRadius: "var(--r-md)", border: "1.5px solid", borderColor: showFilters ? "var(--indigo)" : "var(--border)", background: showFilters ? "var(--indigo-light)" : "transparent", color: showFilters ? "var(--indigo)" : "var(--text-2)", fontWeight: 600, fontSize: 13.5, cursor: "pointer", fontFamily: "var(--font-body)", transition: "all .12s", position: "relative" }}
        >
          <Filter size={15} /> Filters
          {totalActive > 0 && (
            <span style={{ position: "absolute", top: -6, right: -6, width: 16, height: 16, borderRadius: "50%", background: "var(--indigo)", color: "#fff", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {totalActive}
            </span>
          )}
        </button>

        <select
          value={sortBy}
          onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
          style={{ padding: "9px 12px", borderRadius: "var(--r-md)", border: "1.5px solid var(--border)", fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-1)", background: "var(--bg-surface)", cursor: "pointer", outline: "none" }}
        >
          <option value="match">Sort: Best Match</option>
          <option value="deadline">Sort: Deadline</option>
        </select>
      </div>

      {/* ── Filter drawer ─────────────────────────────────────────────────── */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            className="filter-drawer"
            style={{ marginBottom: 20 }}
            initial={{ opacity: 0, height: 0, padding: 0 }}
            animate={{ opacity: 1, height: "auto", padding: 20 }}
            exit={{ opacity: 0, height: 0, padding: 0 }}
            transition={{ duration: .2 }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <span style={{ fontWeight: 700, fontSize: 14, color: "var(--text-1)" }}>Filter Opportunities</span>
              {totalActive > 0 && (
                <button
                  onClick={() => setActiveFilters({ type: [], level: [], region: [] })}
                  style={{ fontSize: 12, color: "var(--red)", background: "none", border: "none", cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}
                >
                  <X size={12} /> Clear all
                </button>
              )}
            </div>
            {Object.entries(FILTERS).map(([cat, options]) => (
              <div key={cat} style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--text-3)", marginBottom: 8 }}>{cat}</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                  {options.map((opt) => (
                    <button
                      key={opt}
                      className={`filter-chip-sm ${activeFilters[cat].includes(opt) ? "active" : ""}`}
                      onClick={() => toggleFilter(cat, opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Web-search banner ─────────────────────────────────────────────── */}
      {/* Shows when the backend had to call Gemini because DB had no results. */}
      <AnimatePresence>
        {webSearchUsed && webNewCount > 0 && !loading && (
          <motion.div
            key="web-banner"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: .2 }}
            style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "10px 16px", marginBottom: 16,
              borderRadius: "var(--r-md)",
              background: "var(--indigo-light)",
              border: "1px solid var(--indigo)",
              fontSize: 13, color: "var(--indigo)", fontWeight: 600,
            }}
          >
            <Globe size={14} style={{ flexShrink: 0 }} />
            <span>
              Found <strong>{webNewCount} new result{webNewCount !== 1 ? "s" : ""}</strong> from a live web search — added to your catalog.
            </span>
          </motion.div>
        )}

        {/* Shows while the backend is still waiting on Gemini (slow first search) */}
        {webSearching && loading && (
          <motion.div
            key="web-searching"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "10px 16px", marginBottom: 16,
              borderRadius: "var(--r-md)",
              background: "var(--bg-surface-2)",
              border: "1px solid var(--border)",
              fontSize: 13, color: "var(--text-2)", fontWeight: 500,
            }}
          >
            <div style={{ width: 13, height: 13, border: "2px solid var(--indigo)", borderTopColor: "transparent", borderRadius: "50%", animation: "spin .7s linear infinite", flexShrink: 0 }} />
            No saved results — searching the web for you…
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Grid / loading / empty state ─────────────────────────────────── */}
      {loading ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 300, gap: 12, color: "var(--text-3)" }}>
          <div style={{ width: 20, height: 20, border: "2px solid var(--indigo)", borderTopColor: "transparent", borderRadius: "50%", animation: "spin .7s linear infinite" }} />
          Loading…
        </div>
      ) : sorted.length === 0 ? (
        <div style={{ textAlign: "center", padding: "80px 20px", color: "var(--text-3)" }}>
          <Search size={40} style={{ marginBottom: 12, opacity: .35 }} />
          <p style={{ fontSize: 15, fontWeight: 600 }}>No {category}s found</p>
          <p style={{ fontSize: 13, marginTop: 6 }}>Try adjusting your search or filters</p>
        </div>
      ) : (
        <motion.div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 18 }}>
          <AnimatePresence>
            {sorted.map((opp, i) => (
              <motion.div
                key={opp.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <OppCard opp={opp} onSave={handleSave} isBookmarked={bookmarkedIds.has(opp.id)} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* ── Pagination ────────────────────────────────────────────────────── */}
      {totalPages > 1 && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 36 }}>
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="btn-ghost"
            style={{ padding: "8px 14px", opacity: page === 1 ? .4 : 1, display: "flex", alignItems: "center", gap: 5 }}
          >
            <ChevronLeft size={15} /> Prev
          </button>

          {[...Array(totalPages)].map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i + 1)}
              style={{ width: 36, height: 36, borderRadius: "var(--r-sm)", border: "1.5px solid", borderColor: page === i + 1 ? "var(--indigo)" : "var(--border)", background: page === i + 1 ? "var(--indigo)" : "transparent", color: page === i + 1 ? "#fff" : "var(--text-2)", fontWeight: 700, fontSize: 13.5, cursor: "pointer", fontFamily: "var(--font-body)", transition: "all .12s" }}
            >
              {i + 1}
            </button>
          ))}

          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="btn-ghost"
            style={{ padding: "8px 14px", opacity: page === totalPages ? .4 : 1, display: "flex", alignItems: "center", gap: 5 }}
          >
            Next <ChevronRight size={15} />
          </button>
        </div>
      )}
    </motion.div>
  );
}

