import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { DollarSign, Clock, Globe, ChevronRight } from "lucide-react";
 
function getDaysLeft(d) {
  if (!d) return null;
  return Math.ceil((new Date(d) - new Date()) / 86400000);
}
 
export default function OpportunityCard({ opportunity }) {
  const navigate = useNavigate();
  const days = getDaysLeft(opportunity.deadline);
  return (
    <motion.div className="card" style={{ padding: 0, overflow: "hidden", cursor: "pointer" }}
      whileHover={{ y: -3, boxShadow: "var(--shadow-md)" }} transition={{ duration: .16 }}
      onClick={() => navigate(`/opportunities/${opportunity.id}`)}>
      <div style={{ height: 3, background: (opportunity.match_score ?? 50) >= 80 ? "var(--emerald)" : "var(--indigo)" }} />
      <div style={{ padding: "16px 18px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 8 }}>
          {opportunity.type && <span className="badge badge-indigo" style={{ fontSize: 10 }}>{opportunity.type}</span>}
          {days != null && days <= 30 && days >= 0 && <span className={`badge ${days <= 7 ? "badge-red" : "badge-amber"}`} style={{ fontSize: 10 }}>{days <= 7 ? `⚠ ${days}d` : `${days}d left`}</span>}
        </div>
        <h3 style={{ fontFamily: "var(--font-display)", fontSize: 14.5, fontWeight: 700, color: "var(--text-1)", lineHeight: 1.35, marginBottom: 12, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{opportunity.title}</h3>
        {[{ icon: DollarSign, v: opportunity.amount }, { icon: Globe, v: opportunity.host_country || opportunity.nationality_restriction }, { icon: Clock, v: opportunity.deadline ? new Date(opportunity.deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—" }].filter((r) => r.v).map(({ icon: Icon, v }) => (
          <div key={v} style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 5 }}>
            <Icon size={12} style={{ color: "var(--text-3)", flexShrink: 0 }} />
            <span style={{ fontSize: 12.5, color: "var(--text-2)", fontWeight: 500 }}>{v}</span>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", padding: "10px 18px", borderTop: "1px solid var(--border)", gap: 4 }}>
        <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--indigo)" }}>View details</span>
        <ChevronRight size={14} style={{ color: "var(--indigo)" }} />
      </div>
    </motion.div>
  );
}