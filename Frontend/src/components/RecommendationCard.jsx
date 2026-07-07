
import { motion } from "framer-motion";
import { BookmarkIcon, ExternalLink, Clock, DollarSign, Zap, MapPin, TrendingUp } from "lucide-react";
import { useNavigate } from "react-router-dom";

function getUrgency(deadline) {
  if (!deadline) return null;
  const days = Math.ceil((new Date(deadline) - new Date()) / 86400000);
  if (days < 0) return { label: "Expired", color: "#6b7280", bg: "#f3f4f6" };
  if (days <= 7) return { label: `${days}d left`, color: "#dc2626", bg: "#fef2f2" };
  if (days <= 30) return { label: `${days}d left`, color: "#d97706", bg: "#fffbeb" };
  return null;
}

function MatchRing({ score }) {
  const pct = Math.min(100, Math.max(0, score));
  const color = pct >= 80 ? "#10b981" : pct >= 60 ? "#f59e0b" : "#6b7280";
  return (
    <div
      style={{
        width: 44,
        height: 44,
        borderRadius: "50%",
        background: `conic-gradient(${color} ${pct}%, #f1f5f9 0)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        position: "relative",
      }}
    >
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: "50%",
          background: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 10,
          fontWeight: 700,
          color,
        }}
      >
        {pct}%
      </div>
    </div>
  );
}

// ── Card ─────────────────────────────────────────────────────────────────────
export default function RecommendationCard({ opportunity, onSave, isBookmarked }) {
  const navigate = useNavigate();
  const urgency = getUrgency(opportunity.deadline);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      whileHover={{ backgroundColor: "#f8fafc" }}
      transition={{ duration: 0.18 }}
      style={{
        padding: "16px 20px",
        display: "flex",
        alignItems: "center",
        gap: 14,
        cursor: "pointer",
        position: "relative",
        background: "#fff",
        transition: "background .15s",
      }}
    >
      {/* Match ring */}
      <MatchRing score={opportunity.match_score ?? 0} />

      {/* Main info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 8, flexWrap: "wrap" }}>
          <span
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: "#0f172a",
              lineHeight: 1.3,
              flex: 1,
              minWidth: 0,
            }}
          >
            {opportunity.title}
          </span>
          {urgency && (
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: urgency.color,
                background: urgency.bg,
                padding: "3px 8px",
                borderRadius: 20,
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                gap: 3,
              }}
            >
              <Clock size={9} /> {urgency.label}
            </span>
          )}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            marginTop: 6,
            flexWrap: "wrap",
          }}
        >
          {opportunity.amount && (
            <span
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                fontSize: 12,
                fontWeight: 600,
                color: "#059669",
              }}
            >
              <DollarSign size={12} />
              {opportunity.amount}
            </span>
          )}
          {opportunity.deadline && (
            <span
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                fontSize: 12,
                color: "#64748b",
              }}
            >
              <Clock size={12} />
              {new Date(opportunity.deadline).toLocaleDateString("en-GB", { day:"numeric", month:"short", year:"numeric" })}
            </span>
          )}
          {opportunity.host_country && (
            <span
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                fontSize: 11,
                color: "#8b5cf6",
                background: "#f5f3ff",
                padding: "2px 8px",
                borderRadius: 20,
                fontWeight: 600,
              }}
            >
              <MapPin size={10} />
              {opportunity.host_country}
            </span>
          )}
          {opportunity.type && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: "#4f46e5",
                background: "#eef2ff",
                padding: "2px 8px",
                borderRadius: 20,
              }}
            >
              {opportunity.type}
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onSave(opportunity.id);
          }}
          title={isBookmarked ? "Remove bookmark" : "Bookmark"}
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            border: "none",
            background: isBookmarked ? "#fef3c7" : "transparent",
            color: isBookmarked ? "#f59e0b" : "#94a3b8",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "background .15s, color .15s, transform .15s",
          }}
          onMouseEnter={(e) => {
            if (!isBookmarked) {
              e.currentTarget.style.background = "#fef3c7";
              e.currentTarget.style.color = "#f59e0b";
            }
            e.currentTarget.style.transform = "scale(1.1)";
          }}
          onMouseLeave={(e) => {
            if (!isBookmarked) {
              e.currentTarget.style.background = "transparent";
              e.currentTarget.style.color = "#94a3b8";
            }
            e.currentTarget.style.transform = "scale(1)";
          }}
        >
          <BookmarkIcon size={16} fill={isBookmarked ? "#f59e0b" : "none"} />
        </button>

        <button
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/opportunities/${opportunity.id}`);
          }}
          title="View details"
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            border: "none",
            background: "transparent",
            color: "#94a3b8",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "background .15s, color .15s, transform .15s",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "#eef2ff";
            e.currentTarget.style.color = "#4f46e5";
            e.currentTarget.style.transform = "scale(1.1)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.color = "#94a3b8";
            e.currentTarget.style.transform = "scale(1)";
          }}
        >
          <ExternalLink size={16} />
        </button>
      </div>
    </motion.div>
  );
}