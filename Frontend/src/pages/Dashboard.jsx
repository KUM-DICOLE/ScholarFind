import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
  Sparkles, Target, BookmarkIcon, TrendingUp, Clock,
  ChevronRight, ArrowUpRight, Flame, GraduationCap,
  Globe, Calendar, CheckCircle, AlertTriangle,
  Award, SlidersHorizontal, X, MessageCircle, Send,
  User, Zap, Shield,
  Star, ArrowRight, Play, Briefcase,
  BarChart3, Search,
} from "lucide-react";
import RecommendationCard from "../components/RecommendationCard";
import {
  fetchBookmarks,
  saveBookmark,
  removeBookmark,
  fetchRecommendations,
  fetchDashboardStats,
  fetchUpcomingDeadlines,
  fetchActivityFeed,
  sendChatMessage,
  getStoredUsername,
} from "../utils/dashboardAxios";
import ChatCard from "../components/ChatCard";

// ─────────────────────────────────────────────────────────────────────────────
//  GLOBAL STYLES
// ─────────────────────────────────────────────────────────────────────────────
const GLOBAL_STYLE = `
  .dash-root *, .chat-popup * {
    font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI',
                 Roboto, Helvetica, Arial, sans-serif;
  }
  .numeric-data {
    font-variant-numeric: tabular-nums;
    font-feature-settings: "tnum";
    font-size: 1.65rem;
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1;
    color: var(--text-1, #0b1426);
  }
  .numeric-chip {
    font-variant-numeric: tabular-nums;
    font-feature-settings: "tnum";
    font-weight: 700;
    letter-spacing: -0.01em;
  }
  .hero-glow {
    position: absolute;
    width: 600px; height: 600px;
    border-radius: 50%;
    filter: blur(100px);
    opacity: 0.15;
    pointer-events: none;
  }
  .feature-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 20px 40px rgba(11, 20, 38, 0.08);
  }
  .trust-logo {
    filter: grayscale(100%) opacity(0.4);
    transition: all 0.3s ease;
  }
  .trust-logo:hover { filter: grayscale(0%) opacity(1); }
`;

// ─────────────────────────────────────────────────────────────────────────────
//  DEMO / FALLBACK DATA  (shown when API hasn't returned yet)
// ─────────────────────────────────────────────────────────────────────────────
const DEMO_RECS = [
  { id:1, title:"Commonwealth Shared Scholarship",        amount:"$18,000/yr",  deadline:"2026-07-30", type:"Full Funding", match_score:94, host_country:"UK",      field:"STEM" },
  { id:2, title:"Mastercard Foundation Scholars Program", amount:"Full Funding", deadline:"2026-08-15", type:"Full Funding", match_score:88, host_country:"Various", field:"Any"  },
  { id:3, title:"Chevening Scholarships",                 amount:"Full Funding", deadline:"2026-11-01", type:"Full Funding", match_score:79, host_country:"UK",      field:"Any"  },
  { id:4, title:"DAAD Research Fellowship",               amount:"€1,200/mo",   deadline:"2026-09-30", type:"Research",     match_score:91, host_country:"Germany", field:"STEM" },
  { id:5, title:"Fulbright Foreign Student Program",      amount:"Full Funding", deadline:"2026-10-15", type:"Full Funding", match_score:85, host_country:"USA",     field:"Any"  },
  { id:6, title:"Erasmus Mundus Joint Masters",           amount:"€1,400/mo",   deadline:"2026-01-15", type:"Merit-Based",  match_score:82, host_country:"EU",      field:"STEM" },
];

const DEMO_DEADLINES = [
  { id:3, title:"Aga Khan Foundation",      deadline:"2026-06-20", days:16  },
  { id:1, title:"Commonwealth Scholarship", deadline:"2026-07-30", days:56  },
  { id:4, title:"DAAD Research Fellowship", deadline:"2026-09-30", days:118 },
];

const DEMO_ACTIVITY = [
  { icon:BookmarkIcon,  color:"#f0a500", text:"You saved Commonwealth Shared Scholarship",   time:"2h ago"    },
  { icon:Sparkles,      color:"#3d5af1", text:"AI found 8 new matches for your profile",     time:"5h ago"    },
  { icon:CheckCircle,   color:"#059669", text:"Profile updated — GPA 3.7, Computer Science", time:"Yesterday" },
  { icon:AlertTriangle, color:"#dc2626", text:"Aga Khan Foundation deadline in 16 days",     time:"Yesterday" },
];

const TESTIMONIALS = [
  { name:"Sarah Chen",   role:"CS Student",    uni:"Stanford", text:"Found my dream scholarship in 3 minutes. The AI matching is incredibly accurate.", avatar:"SC" },
  { name:"James Okafor", role:"Engineering",   uni:"MIT",      text:"Saved me weeks of searching. Already got shortlisted for 2 full funding programs.", avatar:"JO" },
  { name:"Maria Garcia", role:"Biology PhD",   uni:"Oxford",   text:"The deadline alerts alone are worth it. Never missed an application window since.",  avatar:"MG" },
];

const FEATURES = [
  { icon:Zap,       title:"AI-Powered Matching",    desc:"Our algorithm analyzes your profile against 12,000+ scholarships to find your perfect fit with 94% accuracy.", color:"#3d5af1", bg:"#eef1fe" },
  { icon:Clock,     title:"Smart Deadline Tracking", desc:"Never miss an opportunity. Get personalized alerts 30, 14, and 7 days before every deadline.",                 color:"#dc2626", bg:"#fef2f2" },
  { icon:Globe,     title:"Global Coverage",          desc:"Scholarships from 180+ countries. Filter by destination, funding type, field of study, and eligibility.",       color:"#0891b2", bg:"#ecfeff" },
  { icon:Shield,    title:"Verified Opportunities",   desc:"Every scholarship is hand-verified. No scams, no outdated listings, no hidden fees.",                           color:"#059669", bg:"#ecfdf5" },
  { icon:BarChart3, title:"Match Score Analytics",    desc:"See exactly why you match. Understand your strengths and improve weak areas in your profile.",                  color:"#7c3aed", bg:"#f5f3ff" },
  { icon:BookmarkIcon, title:"One-Click Save & Track",desc:"Bookmark opportunities, track application progress, and manage documents in one place.",                       color:"#f0a500", bg:"#fef3c7" },
];

const TRUST_LOGOS = [
  { name:"Oxford", abbr:"Oxf" }, { name:"MIT", abbr:"MIT" }, { name:"Stanford", abbr:"Sta" },
  { name:"Cambridge", abbr:"Cam" }, { name:"Harvard", abbr:"Har" }, { name:"ETH Zurich", abbr:"ETH" },
];

const FILTERS = ["All", "Full Funding", "Merit-Based", "STEM", "International"];

// ─────────────────────────────────────────────────────────────────────────────
//  HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const getDaysLeft = (d) => d ? Math.ceil((new Date(d) - new Date()) / 86400000) : null;

