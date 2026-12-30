import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft, Bookmark, ExternalLink, Clock, DollarSign,
  GraduationCap, Globe, BookOpen, Users, CheckCircle,
  AlertCircle, Share2, ChevronRight, Calendar
} from "lucide-react";
import api from "../utils/api";

// Extended static data with category field
const STATIC_OPPORTUNITIES = {
  1: {
    id: 1, category: "scholarship", title: "Commonwealth Shared Scholarship", amount: "$18,000 / year",
    deadline: "2026-07-30", gpa_required: "3.5",
    major_keywords: ["Engineering", "Computer Science", "Health Sciences"],
    nationality_restriction: "Commonwealth Countries",
    study_level: "Masters / PhD", type: "Full Funding",
    host_country: "United Kingdom", duration: "1–3 Years",
    description: "The Commonwealth Scholarship Commission offers fully-funded scholarships for students from low and middle income Commonwealth countries to study in the UK. This prestigious award covers tuition, living costs, and return airfare, enabling exceptional students to pursue postgraduate studies at leading UK universities.",
    eligibility: ["Citizen of a Commonwealth country", "Holds a first or upper second-class honours degree", "Plans to return home after completing the scholarship", "Has not previously studied in a high-income country for a year or more"],
    benefits: ["Full tuition fees covered", "Monthly stipend £1,236/month", "Return airfare to the UK", "Thesis grant for PhD students", "Travel grants for fieldwork"],
    url: "https://cscuk.fcdo.gov.uk/", match_score: 94, organization: "Commonwealth Scholarship Commission", renewable: true,
  },
  2: {
    id: 2, category: "scholarship", title: "Mastercard Foundation Scholars Program", amount: "Full Funding",
    deadline: "2026-08-15", gpa_required: "3.2",
    major_keywords: ["All Fields", "STEM", "Business", "Social Sciences"],
    nationality_restriction: "African Countries",
    study_level: "Undergraduate / Masters", type: "Full Funding",
    host_country: "Various", duration: "2–4 Years",
    description: "The Mastercard Foundation Scholars Program enables young people from Africa with high potential but limited financial resources to pursue quality university education. The program partners with leading universities across Africa, Canada, the US, and the UK.",
    eligibility: ["African nationality", "Strong academic performance", "Demonstrated leadership and community service", "Financial need", "Committed to giving back to community"],
    benefits: ["Full tuition and mandatory fees", "Room and board", "Books and supplies allowance", "Health insurance", "Leadership and mentorship programs"],
    url: "https://mastercardfdn.org/", match_score: 88, organization: "Mastercard Foundation", renewable: true,
  },
  10: {
    id: 10, category: "internship", title: "Software Engineering Internship – Google", amount: "$7,500/month",
    deadline: "2026-07-15", gpa_required: "None",
    major_keywords: ["Computer Science", "Software Engineering"],
    nationality_restriction: "Open to all",
    study_level: "Undergraduate/Master's", type: "Paid Internship",
    host_country: "USA", duration: "12 weeks",
    description: "Join Google for a summer internship and work on real-world projects alongside experienced engineers. You'll gain hands-on experience in software development, collaborate with teams globally, and have access to Google's learning resources.",
    eligibility: ["Currently enrolled in a Bachelor's or Master's program", "Strong programming skills", "Authorised to work in the US"],
    benefits: ["Competitive salary ($7,500/month)", "Housing stipend", "Free meals", "Transportation allowance", "Mentorship program"],
    url: "https://careers.google.com/internships/", match_score: 85, organization: "Google", renewable: false,
  },
  12: {
    id: 12, category: "grant", title: "National Geographic Early Career Grant", amount: "$10,000",
    deadline: "2026-09-30", gpa_required: "None",
    major_keywords: ["Conservation", "Environmental Science", "Wildlife Biology"],
    nationality_restriction: "Worldwide",
    study_level: "PhD/Postdoc", type: "Research Grant",
    host_country: "Various", duration: "1 year",
    description: "The National Geographic Early Career Grant provides funding for early-career scientists and conservationists to conduct fieldwork. Projects should align with National Geographic's focus on science, exploration, and storytelling.",
    eligibility: ["Early-career researcher (within 5 years of degree)", "Proposal required", "Demonstrated experience in fieldwork"],
    benefits: ["Up to $10,000 for equipment and travel", "Mentorship from National Geographic", "Opportunity to publish findings"],
    url: "https://www.nationalgeographic.org/society/grants-funding/", match_score: 72, organization: "National Geographic Society", renewable: false,
  },
};

