import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate, useLocation } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import {
  Sparkles, Send, RotateCcw, GraduationCap, User,
  ChevronLeft, CheckCircle, SlidersHorizontal, X,
  ArrowRight, Bookmark, Target, Clock, MessageCircle,
} from "lucide-react";
import api from "../utils/application";
import ChatCard from "../components/ChatCard";


const FONT = `system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`;
const MAX_CHARS = 500;
const CHAT_STORAGE_KEY = "scholarchat_messages";

const QUICK_REPLY_MAP = {
  gpa:         ["3.0 – 3.4", "3.5 – 3.9", "4.0", "First Class", "Second Class Upper"],
  major:       ["Computer Science", "Engineering", "Medicine", "Business", "Social Sciences", "Arts"],
  study_level: ["Undergraduate", "Masters", "PhD"],
  nationality: ["Cameroonian", "Nigerian", "Kenyan", "Ghanaian", "South African", "Other African"],
  funding:     ["Full Funding Only", "Partial OK", "Merit-Based", "Research Funding"],
  priority:    ["Prioritise GPA match", "Prioritise my major", "Prioritise nationality", "Prioritise deadline"],
  exclude:     ["Exclude UK scholarships", "Exclude US scholarships", "Exclude merit-only"],
};

const INITIAL_MESSAGE = {
  sender: "bot",
  text: "Hi there! 👋 I'm your ScholarFind AI assistant.\n\nTell me about yourself — your GPA, field of study, and nationality — and I'll find the best scholarships for you.",
  ts: Date.now(),
};

function detectChips(text = "") {
  const t = text.toLowerCase();
  if (t.includes("gpa") || t.includes("grade"))                               return QUICK_REPLY_MAP.gpa;
  if (t.includes("major") || t.includes("field") || t.includes("subject"))   return QUICK_REPLY_MAP.major;
  if (t.includes("level") || t.includes("undergrad") || t.includes("phd"))   return QUICK_REPLY_MAP.study_level;
  if (t.includes("country") || t.includes("nation") || t.includes("citizen")) return QUICK_REPLY_MAP.nationality;
  if (t.includes("funding") || t.includes("type") || t.includes("prefer"))   return QUICK_REPLY_MAP.funding;
  if (t.includes("priorit") || t.includes("important") || t.includes("weight")) return QUICK_REPLY_MAP.priority;
  if (t.includes("exclude") || t.includes("remove"))                          return QUICK_REPLY_MAP.exclude;
  return null;
}

// ── Persist messages in sessionStorage so they survive navigation ─────────────
function loadMessages() {
  try {
    const stored = sessionStorage.getItem(CHAT_STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  return [INITIAL_MESSAGE];
}

function saveMessages(msgs) {
  try {
    sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(msgs));
  } catch {}
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-3.5 py-2.5">
      {[0,1,2].map(i => (
        <motion.span key={i} className="w-2 h-2 rounded-full bg-gray-400 block"
          animate={{ y:[0,-5,0], opacity:[.4,1,.4] }}
          transition={{ duration:.9, repeat:Infinity, delay:i*.18, ease:"easeInOut" }} />
      ))}
    </div>
  );
}

