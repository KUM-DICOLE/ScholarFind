import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ClipboardList, Plus, ExternalLink, Clock, DollarSign,
  Globe, Trash2, ChevronRight, X, CheckCircle, Circle,
  AlertCircle, Trophy, FileText, Calendar, TrendingUp, Filter
} from "lucide-react";
import { applicationAPI } from "../utils/application";   
 
// ── Demo data (fallback if API fails) 
const DEMO_APPLICATIONS = [
  { id: 1, opp_id: 1, title: "Commonwealth Shared Scholarship",         amount: "$18,000/yr", deadline: "2026-07-30", host_country: "UK",      stage: "In Progress", notes: "Need to get academic transcripts certified", added: "2026-05-20", match_score: 94 },
  { id: 2, opp_id: 2, title: "Mastercard Foundation Scholars Program",  amount: "Full Funding", deadline: "2026-08-15", host_country: "Various",stage: "Interested",  notes: "",                                             added: "2026-05-25", match_score: 88 },
  { id: 3, opp_id: 4, title: "Chevening Scholarships",                  amount: "Full Funding", deadline: "2026-11-01", host_country: "UK",     stage: "Interested",  notes: "Need 2 referees",                              added: "2026-05-28", match_score: 79 },
  { id: 4, opp_id: 5, title: "DAAD Scholarship — Developing Countries", amount: "€1,200/month", deadline: "2026-09-30", host_country: "Germany",stage: "Submitted",   notes: "Submitted May 15. Awaiting acknowledgement.",  added: "2026-05-01", match_score: 75 },
  { id: 5, opp_id: 6, title: "Fulbright Foreign Student Program",       amount: "Full Funding", deadline: "2026-10-15", host_country: "USA",    stage: "Awaiting",    notes: "Interview scheduled for June 20.",             added: "2026-04-10", match_score: 72 },
];
 
const STAGES = ["Interested", "In Progress", "Submitted", "Awaiting", "Accepted", "Rejected"];
 
const STAGE_CONFIG = {
  Interested:  { color: "#64748b", bg: "#f1f5f9",              icon: Circle,       label: "Interested" },
  "In Progress":{ color: "var(--indigo)", bg: "var(--indigo-light)", icon: FileText, label: "In Progress" },
  Submitted:   { color: "#0891b2", bg: "#ecfeff",              icon: CheckCircle,  label: "Submitted" },
  Awaiting:    { color: "var(--amber)", bg: "var(--amber-light)", icon: Clock,      label: "Awaiting" },
  Accepted:    { color: "var(--emerald)", bg: "var(--emerald-light)", icon: Trophy, label: "Accepted 🎉" },
  Rejected:    { color: "var(--red)",    bg: "var(--red-light)",    icon: X,        label: "Rejected" },
};
 
function getDaysLeft(d) {
  if (!d) return null;
  return Math.ceil((new Date(d) - new Date()) / 86400000);
}
 