function getDaysLeft(deadline) {
  if (!deadline) return null;
  return Math.ceil((new Date(deadline) - new Date()) / 86400000);
}

function DeadlineBadge({ deadline }) {
  const days = getDaysLeft(deadline);
  if (days == null) return null;
  if (days < 0)   return <span className="badge badge-gray">Expired</span>;
  if (days <= 7)  return <span className="badge badge-red">⚠ {days}d left</span>;
  if (days <= 30) return <span className="badge badge-amber">🕐 {days}d left</span>;
  return <span className="badge badge-green">✓ {days}d left</span>;
}

function MatchRing({ score }) {
  const color = score >= 80 ? "#059669" : score >= 60 ? "#d97706" : "#94a3b8";
  const r = 30, circ = 2 * Math.PI * r;
  return (
    <div style={{ position: "relative", width: 72, height: 72, flexShrink: 0 }}>
      <svg width="72" height="72" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="36" cy="36" r={r} fill="none" stroke="#f1f5f9" strokeWidth="6" />
        <circle cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="6"
          strokeDasharray={circ} strokeDashoffset={circ * (1 - score / 100)} strokeLinecap="round" />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: 16, fontWeight: 800, color, lineHeight: 1 }}>{score}%</span>
        <span style={{ fontSize: 9, fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase" }}>Match</span>
      </div>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
      <div style={{ width: 34, height: 34, borderRadius: "var(--r-sm)", background: "var(--indigo-light)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--indigo)", flexShrink: 0 }}>
        <Icon size={15} />
      </div>
      <div>
        <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em", color: "var(--text-3)", marginBottom: 1 }}>{label}</div>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text-1)" }}>{value}</div>
      </div>
    </div>
  );
}