function getGreeting(username) {
  const h = new Date().getHours();
  const n = username ? username.charAt(0).toUpperCase() + username.slice(1) : "there";
  if (h < 12) return `Good morning, ${n}`;
  if (h < 17) return `Good afternoon, ${n}`;
  return `Good evening, ${n}`;
}

// ─────────────────────────────────────────────────────────────────────────────
//  ANIMATED COUNTER
// ─────────────────────────────────────────────────────────────────────────────
function Counter({ target, suffix = "" }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!target || target === "—") { setVal(target); return; }
    const n = typeof target === "number" ? target : parseInt(target) || 0;
    if (n === 0) { setVal(0); return; }
    let cur = 0;
    const step = Math.ceil(n / 24);
    const t = setInterval(() => {
      cur = Math.min(cur + step, n);
      setVal(cur);
      if (cur >= n) clearInterval(t);
    }, 35);
    return () => clearInterval(t);
  }, [target]);
  return <span className="numeric-data">{val}{suffix}</span>;
}

// ─────────────────────────────────────────────────────────────────────────────
//  STAT CARD
// ─────────────────────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, sub, accent, delay = 0, href, trend }) {
  const card = (
    <motion.div
      initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }}
      transition={{ delay, duration:.32, ease:[.4,0,.2,1] }}
      whileHover={{ y:-2, boxShadow:"0 8px 24px rgba(0,0,0,.10)" }}
      className="relative overflow-hidden flex items-center gap-4 bg-white border border-gray-200 rounded-2xl px-5 py-4 shadow-sm transition-shadow"
    >
      <div className="absolute top-0 left-0 right-0 h-[3px] rounded-t-2xl" style={{ background:accent }} />
      <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: accent+"18", color: accent }}>
        <Icon size={20} />
      </div>
      <div className="flex-1 min-w-0">
        {typeof value === "number"
          ? <Counter target={value} />
          : <span className="numeric-data">{value}</span>}
        <p className="text-[13px] font-semibold text-gray-600 mt-1 leading-none">{label}</p>
        {sub && <p className="text-[11px] text-gray-400 mt-0.5">{sub}</p>}
        {trend && (
          <div className="flex items-center gap-1 mt-1">
            <TrendingUp size={10} style={{ color:accent }} />
            <span className="text-[10px] font-bold" style={{ color:accent }}>{trend}</span>
          </div>
        )}
      </div>
      {href && <ArrowUpRight size={15} className="text-gray-400 shrink-0" />}
    </motion.div>
  );
  return href ? <Link to={href} className="no-underline">{card}</Link> : card;
}