function Bubble({ msg, isLast }) {
  const isBot = msg.sender === "bot";
  const time  = msg.ts
    ? new Date(msg.ts).toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" })
    : "";

  return (
    <motion.div
      initial={{ opacity:0, y:8, scale:.97 }}
      animate={{ opacity:1, y:0, scale:1 }}
      transition={{ duration:.2, ease:[.4,0,.2,1] }}
      className={`flex items-end gap-2.5 ${isBot ? "" : "flex-row-reverse"}`}
    >
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mb-0.5 ${
        isBot ? "bg-[#0b1426]" : "bg-gradient-to-br from-amber-400 to-orange-500"
      }`}>
        {isBot ? <Sparkles size={14} className="text-amber-400" /> : <User size={14} className="text-white" />}
      </div>

      <div className={`flex flex-col gap-1 ${isBot ? "items-start w-full max-w-[90%]" : "items-end max-w-[72%]"}`}>
        <div className={`px-4 py-3 text-[13.5px] leading-relaxed rounded-2xl ${
          isBot
            ? "bg-white border border-gray-200 text-gray-800 rounded-bl-sm shadow-sm w-full"
            : "bg-indigo-600 text-white rounded-br-sm shadow-md shadow-indigo-200"
        }`}>
          {isBot ? (
            <ReactMarkdown
              components={{
                a: ({ href, children }) => (
                  <a href={href} target="_blank" rel="noopener noreferrer"
                    className="text-indigo-600 underline underline-offset-2 font-semibold hover:text-indigo-800 transition-colors break-all">
                    {children}
                  </a>
                ),
                h1: ({ children }) => (
                  <h1 className="text-[15px] font-extrabold text-gray-900 mt-3 mb-2 pb-1 border-b border-gray-100">{children}</h1>
                ),
                h2: ({ children }) => (
                  <h2 className="text-[14px] font-bold text-indigo-700 mt-4 mb-1.5 flex items-center gap-1.5">
                    <span className="w-1 h-4 bg-indigo-400 rounded-full inline-block shrink-0" />
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 className="text-[13px] font-bold text-gray-800 mt-3 mb-1">{children}</h3>
                ),
                strong: ({ children }) => (
                  <strong className="font-bold text-gray-900">{children}</strong>
                ),
                ul: ({ children }) => (
                  <ul className="list-none space-y-1 mt-1.5 mb-2">{children}</ul>
                ),
                li: ({ children }) => (
                  <li className="flex items-start gap-2 text-[13px] text-gray-700 leading-relaxed">
                    <span className="text-indigo-400 mt-0.5 shrink-0">•</span>
                    <span>{children}</span>
                  </li>
                ),
                ol: ({ children }) => (
                  <ol className="list-decimal list-inside space-y-1 mt-1.5 mb-2">{children}</ol>
                ),
                p: ({ children }) => (
                  <p className="text-[13px] text-gray-800 leading-relaxed mb-2 last:mb-0">{children}</p>
                ),
                hr: () => <hr className="border-gray-200 my-3" />,
                blockquote: ({ children }) => (
                  <blockquote className="border-l-2 border-indigo-300 pl-3 text-gray-600 italic my-2">{children}</blockquote>
                ),
              }}
            >
              {msg.text}
            </ReactMarkdown>
          ) : (
            <span>{msg.text}</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-[10.5px] text-gray-400 px-0.5">
          {time}
          {!isBot && isLast && <CheckCircle size={11} className="text-indigo-500" />}
        </div>
      </div>
    </motion.div>
  );
}

function FineTuneMarker({ type, detail }) {
  return (
    <motion.div initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }}
      className={`flex items-center gap-2 mx-10 px-3.5 py-1.5 rounded-xl text-[11.5px] font-semibold ${
        type === "weight" ? "bg-indigo-50 border border-indigo-100 text-indigo-600" : "bg-red-50 border border-red-100 text-red-500"
      }`}>
      {type === "weight" ? <SlidersHorizontal size={12} /> : <X size={12} />}
      {type === "weight" ? "Priority adjusted:" : "Now excluding:"}
      <strong>{detail}</strong>
    </motion.div>
  );
}

function UrgencyPill({ days }) {
  if (days == null) return null;
  if (days < 0)   return <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">Expired</span>;
  if (days <= 7)  return <span className="text-[10px] font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">⚠ {days}d</span>;
  if (days <= 30) return <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">{days}d</span>;
  return <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">{days}d</span>;
}

export default function Chat() {
  const navigate  = useNavigate();
  const location  = useLocation();

  const [messages,         setMessages]        = useState(loadMessages);
  const [input,            setInput]           = useState("");
  const [loading,          setLoading]         = useState(false);
  const [chips,            setChips]           = useState(QUICK_REPLY_MAP.gpa);
  const [charCount,        setCharCount]       = useState(0);
  const [profile,          setProfile]         = useState({});
  const [recommendations,  setRecommendations] = useState([]);
  const [bookmarkedIds,    setBookmarkedIds]   = useState(new Set());
  const [preferenceWeights,setPrefWeights]     = useState({});
  const [exclusions,       setExclusions]      = useState([]);
  const [ftEvents,         setFtEvents]        = useState([]);

  const endRef   = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { saveMessages(messages); }, [messages]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, ftEvents]);

  useEffect(() => {
    api.get("dashboard/bookmarks/")
      .then(res => setBookmarkedIds(new Set(res.data.map(b => b.opportunity_id ?? b.opportunity?.id))))
      .catch(() => {});
  }, []);

  const handleSave = async (oppId) => {
    const isSaved = bookmarkedIds.has(oppId);
    setBookmarkedIds(prev => { const n = new Set(prev); isSaved ? n.delete(oppId) : n.add(oppId); return n; });
    try {
      if (isSaved) await api.delete(`dashboard/bookmarks/${oppId}/`);
      else         await api.post("dashboard/bookmarks/", { opportunity_id: oppId });
    } catch {
      setBookmarkedIds(prev => { const n = new Set(prev); isSaved ? n.add(oppId) : n.delete(oppId); return n; });
    }
  };

  const send = async (text = input) => {
    const t = text.trim();
    if (!t || loading) return;

    setMessages(p => [...p, { sender: "user", text: t, ts: Date.now() }]);
    setInput("");
    setCharCount(0);
    setChips(null);
    setLoading(true);
    inputRef.current?.focus();

    try {
      const { data } = await api.post("chat/", { message: t });

      setMessages(p => [...p, {
        sender: "bot",
        text: data.reply,
        ts: Date.now(),
      }]);

      if (data.recommendations?.length > 0) setRecommendations(data.recommendations);
      if (data.profile) setProfile(data.profile);

      if (data.session) {
        const { preference_weights, exclusions: excl } = data.session;
        if (preference_weights) setPrefWeights(preference_weights);
        if (excl) setExclusions(excl);
        const LABELS = { gpa:"GPA", major:"Major", nationality:"Nationality", study_level:"Study level", funding_type:"Funding type", deadline:"Deadline" };
        const newEvents = [];
        Object.entries(preference_weights || {}).forEach(([k,v]) => {
          newEvents.push({ type:"weight", detail:`${LABELS[k]||k} → ${Math.round(v*100)}%`, id:Date.now()+Math.random() });
        });
        (excl||[]).forEach(ex => {
          newEvents.push({ type:"exclusion", detail: typeof ex==="number" ? `Opportunity #${ex}` : ex, id:Date.now()+Math.random() });
        });
        if (newEvents.length) setFtEvents(p => [...p, ...newEvents]);
      }

      setChips(detectChips(data.reply));
    } catch (err) {
      const errMsg = err.response?.data?.error || "Connection error — please try again.";
      const isRateLimit = err.response?.status === 429;
      setMessages(p => [...p, {
        sender: "bot",
        text: isRateLimit
          ? "⏳ I'm temporarily rate-limited by the AI provider. Please wait about a minute and try again."
          : errMsg,
        ts: Date.now(),
      }]);
      
    }
    finally {
      setLoading(false);  
    }
  };

  const handleReset = () => {
    const fresh = [{ ...INITIAL_MESSAGE, ts: Date.now() }];
    setMessages(fresh);
    saveMessages(fresh);
    setChips(QUICK_REPLY_MAP.gpa);
    setInput(""); setCharCount(0);
    setPrefWeights({}); setExclusions([]); setFtEvents([]);
    setProfile({}); setRecommendations([]);
  };

  const profileFilled = Object.keys(profile).length > 0;
  const WEIGHT_LABELS = { gpa:"GPA", major:"Major", nationality:"Nationality", study_level:"Study level", funding_type:"Funding type", deadline:"Deadline" };

  return (
    <div style={{ fontFamily: FONT }} className="flex flex-col h-[calc(100vh-64px)] max-h-[900px]">
      <style>{`.numeric-chip{ font-variant-numeric:tabular-nums; font-feature-settings:"tnum"; }`}</style>

      <div className="flex flex-1 min-h-0 gap-5">

        {/* ── LEFT: Chat ─────────────────────────────────────────────── */}
        <div className="flex flex-col flex-1 min-w-0 bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">

          {/* Header */}
          <div className="flex items-center gap-3 px-5 py-3.5 bg-[#0b1426] shrink-0">
            <button onClick={() => navigate("/dashboard")}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/60 hover:text-white border-0 cursor-pointer transition-colors">
              <ChevronLeft size={16} />
            </button>
            <div className="w-9 h-9 rounded-full bg-amber-400/20 border border-amber-400/30 flex items-center justify-center relative">
              <Sparkles size={16} className="text-amber-400" />
              <span className="absolute bottom-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0b1426]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-bold text-white leading-none">ScholarFind AI</p>
              <p className="text-[11px] text-white/40 mt-0.5 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                Online · Scholarship & Opportunity Matching
                {(Object.keys(preferenceWeights).length > 0 || exclusions.length > 0) && (
                  <span className="ml-1 text-[10px] font-bold text-amber-400 bg-amber-400/15 border border-amber-400/25 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <SlidersHorizontal size={9} /> Tuned
                  </span>
                )}
              </p>
            </div>
            <button onClick={handleReset} title="Reset conversation"
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/50 hover:text-white border-0 cursor-pointer transition-colors">
              <RotateCcw size={14} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-4 bg-gray-50"
            style={{ scrollbarWidth:"thin", scrollbarColor:"#e2e8f0 transparent" }}>
            <div className="flex items-center gap-3 text-[11px] text-gray-400 font-semibold uppercase tracking-widest">
              <div className="flex-1 h-px bg-gray-200" /> Today <div className="flex-1 h-px bg-gray-200" />
            </div>

            <AnimatePresence initial={false}>
              {messages.map((msg, idx) => (
                <Bubble key={idx} msg={msg} isLast={idx === messages.length - 1} />
              ))}
            </AnimatePresence>

            <AnimatePresence>
              {ftEvents.map(ev => <FineTuneMarker key={ev.id} type={ev.type} detail={ev.detail} />)}
            </AnimatePresence>

            <AnimatePresence>
              {loading && (
                <motion.div key="typing" initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:6 }}
                  className="flex items-end gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[#0b1426] flex items-center justify-center shrink-0">
                    <Sparkles size={14} className="text-amber-400" />
                  </div>
                  <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm shadow-sm">
                    <TypingDots />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <div ref={endRef} />
          </div>

          {/* Quick replies */}
          <AnimatePresence>
            {chips && !loading && (
              <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:"auto" }} exit={{ opacity:0, height:0 }}
                className="flex flex-wrap gap-1.5 px-5 py-2.5 border-t border-gray-100 bg-white shrink-0">
                {chips.map(c => (
                  <button key={c} onClick={() => send(c)}
                    className="text-[12px] font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-600 hover:text-white px-3 py-1 rounded-full border-0 cursor-pointer transition-colors">
                    {c}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Input */}
          <div className="flex flex-col gap-2 px-4 pb-4 pt-2.5 bg-white border-t border-gray-100 shrink-0">
            <div className="flex items-end gap-2.5">
              <textarea ref={inputRef} rows={1} value={input}
                onChange={e => { if (e.target.value.length <= MAX_CHARS) { setInput(e.target.value); setCharCount(e.target.value.length); }}}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }}}
                onInput={e => { e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px"; }}
                disabled={loading}
                placeholder='Type your question… or "exclude UK" / "prioritise major"'
                className="flex-1 text-[13.5px] border border-gray-200 rounded-xl px-3.5 py-2.5 outline-none resize-none max-h-[120px] overflow-y-auto leading-relaxed text-gray-800 placeholder-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 bg-gray-50 transition-all"
                style={{ fontFamily: FONT }}
              />
              <button onClick={() => send()} disabled={!input.trim() || loading}
                className="w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 flex items-center justify-center text-white border-0 cursor-pointer shrink-0 transition-colors shadow-sm shadow-indigo-200">
                <Send size={17} />
              </button>
            </div>
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[11px] text-gray-400 flex items-center gap-1.5">
                <GraduationCap size={11} />
                Shift+Enter for new line · Say "exclude X" or "prioritise Y" to fine-tune
              </span>
              <span className={`text-[11px] numeric-chip ${charCount > MAX_CHARS * .9 ? "text-amber-500" : "text-gray-400"}`}>
                {charCount}/{MAX_CHARS}
              </span>
            </div>
          </div>
        </div>

        {/* ── RIGHT SIDEBAR ───────────────────────────────────────────── */}
        <div className="w-[280px] shrink-0 flex flex-col gap-4 max-xl:hidden">

          {/* Profile */}
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3.5 border-b border-gray-100">
              <div className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                <Target size={14} />
              </div>
              <span className="text-[13.5px] font-bold text-gray-800">Your Profile</span>
              {profileFilled && <span className="ml-auto text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Active</span>}
            </div>
            <div className="px-4 py-3 flex flex-col gap-2">
              {profileFilled ? (
                [["GPA", profile.gpa], ["Major", profile.major], ["Nationality", profile.nationality], ["Level", profile.study_level]]
                  .map(([k,v]) => v ? (
                    <div key={k} className="flex items-center justify-between">
                      <span className="text-[11.5px] text-gray-400 font-medium">{k}</span>
                      <span className="text-[12px] font-semibold text-gray-700">{v}</span>
                    </div>
                  ) : null)
              ) : (
                <p className="text-[12.5px] text-gray-400 leading-relaxed">Chat with me to build your profile and get personalised matches.</p>
              )}
              <Link to="/profile" className="mt-1 text-[12px] font-semibold text-indigo-600 no-underline hover:underline flex items-center gap-1">
                Edit full profile <ArrowRight size={12} />
              </Link>
            </div>
          </div>

          {/* Fine-tuning */}
          {(Object.keys(preferenceWeights).length > 0 || exclusions.length > 0) && (
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3.5 border-b border-gray-100">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600"><SlidersHorizontal size={14} /></div>
                <span className="text-[13.5px] font-bold text-gray-800">Fine-Tuning</span>
              </div>
              <div className="px-4 py-3 flex flex-col gap-2">
                {Object.entries(preferenceWeights).map(([k,v]) => (
                  <div key={k} className="flex items-center gap-2">
                    <span className="flex-1 text-[12px] text-gray-600">↑ {WEIGHT_LABELS[k]||k}</span>
                    <span className="text-[11px] font-bold text-indigo-600">{Math.round(v*100)}%</span>
                    <button onClick={() => setPrefWeights(p => { const n={...p}; delete n[k]; return n; })} className="text-gray-400 hover:text-red-500 border-0 bg-transparent cursor-pointer p-0"><X size={12} /></button>
                  </div>
                ))}
                {exclusions.map((ex,i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="flex-1 text-[12px] text-red-500">✕ {typeof ex==="number" ? `#${ex}` : ex}</span>
                    <button onClick={() => setExclusions(p => p.filter((_,j)=>j!==i))} className="text-gray-400 hover:text-red-500 border-0 bg-transparent cursor-pointer p-0"><X size={12} /></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent matches summary */}
          {recommendations.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm px-4 py-4">
              <p className="text-[13px] font-bold text-gray-800 mb-2 flex items-center gap-2">
                <Target size={14} className="text-indigo-600" />
                <span className="text-[22px] font-extrabold">{recommendations.length}</span> matches found
              </p>
              <div className="flex flex-col gap-1.5">
                {recommendations.slice(0,4).map(r => (
                  <div key={r.id} className="flex items-center justify-between gap-2">
                    <p className="text-[12px] text-gray-600 truncate flex-1">{r.title}</p>
                    <UrgencyPill days={r.deadline ? Math.ceil((new Date(r.deadline)-new Date())/86400000) : null} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm px-4 py-3 flex flex-col gap-1">
            {[
              { to:"/dashboard",     icon:MessageCircle, label:"Back to Dashboard" },
              { to:"/opportunities", icon:Target,        label:"Browse Scholarships" },
              { to:"/bookmarks",     icon:Bookmark,      label:"Saved Scholarships" },
              { to:"/applications",  icon:Clock,         label:"My Applications" },
            ].map(({ to, icon:Icon, label }) => (
              <Link key={to} to={to} className="flex items-center gap-2.5 px-2 py-2 rounded-lg text-[13px] text-gray-600 font-medium hover:bg-gray-50 hover:text-gray-900 no-underline transition-colors">
                <Icon size={14} className="text-gray-400" /> {label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}