export default function OpportunityDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [opportunity, setOpportunity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/opportunities/${id}/`);
        setOpportunity(res.data);
      } catch {
        setOpportunity(STATIC_OPPORTUNITIES[parseInt(id)] || STATIC_OPPORTUNITIES[1]);
      } finally {
        setLoading(false);
      }
    };

    const checkBm = async () => {
      try {
        const res = await api.get("/bookmarks/");
        setIsBookmarked(res.data.some((b) => b.opportunity_id === parseInt(id)));
      } catch {}
    };

    load();
    checkBm();
  }, [id]);

  const toggleBookmark = async () => {
    try {
      if (isBookmarked) {
        await api.delete(`/bookmarks/${id}/`);
      } else {
        await api.post("/bookmarks/", { opportunity_id: id });
      }
      setIsBookmarked(!isBookmarked);
    } catch {}
  };

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 320, gap: 12, color: "var(--text-3)" }}>
      <div style={{ width: 20, height: 20, border: "2px solid var(--indigo)", borderTopColor: "transparent", borderRadius: "50%", animation: "spin .7s linear infinite" }} />
      Loading…
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  if (!opportunity) return (
    <div style={{ textAlign: "center", padding: "80px 20px", color: "var(--text-3)" }}>
      <AlertCircle size={40} style={{ marginBottom: 12, opacity: .5 }} />
      <p>Opportunity not found.</p>
    </div>
  );

  // Category badge style
  const getCategoryBadgeStyle = () => {
    if (opportunity.category === "internship") {
      return { background: "var(--gold-light)", color: "var(--gold-dark)", border: "none" };
    }
    if (opportunity.category === "grant") {
      return { background: "var(--emerald-light)", color: "var(--emerald)", border: "none" };
    }
    return { background: "var(--indigo-light)", color: "var(--indigo)" }; // scholarship
  };

  const tabs = ["overview", "eligibility", "benefits"];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ maxWidth: 920, margin: "0 auto" }}>
      <style>{`
        .detail-grid { display:grid; grid-template-columns:minmax(0,1fr) 300px; gap:24px; align-items:start; }
        @media(max-width:768px){ .detail-grid { grid-template-columns:1fr; } }
      `}</style>

      {/* Breadcrumb */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 24, fontSize: 13, color: "var(--text-3)" }}>
        <button onClick={() => navigate(-1)} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer", color: "var(--text-2)", fontWeight: 600, fontSize: 13, padding: 0, transition: "color .12s" }}
          onMouseEnter={(e) => e.currentTarget.style.color = "var(--indigo)"}
          onMouseLeave={(e) => e.currentTarget.style.color = "var(--text-2)"}>
          <ArrowLeft size={15} /> Back
        </button>
        <ChevronRight size={13} /><span>{opportunity.category === "scholarship" ? "Scholarships" : opportunity.category === "internship" ? "Internships" : "Grants"}</span>
        <ChevronRight size={13} /><span style={{ color: "var(--text-1)", fontWeight: 500 }}>{opportunity.title}</span>
      </div>

      <div className="detail-grid">
        {/* Left */}
        <div>
          <div className="card" style={{ padding: "24px 24px 0", marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 16 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
                  <span className="badge" style={getCategoryBadgeStyle()}>
                    {opportunity.category}
                  </span>
                  {opportunity.type && <span className="badge badge-indigo">{opportunity.type}</span>}
                  {opportunity.study_level && <span className="badge badge-gray">{opportunity.study_level}</span>}
                  <DeadlineBadge deadline={opportunity.deadline} />
                </div>
                <h1 style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 800, color: "var(--text-1)", lineHeight: 1.25, letterSpacing: "-0.3px", marginBottom: 6 }}>
                  {opportunity.title}
                </h1>
                <p style={{ fontSize: 13, color: "var(--text-3)", fontWeight: 500 }}>
                  by {opportunity.organization || "Scholarship Organization"}
                </p>
              </div>
              <MatchRing score={opportunity.match_score ?? 0} />
            </div>

            <div style={{ display: "flex", gap: 0, borderTop: "1px solid var(--border)", margin: "0 -24px" }}>
              {[
                { icon: DollarSign, label: "Award",    value: opportunity.amount },
                { icon: Calendar,   label: "Deadline", value: opportunity.deadline ? new Date(opportunity.deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—" },
                { icon: Globe,      label: "Location", value: opportunity.host_country || "International" },
                { icon: Clock,      label: "Duration", value: opportunity.duration || "Variable" },
              ].map(({ icon: Icon, label, value }, i, arr) => (
                <div key={label} style={{ flex: 1, padding: "12px 14px", borderRight: i < arr.length - 1 ? "1px solid var(--border)" : "none", minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 2 }}>
                    <Icon size={11} style={{ color: "var(--text-3)" }} />
                    <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em", color: "var(--text-3)" }}>{label}</span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-1)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{value}</div>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", margin: "0 -24px", padding: "0 24px", borderTop: "1px solid var(--border)" }}>
              {tabs.map((tab) => (
                <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: "12px 14px", background: "none", border: "none", borderBottom: activeTab === tab ? "2px solid var(--indigo)" : "2px solid transparent", cursor: "pointer", fontSize: 13, fontWeight: 600, color: activeTab === tab ? "var(--indigo)" : "var(--text-3)", marginBottom: -1, transition: "color .12s,border-color .12s", textTransform: "capitalize" }}>
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <motion.div key={activeTab} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .18 }} className="card" style={{ padding: "22px 24px" }}>
            {activeTab === "overview" && (
              <div>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 700, color: "var(--text-1)", marginBottom: 10 }}>About this {opportunity.category}</h2>
                <p style={{ fontSize: 14, color: "var(--text-2)", lineHeight: 1.8, marginBottom: 20 }}>{opportunity.description}</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {opportunity.major_keywords?.map((m) => <span key={m} className="badge badge-indigo">{m}</span>)}
                </div>
              </div>
            )}
            {activeTab === "eligibility" && (
              <div>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 700, color: "var(--text-1)", marginBottom: 14 }}>Who can apply</h2>
                {(opportunity.eligibility || ["Check official website for eligibility"]).map((item, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 12 }}>
                    <CheckCircle size={15} style={{ color: "var(--emerald)", flexShrink: 0, marginTop: 2 }} />
                    <span style={{ fontSize: 14, color: "var(--text-2)", lineHeight: 1.6 }}>{item}</span>
                  </div>
                ))}
              </div>
            )}
            {activeTab === "benefits" && (
              <div>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 700, color: "var(--text-1)", marginBottom: 14 }}>What you receive</h2>
                {(opportunity.benefits || [`Award: ${opportunity.amount}`]).map((item, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 10, padding: "10px 14px", background: "var(--emerald-light)", borderRadius: "var(--r-sm)" }}>
                    <CheckCircle size={14} style={{ color: "var(--emerald)", flexShrink: 0, marginTop: 1 }} />
                    <span style={{ fontSize: 13.5, color: "#065f46", fontWeight: 500, lineHeight: 1.5 }}>{item}</span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>

        {/* Right sidebar */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14, position: "sticky", top: 88 }}>
          <div className="card" style={{ padding: 18 }}>
            <a href={opportunity.url} target="_blank" rel="noopener noreferrer" className="btn-primary" style={{ width: "100%", justifyContent: "center", marginBottom: 10 }}>
              Apply Now <ExternalLink size={14} />
            </a>
            <button onClick={toggleBookmark} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "9px 16px", borderRadius: "var(--r-md)", border: "1.5px solid", borderColor: isBookmarked ? "var(--gold)" : "var(--border)", background: isBookmarked ? "var(--gold-light)" : "transparent", color: isBookmarked ? "var(--gold-dark)" : "var(--text-2)", fontWeight: 600, fontSize: 13.5, cursor: "pointer", transition: "all .15s", fontFamily: "var(--font-body)" }}>
              <Bookmark size={14} fill={isBookmarked ? "var(--gold)" : "none"} />
              {isBookmarked ? "Saved" : "Save Opportunity"}
            </button>
            <button style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "7px", marginTop: 6, background: "none", border: "none", cursor: "pointer", fontSize: 12.5, color: "var(--text-3)", fontWeight: 500, fontFamily: "var(--font-body)" }}>
              <Share2 size={13} /> Share
            </button>
          </div>

          <div className="card" style={{ padding: "14px 18px" }}>
            <h3 style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em", color: "var(--text-3)", marginBottom: 4 }}>Details</h3>
            <InfoRow icon={GraduationCap} label="Min. GPA"        value={opportunity.gpa_required ? `${opportunity.gpa_required} / 4.0` : "Not specified"} />
            <InfoRow icon={Globe}         label="Eligible Nations" value={opportunity.nationality_restriction || "All countries"} />
            <InfoRow icon={BookOpen}      label="Study Level"      value={opportunity.study_level || "Any level"} />
            <InfoRow icon={Users}         label="Renewable"        value={opportunity.renewable ? "Yes" : "No"} />
            <div style={{ paddingTop: 4 }} />
          </div>

          {getDaysLeft(opportunity.deadline) != null && getDaysLeft(opportunity.deadline) <= 30 && (
            <div style={{ padding: "13px 14px", borderRadius: "var(--r-md)", background: getDaysLeft(opportunity.deadline) <= 7 ? "var(--red-light)" : "var(--amber-light)", border: `1px solid ${getDaysLeft(opportunity.deadline) <= 7 ? "#fca5a5" : "#fcd34d"}`, display: "flex", gap: 10 }}>
              <AlertCircle size={15} style={{ color: getDaysLeft(opportunity.deadline) <= 7 ? "var(--red)" : "var(--amber)", flexShrink: 0, marginTop: 1 }} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: getDaysLeft(opportunity.deadline) <= 7 ? "var(--red)" : "var(--amber)" }}>Deadline soon!</div>
                <div style={{ fontSize: 12, color: "var(--text-2)", marginTop: 1 }}>Only {getDaysLeft(opportunity.deadline)} days left to apply.</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
  