// ─────────────────────────────────────────────────────────────────────────────
//  DEADLINE ROW
// ─────────────────────────────────────────────────────────────────────────────
function DeadlineRow({ item, i }) {
  const days   = item.days ?? getDaysLeft(item.deadline);
  const urgent = days != null && days <= 14;
  const soon   = days != null && days <= 30;
  const icoBg  = urgent ? "bg-red-50"    : soon ? "bg-amber-50"    : "bg-indigo-50";
  const icoCol = urgent ? "text-red-500" : soon ? "text-amber-500" : "text-indigo-500";
  const chipCl = urgent
    ? "bg-red-50 text-red-600"
    : soon ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600";
  return (
    <motion.div
      initial={{ opacity:0, x:-8 }} animate={{ opacity:1, x:0 }}
      transition={{ delay:.1 + i * .06 }}
      className="flex items-center gap-3 py-[11px] border-b border-gray-100 last:border-b-0"
    >
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${icoBg}`}>
        <Calendar size={15} className={icoCol} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-semibold text-gray-800 truncate">{item.title}</p>
        <p className="text-[11.5px] text-gray-400 mt-0.5">
          {new Date(item.deadline).toLocaleDateString("en-GB", { day:"numeric", month:"short", year:"numeric" })}
        </p>
      </div>
      <span className={`numeric-chip text-[11px] px-2.5 py-0.5 rounded-full shrink-0 ${chipCl}`}>
        {days != null ? `${days}d` : "—"}
      </span>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  ACTIVITY ITEM
// ─────────────────────────────────────────────────────────────────────────────
function ActivityItem({ item, i }) {
  const Icon = item.icon;
  return (
    <motion.div
      initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }}
      transition={{ delay:.05 + i * .05 }}
      className="flex gap-3 py-[10px] border-b border-gray-100 last:border-b-0"
    >
      <div className="w-[30px] h-[30px] rounded-full flex items-center justify-center shrink-0 mt-0.5"
        style={{ background: item.color+"18" }}>
        <Icon size={13} style={{ color: item.color }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[12.5px] text-gray-800 leading-snug">{item.text}</p>
        <p className="text-[11px] text-gray-400 mt-0.5">{item.time}</p>
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  PANEL WRAPPER
// ─────────────────────────────────────────────────────────────────────────────
function Panel({ title, icon: Icon, badge, action, children, className="", gradient=false }) {
  return (
    <div
      className={`bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden flex flex-col ${className}`}
      style={gradient ? { background:"linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)" } : {}}
    >
      <div className="flex items-center justify-between px-5 py-[14px] border-b border-gray-100">
        <div className="flex items-center gap-2">
          {Icon && (
            <div className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
              <Icon size={14} />
            </div>
          )}
          <span className="text-[14px] font-bold text-gray-800">{title}</span>
          {badge != null && (
            <span className="text-[11px] font-bold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full numeric-chip">
              {badge}
            </span>
          )}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  TESTIMONIAL CARD
// ─────────────────────────────────────────────────────────────────────────────
function TestimonialCard({ t, i }) {
  return (
    <motion.div
      initial={{ opacity:0, y:20 }} whileInView={{ opacity:1, y:0 }}
      viewport={{ once:true }} transition={{ delay: i*.1, duration:.5 }}
      className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex items-center gap-1 mb-3">
        {[1,2,3,4,5].map(s => <Star key={s} size={14} className="text-amber-400" fill="#f0a500" />)}
      </div>
      <p className="text-[13.5px] text-gray-700 leading-relaxed mb-4">"{t.text}"</p>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
          {t.avatar}
        </div>
        <div>
          <p className="text-[13px] font-bold text-gray-900">{t.name}</p>
          <p className="text-[11px] text-gray-500">{t.role} • {t.uni}</p>
        </div>
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  FEATURE CARD
// ─────────────────────────────────────────────────────────────────────────────
function FeatureCard({ f, i }) {
  const Icon = f.icon;
  return (
    <motion.div
      initial={{ opacity:0, y:20 }} whileInView={{ opacity:1, y:0 }}
      viewport={{ once:true }} transition={{ delay: i*.08, duration:.5 }}
      className="feature-card bg-white border border-gray-200 rounded-2xl p-6 transition-all duration-300 cursor-default"
    >
      <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
        style={{ background:f.bg, color:f.color }}>
        <Icon size={22} />
      </div>
      <h3 className="text-[15px] font-bold text-gray-900 mb-2">{f.title}</h3>
      <p className="text-[13px] text-gray-600 leading-relaxed">{f.desc}</p>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  MINI CHAT POPUP
// ─────────────────────────────────────────────────────────────────────────────
const POPUP_QUICK = ["What's my GPA match?", "Show full funding only", "Exclude UK scholarships", "Prioritise my major"];

// function MiniChatPopup({ onClose, onOpenFull, onNewRecommendations, onSessionUpdate }) {
//   const [msgs, setMsgs]       = useState([
//     { from:"bot", text:"Hi! 👋 Ask me anything or type your GPA to get started. Want the full experience?", ts:Date.now() }
//   ]);
//   const [input, setInput]     = useState("");
//   const [loading, setLoading] = useState(false);
//   const endRef                = useRef(null);

//   useEffect(() => { endRef.current?.scrollIntoView({ behavior:"smooth" }); }, [msgs]);

//   const send = async (text = input) => {
//     const t = text.trim();
//     if (!t || loading) return;
//     setMsgs(p => [...p, { from:"user", text:t, ts:Date.now() }]);
//     setInput(""); setLoading(true);
//     try {
//       // ── Use dashboardAxios instead of raw fetch ──────────────────────────
//       const { data } = await sendChatMessage(t);
//       setMsgs(p => [...p, { from:"bot", text: data.reply, ts:Date.now() }]);
//       if (data.recommendations) onNewRecommendations(data.recommendations);
//       if (data.session && onSessionUpdate) onSessionUpdate(data.session);
//     } catch {
//       setMsgs(p => [...p, { from:"bot", text:"Connection error — please try again.", ts:Date.now() }]);
//     } finally { setLoading(false); }
//   };

//   return (
//     <motion.div
//       initial={{ opacity:0, scale:.94, y:16 }}
//       animate={{ opacity:1, scale:1, y:0 }}
//       exit={{ opacity:0, scale:.94, y:16 }}
//       transition={{ duration:.22, ease:[.4,0,.2,1] }}
//       className="chat-popup fixed bottom-24 right-6 w-[340px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden z-50"
//       style={{ maxHeight:"440px" }}
//     >
//       {/* Header */}
//       <div className="flex items-center gap-2.5 px-4 py-3 bg-[#0b1426]">
//         <div className="w-8 h-8 rounded-full bg-amber-400/20 border border-amber-400/30 flex items-center justify-center">
//           <Sparkles size={14} className="text-amber-400" />
//         </div>
//         <div className="flex-1">
//           <p className="text-[13px] font-bold text-white leading-none">ScholarFind AI</p>
//           <p className="text-[10.5px] text-white/40 mt-0.5">
//             Quick match ·{" "}
//             <button onClick={onOpenFull}
//               className="text-amber-400 underline-offset-1 hover:underline bg-transparent border-0 cursor-pointer p-0 text-[10.5px] font-medium">
//               Open full chat →
//             </button>
//           </p>
//         </div>
//         <button onClick={onClose}
//           className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/60 hover:text-white border-0 cursor-pointer transition-colors">
//           <X size={14} />
//         </button>
//       </div>

//       {/* Messages */}
//       <div className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-2.5 bg-gray-50">
//         {msgs.map((m, i) => (
//           <div key={i} className={`flex ${m.from==="user" ? "justify-end" : "justify-start"} gap-2 items-end`}>
//             {m.from === "bot" && (
//               <div className="w-6 h-6 rounded-full bg-[#0b1426] flex items-center justify-center shrink-0 mb-0.5">
//                 <Sparkles size={11} className="text-amber-400" />
//               </div>
//             )}
//             <div className={`max-w-[82%] px-3 py-2 rounded-2xl text-[12.5px] leading-relaxed ${
//               m.from === "user"
//                 ? "bg-indigo-600 text-white rounded-br-sm"
//                 : "bg-white border border-gray-200 text-gray-800 rounded-bl-sm shadow-sm"
//             }`}>
//               {m.text}
//             </div>
//           </div>
//         ))}
//         {loading && (
//           <div className="flex gap-2 items-end">
//             <div className="w-6 h-6 rounded-full bg-[#0b1426] flex items-center justify-center shrink-0">
//               <Sparkles size={11} className="text-amber-400" />
//             </div>
//             <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm px-3 py-2.5 flex gap-1">
//               {[0,1,2].map(i => (
//                 <motion.span key={i} className="w-1.5 h-1.5 rounded-full bg-gray-400 block"
//                   animate={{ y:[0,-4,0], opacity:[.4,1,.4] }}
//                   transition={{ duration:.9, repeat:Infinity, delay: i*.18 }} />
//               ))}
//             </div>
//           </div>
//         )}
//         <div ref={endRef} />
//       </div>

//       {/* Quick replies */}
//       <div className="flex gap-1.5 flex-wrap px-3 pt-2 pb-1 border-t border-gray-100 bg-white">
//         {POPUP_QUICK.map(q => (
//           <button key={q} onClick={() => send(q)}
//             className="text-[11px] font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-600 hover:text-white px-2.5 py-1 rounded-full border-0 cursor-pointer transition-colors">
//             {q}
//           </button>
//         ))}
//       </div>

//       {/* Input */}
//       <div className="flex items-center gap-2 px-3 pb-3 pt-1.5 bg-white">
//         <input
//           className="flex-1 text-[13px] border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 bg-gray-50 text-gray-800 placeholder-gray-400"
//           placeholder='Ask anything or say "exclude UK"…'
//           value={input}
//           onChange={e => setInput(e.target.value)}
//           onKeyDown={e => e.key === "Enter" && send()}
//           disabled={loading}
//         />
//         <button onClick={() => send()} disabled={!input.trim() || loading}
//           className="w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 flex items-center justify-center text-white border-0 cursor-pointer shrink-0 transition-colors shadow-sm shadow-indigo-200">
//           <Send size={15} />
//         </button>
//       </div>
//     </motion.div>
//   );
// }

// ─────────────────────────────────────────────────────────────────────────────
// Replace the entire MiniChatPopup function in Dashboard.jsx with this
// ─────────────────────────────────────────────────────────────────────────────

// Add this import at the top of Dashboard.jsx:
// import ChatCard from "../components/ChatCard";

function MiniChatPopup({ onClose, onOpenFull, onNewRecommendations, onSessionUpdate }) {
  const [msgs, setMsgs]       = useState([
    { from: "bot", text: "Hi! 👋 Ask me anything or type your GPA to get started.", ts: Date.now(), recommendations: [] }
  ]);
  const [input, setInput]     = useState("");
  const [loading, setLoading] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState(new Set());
  const endRef                = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  // Load existing bookmarks so Save buttons show correct state
  useEffect(() => {
    import("../utils/application").then(({ default: api }) => {
      api.get("dashboard/bookmarks/")
        .then(res => setBookmarkedIds(new Set(res.data.map(b => b.opportunity_id ?? b.opportunity?.id))))
        .catch(() => {});
    });
  }, []);

  const handleSave = async (oppId) => {
    const { default: api } = await import("../utils/application");
    const isSaved = bookmarkedIds.has(oppId);
    setBookmarkedIds(prev => {
      const n = new Set(prev);
      isSaved ? n.delete(oppId) : n.add(oppId);
      return n;
    });
    try {
      if (isSaved) await api.delete(`dashboard/bookmarks/${oppId}/`);
      else         await api.post("dashboard/bookmarks/", { opportunity_id: oppId });
    } catch {
      setBookmarkedIds(prev => {
        const n = new Set(prev);
        isSaved ? n.add(oppId) : n.delete(oppId);
        return n;
      });
    }
  };

  // const send = async (text = input) => {
  //   const t = text.trim();
  //   if (!t || loading) return;
  //   setMsgs(p => [...p, { from: "user", text: t, ts: Date.now(), recommendations: [] }]);
  //   setInput("");
  //   setLoading(true);
  //   try {
  //     const { data } = await sendChatMessage(t);
  //     setMsgs(p => [...p, {
  //       from: "bot",
  //       text: data.reply,
  //       ts: Date.now(),
  //       recommendations: data.recommendations || [],
  //     }]);
  //     if (data.recommendations?.length > 0) onNewRecommendations(data.recommendations);
  //     if (data.session && onSessionUpdate) onSessionUpdate(data.session);
  //   } catch {
  //     setMsgs(p => [...p, { from: "bot", text: "Connection error — please try again.", ts: Date.now(), recommendations: [] }]);
  //   } finally {
  //     setLoading(false);
  //   }
  // };
  const send = async (text = input) => {
    const t = text.trim();
    if (!t || loading) return;
    setMsgs(p => [...p, { from: "user", text: t, ts: Date.now(), recommendations: [] }]);
    setInput("");
    setLoading(true);
    try {
      const { data } = await sendChatMessage(t);
      const newMsgs = [...msgs, 
        { from: "user", text: t, ts: Date.now(), recommendations: [] },
        { from: "bot", text: data.reply, ts: Date.now(), recommendations: data.recommendations || [] }
      ];
      // ← Save to sessionStorage so Chat.jsx picks it up when navigating
      sessionStorage.setItem("scholarchat_messages", JSON.stringify(
        newMsgs.map(m => ({ sender: m.from, text: m.text, ts: m.ts }))
      ));
      setMsgs(p => [...p, { from: "bot", text: data.reply, ts: Date.now(), recommendations: data.recommendations || [] }]);
      if (data.recommendations?.length > 0) onNewRecommendations(data.recommendations);
      if (data.session && onSessionUpdate) onSessionUpdate(data.session);
    } catch {
      setMsgs(p => [...p, { from: "bot", text: "Connection error — please try again.", ts: Date.now(), recommendations: [] }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: .94, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: .94, y: 16 }}
      transition={{ duration: .22, ease: [.4, 0, .2, 1] }}
      className="chat-popup fixed bottom-24 right-6 w-[380px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden z-50"
      style={{ maxHeight: "560px" }}
    >
      {/* Header */}
      <div className="flex items-center gap-2.5 px-4 py-3 bg-[#0b1426] shrink-0">
        <div className="w-8 h-8 rounded-full bg-amber-400/20 border border-amber-400/30 flex items-center justify-center">
          <Sparkles size={14} className="text-amber-400" />
        </div>
        <div className="flex-1">
          <p className="text-[13px] font-bold text-white leading-none">ScholarFind AI</p>
          <p className="text-[10.5px] text-white/40 mt-0.5">
            Quick match ·{" "}
            <button onClick={onOpenFull}
              className="text-amber-400 underline-offset-1 hover:underline bg-transparent border-0 cursor-pointer p-0 text-[10.5px] font-medium">
              Open full chat →
            </button>
          </p>
        </div>
        <button onClick={onClose}
          className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/60 hover:text-white border-0 cursor-pointer transition-colors">
          <X size={14} />
        </button>
      </div>

      {/* Messages + Cards */}
      <div className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-3 bg-gray-50"
        style={{ scrollbarWidth: "thin" }}>
        {msgs.map((m, i) => (
          <div key={i} className="flex flex-col gap-2">
            {/* Chat bubble */}
            <div className={`flex ${m.from === "user" ? "justify-end" : "justify-start"} gap-2 items-end`}>
              {m.from === "bot" && (
                <div className="w-6 h-6 rounded-full bg-[#0b1426] flex items-center justify-center shrink-0 mb-0.5">
                  <Sparkles size={11} className="text-amber-400" />
                </div>
              )}
              <div className={`max-w-[82%] px-3 py-2 rounded-2xl text-[12.5px] leading-relaxed ${
                m.from === "user"
                  ? "bg-indigo-600 text-white rounded-br-sm"
                  : "bg-white border border-gray-200 text-gray-800 rounded-bl-sm shadow-sm"
              }`}>
                {m.text}
              </div>
            </div>

            {/* Scholarship cards below bot messages */}
            {m.from === "bot" && m.recommendations?.length > 0 && (
              <div className="flex flex-col gap-2 ml-8">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">
                  {m.recommendations.filter(r => r.source === "database").length > 0 && "✓ Database  "}
                  {m.recommendations.filter(r => r.source === "web").length > 0 && "🌐 Web Results"}
                </p>
                {m.recommendations.slice(0, 3).map(rec => (
                  <ChatCard
                    key={rec.id}
                    rec={rec}
                    onSave={handleSave}
                    isBookmarked={bookmarkedIds.has(rec.id)}
                  />
                ))}
                {m.recommendations.length > 3 && (
                  <button onClick={onOpenFull}
                    className="text-[11px] font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg border-0 cursor-pointer transition-colors text-left">
                    +{m.recommendations.length - 3} more — open full chat →
                  </button>
                )}
              </div>
            )}
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div className="flex gap-2 items-end">
            <div className="w-6 h-6 rounded-full bg-[#0b1426] flex items-center justify-center shrink-0">
              <Sparkles size={11} className="text-amber-400" />
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm px-3 py-2.5 flex gap-1">
              {[0, 1, 2].map(i => (
                <motion.span key={i} className="w-1.5 h-1.5 rounded-full bg-gray-400 block"
                  animate={{ y: [0, -4, 0], opacity: [.4, 1, .4] }}
                  transition={{ duration: .9, repeat: Infinity, delay: i * .18 }} />
              ))}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick replies */}
      <div className="flex gap-1.5 flex-wrap px-3 pt-2 pb-1 border-t border-gray-100 bg-white shrink-0">
        {POPUP_QUICK.map(q => (
          <button key={q} onClick={() => send(q)}
            className="text-[11px] font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-600 hover:text-white px-2.5 py-1 rounded-full border-0 cursor-pointer transition-colors">
            {q}
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="flex items-center gap-2 px-3 pb-3 pt-1.5 bg-white shrink-0">
        <input
          className="flex-1 text-[13px] border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 bg-gray-50 text-gray-800 placeholder-gray-400"
          placeholder='Ask anything or say "exclude UK"…'
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && send()}
          disabled={loading}
        />
        <button onClick={() => send()} disabled={!input.trim() || loading}
          className="w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 flex items-center justify-center text-white border-0 cursor-pointer shrink-0 transition-colors shadow-sm shadow-indigo-200">
          <Send size={15} />
        </button>
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  DASHBOARD (main export)
// ─────────────────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const navigate = useNavigate();

  // ── State ──────────────────────────────────────────────────────────────────
  const [recommendations,   setRecommendations]   = useState([]);
  const [bookmarkedIds,     setBookmarkedIds]     = useState(new Set());
  const [activeFilter,      setActiveFilter]      = useState("All");
  const [profile,           setProfile]           = useState({});
  const [stats,             setStats]             = useState(null);     // from API
  const [deadlines,         setDeadlines]         = useState([]);
  const [activity,          setActivity]          = useState([]);
  const [preferenceWeights, setPreferenceWeights] = useState({});
  const [exclusions,        setExclusions]        = useState([]);
  const [chatOpen,          setChatOpen]          = useState(false);
  const [showVideo,         setShowVideo]         = useState(false);
  const [loading,           setLoading]           = useState(true);

  // ── Username from localStorage (set during login) ──────────────────────────
  const username = getStoredUsername();

  // ── Initial data load ──────────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        // Run all fetches in parallel for speed
        const [bkRes, recRes, statRes, dlRes, actRes] = await Promise.allSettled([
          fetchBookmarks(),
          fetchRecommendations(),
          fetchDashboardStats(),
          fetchUpcomingDeadlines(),
          fetchActivityFeed(),
        ]);

        if (bkRes.status === "fulfilled") {
          const ids = bkRes.value.data.map((b) => b.opportunity_id ?? b.id);
          setBookmarkedIds(new Set(ids));
        }

        if (recRes.status === "fulfilled") {
          setRecommendations(recRes.value.data);
        }

        if (statRes.status === "fulfilled") {
          setStats(statRes.value.data);
        }

        if (dlRes.status === "fulfilled") {
          setDeadlines(dlRes.value.data);
        }

        if (actRes.status === "fulfilled") {
          setActivity(actRes.value.data);
        }
      } catch (err) {
        console.error("Dashboard load error:", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // ── Bookmark toggle ────────────────────────────────────────────────────────
  const handleSave = async (oppId) => {
    const isSaved = bookmarkedIds.has(oppId);
    // Optimistic update
    setBookmarkedIds((prev) => {
      const n = new Set(prev);
      isSaved ? n.delete(oppId) : n.add(oppId);
      return n;
    });
    try {
      if (isSaved) await removeBookmark(oppId);
      else         await saveBookmark(oppId);
    } catch {
      // Revert on failure
      setBookmarkedIds((prev) => {
        const n = new Set(prev);
        isSaved ? n.add(oppId) : n.delete(oppId);
        return n;
      });
    }
  };

  const handleSessionUpdate = (session) => {
    if (session?.preference_weights) setPreferenceWeights(session.preference_weights);
    if (session?.exclusions)         setExclusions(session.exclusions);
  };

  // ── Display data: real API data or demo fallback ───────────────────────────
  const displayRecs = recommendations.length > 0 ? recommendations : DEMO_RECS;
  const isDemo      = recommendations.length === 0;
  const displayDL   = deadlines.length > 0 ? deadlines : DEMO_DEADLINES;
  const displayAct  = activity.length > 0  ? activity  : DEMO_ACTIVITY;

  const filtered = displayRecs.filter((o) => {
    const matchF  = activeFilter === "All" || o.type === activeFilter || o.major_keywords?.includes(activeFilter);
    const notExcl = !exclusions.some((ex) =>
      typeof ex === "number"
        ? o.id === ex
        : o.host_country?.toLowerCase().includes(String(ex).toLowerCase()) ||
          o.type?.toLowerCase().includes(String(ex).toLowerCase())
    );
    return matchF && notExcl;
  });

  // ── Stats: prefer API values, fallback to computed ─────────────────────────
  const avgMatch     = stats?.avg_match    ?? (displayRecs.length ? Math.round(displayRecs.reduce((a,b) => a + (b.match_score||0), 0) / displayRecs.length) : 0);
  const deadlineSoon = stats?.expiring_soon ?? displayRecs.filter(o => { const d = getDaysLeft(o.deadline); return d != null && d <= 30; }).length;
  const totalMatches = stats?.total_matches ?? displayRecs.length;
  const savedCount   = stats?.saved_count   ?? bookmarkedIds.size;

  const statCards = [
    { icon:Target,       label:"Matches",       value:totalMatches,       sub:"Personalised for you", accent:"#3d5af1", href:"/opportunities", trend:"+12% this week" },
    { icon:BookmarkIcon, label:"Saved",          value:savedCount,         sub:"In your shortlist",    accent:"#f0a500", href:"/bookmarks" },
    { icon:TrendingUp,   label:"Avg. Match",     value:`${avgMatch}%`,     sub:"Accuracy score",       accent:"#059669" },
    { icon:Flame,        label:"Expiring Soon",  value:deadlineSoon,       sub:"Due within 30 days",   accent:"#dc2626", href:"/bookmarks" },
  ];

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <>
      <style>{GLOBAL_STYLE}</style>

      <div className="dash-root flex flex-col gap-0">

        {/* ═══ HERO ═══════════════════════════════════════════════════════ */}
        <motion.div
          initial={{ opacity:0, y:-12 }} animate={{ opacity:1, y:0 }} transition={{ duration:.4 }}
          className="relative overflow-hidden rounded-none"
          style={{ background:"#0b1426", minHeight:"520px" }}
        >
          <div className="hero-glow" style={{ background:"#3d5af1", top:"-10%", right:"10%" }} />
          <div className="hero-glow" style={{ background:"#f0a500", bottom:"-20%", left:"5%", width:"400px", height:"400px" }} />
          <div className="absolute inset-0 pointer-events-none"
            style={{ backgroundImage:"radial-gradient(rgba(255,255,255,.03) 1px, transparent 1px)", backgroundSize:"32px 32px" }} />

          <div className="relative z-10 max-w-7xl mx-auto px-6 py-16 lg:py-20">
            <div className="grid lg:grid-cols-2 gap-12 items-center">

              {/* Left: value prop */}
              <div>
                <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:.1 }}
                  className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/10 rounded-full px-4 py-1.5 mb-6">
                  <span className="text-[12px] font-bold text-amber-400">🎓 500+ new this week</span>
                  <span className="text-[11px] text-white/40">•</span>
                  <span className="text-[12px] text-white/60">12,000+ indexed globally</span>
                </motion.div>

                {/* ── Personalised greeting using stored username ── */}
                <motion.p initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:.15 }}
                  className="text-[14px] font-semibold text-amber-400/80 mb-2">
                  {getGreeting(username)}
                </motion.p>

                <motion.h1 initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:.2 }}
                  className="text-[36px] lg:text-[44px] font-extrabold text-white leading-[1.1] tracking-tight mb-5">
                  Find scholarships that<br />
                  <span className="text-amber-400">actually fit</span> your profile.
                </motion.h1>

                <motion.p initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:.3 }}
                  className="text-[15px] text-white/50 leading-relaxed mb-8 max-w-lg">
                  Our AI matches your GPA, major, and nationality with verified funding opportunities.
                  Students using ScholarFind get <strong className="text-white/80">3x more shortlists</strong> than manual search.
                </motion.p>

                <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:.4 }}
                  className="flex flex-wrap gap-3 mb-10">
                  <Link to="/opportunities"
                    className="inline-flex items-center gap-2 bg-amber-400 text-[#0b1426] font-bold text-[14px] px-6 py-3 rounded-xl no-underline hover:bg-amber-500 transition-all shadow-lg shadow-amber-400/20 hover:shadow-amber-400/40">
                    <Search size={16} /> Explore Scholarships
                  </Link>
                  <button onClick={() => setChatOpen(true)}
                    className="inline-flex items-center gap-2 bg-white/10 text-white font-semibold text-[14px] px-6 py-3 rounded-xl border border-white/15 hover:bg-white/15 hover:border-white/25 transition-all backdrop-blur-sm">
                    <MessageCircle size={16} /> Chat with AI
                  </button>
                  <button onClick={() => setShowVideo(true)}
                    className="inline-flex items-center gap-2 text-white/60 hover:text-white font-semibold text-[14px] px-4 py-3 rounded-xl hover:bg-white/5 transition-all">
                    <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                      <Play size={12} fill="white" className="text-white ml-0.5" />
                    </div>
                    See how it works
                  </button>
                </motion.div>

                {/* Trust avatars */}
                <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:.6 }}
                  className="flex items-center gap-6">
                  <div className="flex -space-x-2">
                    {["SC","JO","MG","AK"].map((ini,i) => (
                      <div key={i} className="w-8 h-8 rounded-full border-2 border-[#0b1426] bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-[10px] font-bold text-white">
                        {ini}
                      </div>
                    ))}
                  </div>
                  <div>
                    <div className="flex items-center gap-1">
                      {[1,2,3,4,5].map(s => <Star key={s} size={12} className="text-amber-400" fill="#f0a500" />)}
                      <span className="text-[12px] text-white/60 ml-1">4.9/5</span>
                    </div>
                    <p className="text-[11px] text-white/40">From 2,400+ students this month</p>
                  </div>
                </motion.div>
              </div>

              {/* Right: live dashboard preview */}
              <motion.div initial={{ opacity:0, scale:.95 }} animate={{ opacity:1, scale:1 }}
                transition={{ delay:.3, duration:.5 }} className="hidden lg:block">
                <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-2xl">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-white/30 mb-1">Live Dashboard</p>
                      {/* ── Shows the actual logged-in username ── */}
                      <p className="text-[13px] text-white/70">{getGreeting(username)}</p>
                    </div>
                    <div className="flex gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-[11px] text-emerald-400 font-semibold">AI Active</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-4">
                    {[
                      { label:"Best Match",    value:`${stats?.best_match ?? 94}%`,  color:"#059669", icon:Target },
                      { label:"Next Deadline", value:`${deadlineSoon}`,              color:"#dc2626", icon:Clock  },
                      { label:"Top Award",     value:stats?.top_award ?? "$18k",     color:"#f0a500", icon:Award  },
                      { label:"Countries",     value:stats?.countries  ?? "28",      color:"#3d5af1", icon:Globe  },
                    ].map((s, i) => (
                      <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-3">
                        <div className="flex items-center gap-2 mb-2">
                          <s.icon size={12} style={{ color:s.color }} />
                          <span className="text-[10px] text-white/40 font-semibold uppercase tracking-wider">{s.label}</span>
                        </div>
                        <span className="text-[20px] font-extrabold text-white numeric-chip">{s.value}</span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <p className="text-[10px] text-white/30 font-bold uppercase tracking-wider mb-2">Top Matches for You</p>
                    {displayRecs.slice(0,2).map((rec, i) => (
                      <div key={i} className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl p-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 text-[10px] font-bold">
                          {rec.match_score}%
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px] text-white/80 font-semibold truncate">{rec.title}</p>
                          <p className="text-[10px] text-white/40">{rec.amount} • {rec.host_country}</p>
                        </div>
                        <BookmarkIcon size={14} className="text-white/20" />
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between">
                    <span className="text-[11px] text-white/40">Profile {stats?.profile_completion ?? 30}% complete</span>
                    <Link to="/profile" className="text-[11px] font-bold text-amber-400 hover:text-amber-300 no-underline">
                      Complete →
                    </Link>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>

          {/* Trust bar */}
          <div className="absolute bottom-0 left-0 right-0 border-t border-white/10 bg-white/5 backdrop-blur-sm">
            <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
              <div className="flex items-center gap-8">
                <span className="text-[11px] text-white/30 font-bold uppercase tracking-wider">Trusted by students at</span>
                <div className="flex items-center gap-6">
                  {TRUST_LOGOS.map((logo, i) => (
                    <div key={i} className="trust-logo text-[13px] font-bold text-white/60 tracking-tight">{logo.abbr}</div>
                  ))}
                </div>
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-1.5"><Shield size={12} className="text-emerald-400" /><span className="text-[11px] text-white/50">Verified</span></div>
                <div className="flex items-center gap-1.5"><Zap size={12} className="text-amber-400" /><span className="text-[11px] text-white/50">Free Forever</span></div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* ═══ FEATURES GRID ══════════════════════════════════════════════ */}
        <section className="py-20 bg-gray-50/50">
          <div className="max-w-7xl mx-auto px-6">
            <motion.div initial={{ opacity:0, y:20 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }} className="text-center mb-12">
              <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-indigo-600 mb-3">Why ScholarFind</span>
              <h2 className="text-[28px] font-extrabold text-gray-900 mb-3">Everything you need to win funding</h2>
              <p className="text-[15px] text-gray-500 max-w-2xl mx-auto">From discovery to application, we streamline every step with AI precision.</p>
            </motion.div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {FEATURES.map((f, i) => <FeatureCard key={i} f={f} i={i} />)}
            </div>
          </div>
        </section>

        {/* ═══ TESTIMONIALS ═══════════════════════════════════════════════ */}
        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-6">
            <motion.div initial={{ opacity:0, y:20 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }} className="text-center mb-12">
              <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-amber-500 mb-3">Success Stories</span>
              <h2 className="text-[28px] font-extrabold text-gray-900 mb-3">Students love ScholarFind</h2>
              <p className="text-[15px] text-gray-500">Join thousands who've secured funding through AI-matched opportunities.</p>
            </motion.div>
            <div className="grid md:grid-cols-3 gap-6">
              {TESTIMONIALS.map((t, i) => <TestimonialCard key={i} t={t} i={i} />)}
            </div>

            {/* Stats banner */}
            <motion.div initial={{ opacity:0, y:20 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }}
              className="mt-16 bg-[#0b1426] rounded-3xl p-8 lg:p-12">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
                {[
                  { value:"12,000+", label:"Scholarships",  sub:"Indexed globally"       },
                  { value:"180+",    label:"Countries",     sub:"All continents covered"  },
                  { value:"$2.4B",   label:"Total Funding", sub:"Available annually"      },
                  { value:"94%",     label:"Match Accuracy",sub:"AI-powered precision"    },
                ].map((s, i) => (
                  <div key={i}>
                    <span className="block text-[28px] lg:text-[32px] font-extrabold text-amber-400 numeric-chip mb-1">{s.value}</span>
                    <span className="block text-[14px] font-bold text-white mb-1">{s.label}</span>
                    <span className="block text-[12px] text-white/40">{s.sub}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* ═══ DASHBOARD SECTION ══════════════════════════════════════════ */}
        <section className="py-16 bg-gray-50/50">
          <div className="max-w-7xl mx-auto px-6">

            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-indigo-600 mb-2 block">Your Dashboard</span>
                <h2 className="text-[24px] font-extrabold text-gray-900">Track & Manage</h2>
              </div>
              <Link to="/opportunities"
                className="inline-flex items-center gap-1 text-[13px] font-bold text-indigo-600 hover:text-indigo-800 no-underline transition-colors">
                Browse all <ArrowRight size={14} />
              </Link>
            </div>

            {/* Profile nudge */}
            <AnimatePresence>
              {!Object.keys(profile).length && (
                <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:"auto" }}
                  exit={{ opacity:0, height:0 }} transition={{ duration:.25 }}
                  className="flex items-center gap-3.5 bg-indigo-50 border border-indigo-100 rounded-xl px-5 py-3.5 mb-8">
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                    <GraduationCap size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-bold text-indigo-700 mb-1.5">Complete your profile for better matches</p>
                    <div className="h-1.5 rounded-full bg-indigo-200 overflow-hidden">
                      <div className="h-full w-[30%] rounded-full bg-indigo-600 transition-all duration-700" />
                    </div>
                  </div>
                  <span className="text-[12px] font-semibold text-indigo-600 numeric-chip shrink-0">30%</span>
                  <Link to="/profile"
                    className="text-[12.5px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-lg no-underline shrink-0 transition-colors flex items-center gap-1">
                    Finish <ChevronRight size={13} />
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Fine-tune bar */}
            <AnimatePresence>
              {(Object.keys(preferenceWeights).length > 0 || exclusions.length > 0) && (
                <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:"auto" }}
                  exit={{ opacity:0, height:0 }}
                  className="flex flex-wrap items-center gap-2 bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-2.5 mb-8">
                  <span className="flex items-center gap-1.5 text-[11.5px] font-bold text-indigo-600 shrink-0">
                    <SlidersHorizontal size={13} /> AI fine-tuning active:
                  </span>
                  {Object.entries(preferenceWeights).map(([k,v]) => (
                    <span key={k} className="flex items-center gap-1 text-[11px] font-semibold bg-indigo-600 text-white px-2.5 py-0.5 rounded-full">
                      ↑ {k} ({Math.round(v*100)}%)
                      <button onClick={() => setPreferenceWeights(p => { const n={...p}; delete n[k]; return n; })}
                        className="text-white/70 hover:text-white border-0 bg-transparent cursor-pointer p-0 flex"><X size={10} /></button>
                    </span>
                  ))}
                  {exclusions.map((ex,i) => (
                    <span key={i} className="flex items-center gap-1 text-[11px] font-semibold bg-red-50 text-red-600 border border-red-200 px-2.5 py-0.5 rounded-full">
                      ✕ {typeof ex==="number" ? `#${ex}` : ex}
                      <button onClick={() => setExclusions(p => p.filter((_,j)=>j!==i))}
                        className="text-red-400 hover:text-red-600 border-0 bg-transparent cursor-pointer p-0 flex"><X size={10} /></button>
                    </span>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Stat cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
              {statCards.map((s,i) => <StatCard key={s.label} {...s} delay={.05 + i*.07} />)}
            </div>

            {/* Main content grid */}
            <div className="grid lg:grid-cols-3 gap-6">

              {/* Recommendations */}
              <div className="lg:col-span-2">
                <motion.div initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ delay:.18 }}>
                  <Panel title="Top Matches" icon={Target} badge={filtered.length} gradient
                    action={
                      <Link to="/opportunities"
                        className="flex items-center gap-1 text-[12.5px] font-semibold text-indigo-600 no-underline hover:text-indigo-800 transition-colors">
                        View all <ChevronRight size={13} />
                      </Link>
                    }>
                    {isDemo && (
                      <div className="flex items-center gap-2 px-5 py-2.5 bg-amber-50 border-b border-amber-100 text-[12px] font-semibold text-amber-700">
                        <AlertTriangle size={13} />
                        Showing sample matches —{" "}
                        <button onClick={() => setChatOpen(true)}
                          className="underline underline-offset-2 bg-transparent border-0 cursor-pointer text-amber-700 font-semibold text-[12px] p-0">
                          chat with AI to get yours
                        </button>
                      </div>
                    )}

                    {!isDemo && (Object.keys(preferenceWeights).length > 0 || exclusions.length > 0) && (
                      <div className="flex items-center gap-2 px-5 py-2 bg-indigo-50/60 border-b border-indigo-100 text-[11.5px] font-semibold text-indigo-600">
                        <SlidersHorizontal size={12} /> Results fine-tuned by your AI preferences
                      </div>
                    )}

                    {/* Filter tabs */}
                    <div className="flex gap-2 px-5 py-3 border-b border-gray-100 overflow-x-auto" style={{ scrollbarWidth:"none" }}>
                      {FILTERS.map(f => (
                        <button key={f} onClick={() => setActiveFilter(f)}
                          className={`shrink-0 text-[12px] font-semibold px-3 py-1.5 rounded-full border transition-all cursor-pointer ${
                            activeFilter === f
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "bg-transparent text-gray-500 border-gray-200 hover:border-indigo-400 hover:text-indigo-600"
                          }`}>
                          {f}
                        </button>
                      ))}
                    </div>

                    {filtered.length === 0 ? (
                      <div className="flex flex-col items-center py-10 px-6 text-center">
                        <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-500 mb-3">
                          <Sparkles size={22} />
                        </div>
                        <p className="text-[14px] font-bold text-gray-800 mb-1">No matches for this filter</p>
                        <p className="text-[13px] text-gray-500">
                          Try "All" or{" "}
                          <button onClick={() => setChatOpen(true)}
                            className="text-indigo-600 underline underline-offset-2 bg-transparent border-0 cursor-pointer p-0 text-[13px]">
                            chat with the AI
                          </button>{" "}for personalised results.
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-100">
                        {filtered.map(opp => (
                          <RecommendationCard
                            key={opp.id}
                            opportunity={opp}
                            onSave={handleSave}
                            isBookmarked={bookmarkedIds.has(opp.id)}
                          />
                        ))}
                      </div>
                    )}
                  </Panel>
                </motion.div>
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                <Panel title="Upcoming Deadlines" icon={Clock}
                  action={
                    <Link to="/bookmarks"
                      className="flex items-center gap-1 text-[12.5px] font-semibold text-indigo-600 no-underline hover:text-indigo-800 transition-colors">
                      View saved <ChevronRight size={13} />
                    </Link>
                  }>
                  <div className="px-5 pt-1 pb-4">
                    {displayDL.map((item,i) => <DeadlineRow key={item.id} item={item} i={i} />)}
                  </div>
                </Panel>

                <Panel title="Recent Activity" icon={TrendingUp}>
                  <div className="px-5 pt-1 pb-4">
                    {displayAct.map((item,i) => <ActivityItem key={i} item={item} i={i} />)}
                  </div>
                </Panel>

                {/* Quick Actions */}
                <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
                  <h3 className="text-[13px] font-bold text-gray-800 mb-4">Quick Actions</h3>
                  <div className="space-y-2.5">
                    {[
                      { icon:MessageCircle, label:"Chat with AI",       sub:"Fine-tune your matches",      action:() => setChatOpen(true), color:"#3d5af1", bg:"#eef1fe" },
                      { icon:Globe,         label:"Browse All",          sub:"12,000+ scholarships",        href:"/opportunities",          color:"#0891b2", bg:"#ecfeff" },
                      { icon:BookmarkIcon,  label:"My Saved List",       sub:`${bookmarkedIds.size} saved`, href:"/bookmarks",              color:"#f0a500", bg:"#fef3c7" },
                      { icon:Award,         label:"Track Applications",  sub:"Manage your progress",        href:"/applications",           color:"#059669", bg:"#ecfdf5" },
                    ].map(({ icon: Icon, label, sub, href, action, color, bg }, i) => {
                      const inner = (
                        <motion.div initial={{ opacity:0, x:12 }} animate={{ opacity:1, x:0 }}
                          transition={{ delay:.38 + i*.05 }}
                          className="flex items-center gap-3 rounded-xl px-3 py-2.5 cursor-pointer hover:bg-gray-50 transition-all group"
                          onClick={action}>
                          <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-110"
                            style={{ background:bg, color }}>
                            <Icon size={16} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-bold text-gray-800 leading-none">{label}</p>
                            <p className="text-[11px] text-gray-400 mt-1">{sub}</p>
                          </div>
                          <ChevronRight size={14} className="text-gray-300 group-hover:text-gray-500 transition-colors" />
                        </motion.div>
                      );
                      return href
                        ? <Link key={label} to={href} className="no-underline block">{inner}</Link>
                        : <div key={label}>{inner}</div>;
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ═══ BOTTOM CTA ═════════════════════════════════════════════════ */}
        <section className="py-16 bg-[#0b1426] relative overflow-hidden">
          <div className="hero-glow" style={{ background:"#3d5af1", top:"50%", left:"50%", transform:"translate(-50%,-50%)", opacity:.1 }} />
          <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
            <motion.div initial={{ opacity:0, y:20 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }}>
              <h2 className="text-[32px] font-extrabold text-white mb-4">Ready to fund your future?</h2>
              <p className="text-[15px] text-white/50 mb-8 max-w-lg mx-auto">
                Join 50,000+ students who found their perfect scholarship match. It takes 2 minutes to get started.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link to="/opportunities"
                  className="inline-flex items-center gap-2 bg-amber-400 text-[#0b1426] font-bold text-[14px] px-8 py-3.5 rounded-xl no-underline hover:bg-amber-500 transition-all shadow-lg shadow-amber-400/20">
                  <Sparkles size={16} /> Start Exploring Free
                </Link>
                <Link to="/profile"
                  className="inline-flex items-center gap-2 bg-white/10 text-white font-semibold text-[14px] px-8 py-3.5 rounded-xl border border-white/15 hover:bg-white/15 transition-all">
                  <User size={16} /> Complete Profile
                </Link>
              </div>
              <p className="text-[11px] text-white/30 mt-4">No credit card required • Cancel anytime</p>
            </motion.div>
          </div>
        </section>
      </div>

      {/* ── FLOATING CHAT BUBBLE ─────────────────────────────────────── */}
      <AnimatePresence>
        {!chatOpen && (
          <motion.button initial={{ opacity:0, scale:.8 }} animate={{ opacity:1, scale:1 }} exit={{ opacity:0, scale:.8 }}
            onClick={() => setChatOpen(true)}
            className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-indigo-600 hover:bg-indigo-700 shadow-xl shadow-indigo-300/40 flex items-center justify-center text-white border-0 cursor-pointer z-40 transition-colors">
            <MessageCircle size={24} />
            {isDemo && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-amber-400 border-2 border-white" />}
          </motion.button>
        )}
      </AnimatePresence>

      {/* ── MINI CHAT POPUP ──────────────────────────────────────────── */}
      <AnimatePresence>
        {chatOpen && (
          <>
            <div className="fixed inset-0 z-40 md:hidden bg-black/30" onClick={() => setChatOpen(false)} />
            <MiniChatPopup
              onClose={() => setChatOpen(false)}
              onOpenFull={() => { setChatOpen(false); navigate("/chat"); }}
              onNewRecommendations={setRecommendations}
              onSessionUpdate={handleSessionUpdate}
            />
          </>
        )}
      </AnimatePresence>

      {/* ── VIDEO MODAL ───────────────────────────────────────────────── */}
      <AnimatePresence>
        {showVideo && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
            onClick={() => setShowVideo(false)}>
            <motion.div initial={{ scale:.9, opacity:0 }} animate={{ scale:1, opacity:1 }} exit={{ scale:.9, opacity:0 }}
              className="bg-[#0b1426] rounded-2xl p-8 max-w-lg w-full text-center border border-white/10"
              onClick={e => e.stopPropagation()}>
              <div className="w-16 h-16 rounded-full bg-amber-400/20 flex items-center justify-center mx-auto mb-4">
                <Play size={24} className="text-amber-400 ml-1" />
              </div>
              <h3 className="text-[18px] font-bold text-white mb-2">How ScholarFind Works</h3>
              <p className="text-[13px] text-white/50 mb-6">Video demo coming soon. For now, try chatting with our AI to see the magic!</p>
              <button onClick={() => { setShowVideo(false); setChatOpen(true); }}
                className="bg-amber-400 text-[#0b1426] font-bold text-[13px] px-5 py-2.5 rounded-xl hover:bg-amber-500 transition-colors">
                Try AI Chat Instead
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}