// ── Kanban column ────────────────────────────────────────────────────────────
function KanbanCol({ stage, apps, onMove, onDelete, onEditNote }) {
  const cfg = STAGE_CONFIG[stage];
  const Icon = cfg.icon;
  return (
    <div style={{ minWidth: 230, maxWidth: 260, flex: "0 0 230px", display: "flex", flexDirection: "column", gap: 0 }}>
      {/* Column header */}
      <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 14px", background: cfg.bg, borderRadius: "var(--r-md) var(--r-md) 0 0", border: "1.5px solid", borderColor: cfg.bg === "var(--bg-surface-2)" ? "var(--border)" : cfg.bg, borderBottom: "none" }}>
        <Icon size={14} style={{ color: cfg.color, flexShrink: 0 }} />
        <span style={{ fontSize: 12.5, fontWeight: 700, color: cfg.color }}>{stage}</span>
        <span style={{ marginLeft: "auto", fontSize: 11, fontWeight: 700, background: cfg.color, color: "#fff", padding: "1px 7px", borderRadius: 20 }}>{apps.length}</span>
      </div>
 
      {/* Cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: 0, border: "1.5px solid var(--border)", borderTop: "none", borderRadius: "0 0 var(--r-md) var(--r-md)", background: "var(--bg-surface)", minHeight: 120, overflow: "hidden" }}>
        <AnimatePresence>
          {apps.map((app, i) => (
            <motion.div key={app.id} layout
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: .95 }} transition={{ duration: .18 }}
              style={{ padding: "12px 14px", borderBottom: i < apps.length - 1 ? "1px solid var(--border)" : "none" }}>
 
              <div style={{ fontFamily: "var(--font-display)", fontSize: 12.5, fontWeight: 700, color: "var(--text-1)", lineHeight: 1.3, marginBottom: 6, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                {app.title}
              </div>
 
              <div style={{ display: "flex", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
                <span style={{ fontSize: 11, color: "var(--emerald)", fontWeight: 600, display: "flex", alignItems: "center", gap: 3 }}>
                  <DollarSign size={10} />{app.amount}
                </span>
                {(() => { const d = getDaysLeft(app.deadline); return d != null && d <= 30 && d >= 0 ? (
                  <span style={{ fontSize: 10, fontWeight: 700, color: d <= 7 ? "var(--red)" : "var(--amber)", background: d <= 7 ? "var(--red-light)" : "var(--amber-light)", padding: "1px 6px", borderRadius: 20 }}>
                    {d <= 7 ? `⚠ ${d}d` : `${d}d left`}
                  </span>
                ) : null; })()}
              </div>
 
              {app.notes && (
                <p style={{ fontSize: 11.5, color: "var(--text-3)", lineHeight: 1.5, marginBottom: 8, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{app.notes}</p>
              )}
 
              {/* Move buttons */}
              <div style={{ display: "flex", gap: 4 }}>
                {STAGES.indexOf(stage) < STAGES.length - 1 && (
                  <button onClick={() => onMove(app.id, STAGES[STAGES.indexOf(stage) + 1])}
                    style={{ flex: 1, fontSize: 10, fontWeight: 700, padding: "4px 0", borderRadius: "var(--r-xs)", border: "none", background: "var(--indigo-light)", color: "var(--indigo)", cursor: "pointer", fontFamily: "var(--font-body)", transition: "background .12s" }}>
                    → {STAGES[STAGES.indexOf(stage) + 1]}
                  </button>
                )}
                <button onClick={() => onDelete(app.id)}
                  style={{ width: 26, padding: "4px", borderRadius: "var(--r-xs)", border: "none", background: "var(--red-light)", color: "var(--red)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "background .12s" }}>
                  <Trash2 size={11} />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {apps.length === 0 && (
          <div style={{ padding: 16, textAlign: "center", color: "var(--text-3)", fontSize: 12 }}>No applications</div>
        )}
      </div>
    </div>
  );
}
 
// ── List row ─────────────────────────────────────────────────────────────────
function ListRow({ app, onMove, onDelete, onNoteChange }) {
  const navigate = useNavigate();
  const cfg = STAGE_CONFIG[app.stage];
  const StageIcon = cfg.icon;
  const days = getDaysLeft(app.deadline);
 
  return (
    <motion.tr layout exit={{ opacity: 0 }} transition={{ duration: .15 }}
      style={{ borderBottom: "1px solid var(--border)", cursor: "pointer" }}
      onClick={() => navigate(`/opportunities/${app.opp_id}`)}>
      <td style={{ padding: "14px 20px" }}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 13.5, fontWeight: 700, color: "var(--text-1)", marginBottom: 3 }}>{app.title}</div>
        {app.notes && <div style={{ fontSize: 11.5, color: "var(--text-3)", maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{app.notes}</div>}
      </td>
      <td style={{ padding: "14px 12px", whiteSpace: "nowrap" }}>
        <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--emerald)" }}>{app.amount}</span>
      </td>
      <td style={{ padding: "14px 12px" }}>
        <span style={{ fontSize: 12.5, color: "var(--text-2)", display: "flex", alignItems: "center", gap: 4 }}>
          {app.deadline}
          {days != null && days <= 14 && days >= 0 && <span style={{ fontSize: 10, fontWeight: 700, color: "var(--red)", background: "var(--red-light)", padding: "1px 5px", borderRadius: 10 }}>!{days}d</span>}
        </span>
      </td>
      <td style={{ padding: "14px 12px" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 700, color: cfg.color, background: cfg.bg, padding: "4px 10px", borderRadius: 20 }}>
          <StageIcon size={12} /> {app.stage}
        </span>
      </td>
      <td style={{ padding: "14px 12px" }}>
        <select value={app.stage}
          onChange={(e) => { e.stopPropagation(); onMove(app.id, e.target.value); }}
          onClick={(e) => e.stopPropagation()}
          style={{ padding: "5px 8px", borderRadius: "var(--r-xs)", border: "1.5px solid var(--border)", fontFamily: "var(--font-body)", fontSize: 12, color: "var(--text-1)", background: "var(--bg-surface)", cursor: "pointer", outline: "none" }}>
          {STAGES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </td>
      <td style={{ padding: "14px 16px" }} onClick={(e) => e.stopPropagation()}>
        <button onClick={() => onDelete(app.id)} style={{ width: 28, height: 28, borderRadius: "var(--r-xs)", border: "none", background: "none", color: "var(--text-3)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "color .12s, background .12s" }}
          onMouseEnter={(e) => { e.currentTarget.style.color = "var(--red)"; e.currentTarget.style.background = "var(--red-light)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = "var(--text-3)"; e.currentTarget.style.background = "none"; }}>
          <Trash2 size={14} />
        </button>
      </td>
    </motion.tr>
  );
}
 
export default function Applications() {
  const navigate = useNavigate();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("list"); 
  const [stageFilter, setStageFilter] = useState("All");
 
  useEffect(() => {
    applicationAPI.list()
      .then((res) => {
        setApps(res.data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load applications:", err);
        // Fallback to demo data so the UI isn't empty
        setApps(DEMO_APPLICATIONS);
        setLoading(false);
      });
  }, []);
 
  const moveApp = async (id, newStage) => {
    try {
      await applicationAPI.update(id, { stage: newStage });
      setApps((prev) => prev.map((a) => a.id === id ? { ...a, stage: newStage } : a));
    } catch (err) {
      console.error("Failed to update stage:", err);
    }
  };
 
  const deleteApp = async (id) => {
    try {
      await applicationAPI.delete(id);
      setApps((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      console.error("Failed to delete application:", err);
    }
  };
 
  const filtered = stageFilter === "All" ? apps : apps.filter((a) => a.stage === stageFilter);
 
  const stageCounts = STAGES.reduce((acc, s) => {
    acc[s] = apps.filter((a) => a.stage === s).length;
    return acc;
  }, {});
 
  // Summary stats
  const accepted   = apps.filter((a) => a.stage === "Accepted").length;
  const submitted  = apps.filter((a) => a.stage === "Submitted" || a.stage === "Awaiting").length;
  const active     = apps.filter((a) => !["Accepted","Rejected"].includes(a.stage)).length;
 
  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "60vh" }}>
        <div style={{ width: 40, height: 40, border: "3px solid var(--border)", borderTopColor: "var(--indigo)", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }
 
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
 
      {/* Page header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 28, gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 800, color: "var(--text-1)", letterSpacing: "-0.5px", marginBottom: 6 }}>My Applications</h1>
          <p style={{ fontSize: 14, color: "var(--text-2)" }}>Track every scholarship from interest to acceptance</p>
        </div>
        <button className="btn-primary" onClick={() => navigate("/opportunities")}>
          <Plus size={15} /> Add from Scholarships
        </button>
      </div>
 
      {/* Stats row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 24 }}>
        {[
          { label: "Tracking",   value: apps.length,  color: "var(--indigo)", icon: ClipboardList },
          { label: "Active",     value: active,        color: "#0891b2",       icon: TrendingUp },
          { label: "Submitted",  value: submitted,     color: "var(--amber)",  icon: FileText },
          { label: "Accepted",   value: accepted,      color: "var(--emerald)",icon: Trophy },
        ].map(({ label, value, color, icon: Icon }) => (
          <div key={label} className="card" style={{ padding: "16px 18px", display: "flex", alignItems: "center", gap: 12, overflow: "hidden", position: "relative" }}>
            <div style={{ width: 40, height: 40, borderRadius: "var(--r-sm)", background: color + "18", display: "flex", alignItems: "center", justifyContent: "center", color, flexShrink: 0 }}>
              <Icon size={18} />
            </div>
            <div>
              <span style={{ display: "block", fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 800, color, lineHeight: 1 }}>{value}</span>
              <span style={{ fontSize: 12.5, color: "var(--text-2)", marginTop: 2, display: "block" }}>{label}</span>
            </div>
          </div>
        ))}
      </div>
 
      {/* Toolbar */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
        {/* Stage filter */}
        <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
          {["All", ...STAGES].map((s) => (
            <button key={s} onClick={() => setStageFilter(s)} style={{
              padding: "5px 12px", borderRadius: 20, whiteSpace: "nowrap",
              border: "1.5px solid", fontFamily: "var(--font-body)",
              borderColor: stageFilter === s ? (STAGE_CONFIG[s]?.color || "var(--indigo)") : "var(--border)",
              background: stageFilter === s ? (STAGE_CONFIG[s]?.bg || "var(--indigo-light)") : "transparent",
              color: stageFilter === s ? (STAGE_CONFIG[s]?.color || "var(--indigo)") : "var(--text-2)",
              fontSize: 12.5, fontWeight: 600, cursor: "pointer", transition: "all .12s",
            }}>
              {s}{s !== "All" && stageCounts[s] > 0 && ` (${stageCounts[s]})`}
            </button>
          ))}
        </div>
 
        {/* View toggle */}
        <div style={{ marginLeft: "auto", display: "flex", gap: 2, background: "var(--bg-surface)", border: "1.5px solid var(--border)", borderRadius: "var(--r-sm)", padding: 3, flexShrink: 0 }}>
          {[{ id: "list", label: "List" }, { id: "kanban", label: "Kanban" }].map(({ id, label }) => (
            <button key={id} onClick={() => setView(id)} style={{ padding: "5px 12px", borderRadius: "var(--r-xs)", border: "none", background: view === id ? "var(--indigo)" : "transparent", color: view === id ? "#fff" : "var(--text-2)", fontSize: 12.5, fontWeight: 600, cursor: "pointer", fontFamily: "var(--font-body)", transition: "all .12s" }}>{label}</button>
          ))}
        </div>
      </div>
 
      {/* Empty state */}
      {apps.length === 0 && (
        <div className="card" style={{ padding: "72px 20px", textAlign: "center" }}>
          <div style={{ width: 60, height: 60, borderRadius: "50%", background: "var(--indigo-light)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--indigo)", margin: "0 auto 16px" }}>
            <ClipboardList size={26} />
          </div>
          <h3 style={{ fontFamily: "var(--font-display)", fontSize: 17, fontWeight: 800, color: "var(--text-1)", marginBottom: 8 }}>No applications yet</h3>
          <p style={{ fontSize: 13.5, color: "var(--text-2)", maxWidth: 300, margin: "0 auto 20px", lineHeight: 1.7 }}>Start tracking scholarships by adding them from the Scholarships page.</p>
          <button className="btn-primary" onClick={() => navigate("/opportunities")}>
            <Plus size={14} /> Browse Scholarships
          </button>
        </div>
      )}
 
      {/* ── List view ── */}
      <AnimatePresence mode="wait">
        {view === "list" && filtered.length > 0 && (
          <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="card" style={{ overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "var(--bg-surface-2)", borderBottom: "1px solid var(--border)" }}>
                  {["Scholarship", "Amount", "Deadline", "Stage", "Move To", ""].map((h) => (
                    <th key={h} style={{ padding: "10px 12px", textAlign: "left", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em", color: "var(--text-3)", whiteSpace: "nowrap" }}>
                      {h === "Scholarship" ? <span style={{ paddingLeft: 8 }}>{h}</span> : h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {filtered.map((app) => (
                    <ListRow key={app.id} app={app} onMove={moveApp} onDelete={deleteApp} />
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </motion.div>
        )}
 
        {/* ── Kanban view ── */}
        {view === "kanban" && filtered.length > 0 && (
          <motion.div key="kanban" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ display: "flex", gap: 14, overflowX: "auto", paddingBottom: 12 }}>
            {STAGES.map((stage) => (
              <KanbanCol key={stage} stage={stage}
                apps={apps.filter((a) => a.stage === stage && (stageFilter === "All" || stageFilter === stage))}
                onMove={moveApp} onDelete={deleteApp} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}