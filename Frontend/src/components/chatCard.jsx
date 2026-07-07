import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bookmark, ExternalLink, CheckCircle, Globe, Clock } from "lucide-react";
import { motion } from "framer-motion";
import api from "../utils/application";

export default function ChatCard({ rec, onSave, isBookmarked }) {
  const navigate  = useNavigate();
  const isWeb     = rec.source === "web";
  const score     = rec.match_score ?? 0;
  const scoreCol  = score >= 80 ? "#059669" : score >= 60 ? "#d97706" : "#94a3b8";

  const [saving,  setSaving]  = useState(false);
  const [savedId, setSavedId] = useState(isWeb ? null : rec.id);  // DB id once saved
  const [bookmarked, setBookmarked] = useState(isBookmarked);

  const daysLeft = rec.deadline && !["Rolling", "Varies"].includes(rec.deadline)
    ? Math.ceil((new Date(rec.deadline) - new Date()) / 86400000)
    : null;

  const urgencyColor = daysLeft == null ? "#6b7280"
    : daysLeft <= 7  ? "#dc2626"
    : daysLeft <= 30 ? "#d97706"
    : "#059669";

  // ── Save web result → DB → bookmark ───────────────────────────────────────
  const handleSave = async () => {
    if (saving) return;

    // Already in DB — just toggle bookmark
    if (savedId) {
      onSave && onSave(savedId);
      setBookmarked(b => !b);
      return;
    }

    setSaving(true);
    try {
      // 1. Upsert into Opportunity table
      const { data } = await api.post("opportunities/save-external/", {
        title:        rec.title,
        amount:       rec.amount       || "",
        deadline:     rec.deadline     || null,
        host_country: rec.host_country || "Various",
        type:         rec.type         || "Unknown",
        description:  rec.description  || "",
        url:          rec.url          || "",
        source:       "web",
      });

      setSavedId(data.id);

      // 2. Bookmark it
      await api.post("dashboard/bookmarks/", { opportunity_id: data.id });
      setBookmarked(true);
    } catch (e) {
      console.error("Save failed:", e);
    } finally {
      setSaving(false);
    }
  };

  // ── Navigate to detail page ────────────────────────────────────────────────
  const handleDetails = () => {
    if (savedId) {
      navigate(`/opportunities/${savedId}`);
    } else if (rec.url) {
      window.open(rec.url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="ml-10 bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
      style={{ maxWidth: 340 }}
    >
      {/* Match progress bar */}
      <div className="h-1 bg-gray-100">
        <div className="h-full transition-all duration-700"
          style={{ width: `${score}%`, background: scoreCol }} />
      </div>

      <div className="px-4 pt-3 pb-1">
        {/* Type badge */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600">
            {rec.type || "Scholarship"}
          </span>
          {isWeb && (
            <span className="text-[10px] font-bold text-sky-600 bg-sky-50 border border-sky-100 px-1.5 py-0.5 rounded-full flex items-center gap-1">
              <Globe size={9} /> Web
            </span>
          )}
        </div>

        {/* Title */}
        <p className="text-[13.5px] font-bold text-gray-900 leading-snug mb-1">
          {rec.title}
        </p>

        {/* Match score bar (like opportunities page) */}
        <div className="flex items-center gap-2 mb-2">
          <div className="flex-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${score}%`, background: scoreCol }} />
          </div>
          <span className="text-[11px] font-bold shrink-0" style={{ color: scoreCol }}>
            {score}%
          </span>
        </div>

        {/* Meta grid — mirrors the opportunities card */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11.5px] text-gray-500 mb-3">
          {rec.amount && (
            <span className="flex items-center gap-1">
              <span className="text-gray-400">$</span>
              <span className="font-semibold text-gray-700 truncate">{rec.amount}</span>
            </span>
          )}
          {rec.host_country && (
            <span className="flex items-center gap-1">
              <Globe size={11} className="text-gray-400 shrink-0" />
              <span className="truncate">{rec.host_country}</span>
            </span>
          )}
          {rec.study_level && (
            <span className="flex items-center gap-1">
              <span className="text-gray-400">🎓</span>
              <span className="truncate">{rec.study_level}</span>
            </span>
          )}
          {rec.deadline && (
            <span className="flex items-center gap-1" style={{ color: urgencyColor }}>
              <Clock size={11} className="shrink-0" />
              <span className="font-medium truncate">
                {daysLeft != null
                  ? daysLeft < 0   ? "Expired"
                  : daysLeft === 0 ? "Today!"
                  : `${daysLeft}d left`
                  : rec.deadline}
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Action buttons — exactly like opportunities page */}
      <div className="flex border-t border-gray-100">
        <button
          onClick={handleSave}
          disabled={saving}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[12px] font-semibold
                      border-r border-gray-100 transition-colors disabled:opacity-50 ${
            bookmarked
              ? "text-amber-600 bg-amber-50"
              : "text-gray-500 hover:text-amber-500 hover:bg-amber-50"
          }`}
        >
          {saving ? (
            <span className="text-[11px]">Saving…</span>
          ) : bookmarked ? (
            <><CheckCircle size={13} /> Saved</>
          ) : (
            <><Bookmark size={13} fill={bookmarked ? "currentColor" : "none"} /> Save</>
          )}
        </button>

        <button
          onClick={handleDetails}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[12px] font-semibold
                     text-indigo-600 hover:bg-indigo-50 transition-colors"
        >
          <ExternalLink size={13} />
          {savedId ? "Details" : "Open"}
        </button>
      </div>
    </motion.div>
  );
}