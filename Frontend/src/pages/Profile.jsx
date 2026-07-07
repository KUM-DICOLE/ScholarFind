import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  User, GraduationCap, Target, Bell,
  Camera, CheckCircle, AlertCircle, ChevronRight, Save,
  Shield, Lock, Trash2, Eye, EyeOff, Pencil, X
} from "lucide-react";
import { profileAPI } from "../utils/application";   
 
const DEMO_PROFILE = {
  username: "kum",
  full_name: "kum cole",
  email: "kum@email.com",
  gpa: "3.7",
  major: "Computer Science",
  nationality: "Cameroonian",
  study_level: "Masters",
  field_of_interest: ["STEM", "Artificial Intelligence", "Data Science"],
  funding_preferences: ["Full Funding", "Merit-Based"],
  bio: "Passionate about leveraging AI to solve African development challenges. Looking for fully-funded opportunities in Europe and North America.",
  linkedin: "linkedin.com/in/amaradiallo",
  notifications_email: true,
  notifications_deadline: true,
  notifications_new_matches: true,
  profile_complete: 80,
};
 
const STUDY_LEVELS   = ["Undergraduate", "Masters", "PhD", "Postdoc"];
const MAJORS         = ["Computer Science", "Engineering", "Medicine", "Business", "Law", "Social Sciences", "Arts & Humanities", "Natural Sciences"];
const NATIONALITIES  = ["Cameroonian", "Nigerian", "Kenyan", "Ghanaian", "South African", "Ethiopian", "Senegalese", "Other African", "Asian", "European", "Latin American"];
const INTERESTS      = ["STEM", "Artificial Intelligence", "Data Science", "Healthcare", "Sustainability", "Education", "Development", "Arts", "Business", "Law", "Social Impact"];
const FUNDING_TYPES  = ["Full Funding", "Partial Funding", "Merit-Based", "Need-Based", "Research Grants"];
 
function CompletionRing({ pct }) {
  const r = 28, c = 2 * Math.PI * r;
  const color = pct >= 80 ? "var(--emerald)" : pct >= 50 ? "var(--gold)" : "var(--indigo)";
  return (
    <div style={{ position: "relative", width: 72, height: 72 }}>
      <svg width="72" height="72" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="36" cy="36" r={r} fill="none" stroke="var(--border)" strokeWidth="5" />
        <circle cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="5"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} strokeLinecap="round"
          style={{ transition: "stroke-dashoffset .6s ease" }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: 15, fontWeight: 800, color, lineHeight: 1 }}>{pct}%</span>
        <span style={{ fontSize: 9, color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em" }}>Done</span>
      </div>
    </div>
  );
}
 
function Section({ title, icon: Icon, children, action }) {
  return (
    <div className="card" style={{ overflow: "hidden", marginBottom: 18 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 32, height: 32, borderRadius: "var(--r-sm)", background: "var(--indigo-light)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--indigo)" }}>
            <Icon size={16} />
          </div>
          <span style={{ fontFamily: "var(--font-display)", fontSize: 14.5, fontWeight: 700, color: "var(--text-1)" }}>{title}</span>
        </div>
        {action}
      </div>
      <div style={{ padding: "20px" }}>{children}</div>
    </div>
  );
}
 
function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: "block", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".06em", color: "var(--text-3)", marginBottom: 6 }}>{label}</label>
      {children}
    </div>
  );
}
 
function Toggle({ checked, onChange, label, sub }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
      <div>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text-1)" }}>{label}</div>
        {sub && <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 2 }}>{sub}</div>}
      </div>
      <button onClick={() => onChange(!checked)} style={{
        width: 44, height: 24, borderRadius: 12,
        background: checked ? "var(--indigo)" : "var(--border)",
        border: "none", cursor: "pointer", position: "relative",
        transition: "background .2s", flexShrink: 0,
      }}>
        <span style={{
          position: "absolute", top: 3, left: checked ? 23 : 3,
          width: 18, height: 18, borderRadius: "50%", background: "#fff",
          transition: "left .2s", boxShadow: "0 1px 4px rgba(0,0,0,.2)",
        }} />
      </button>
    </div>
  );
}
 
function MultiChips({ options, selected, onChange }) {
  const toggle = (opt) => {
    onChange(selected.includes(opt) ? selected.filter((s) => s !== opt) : [...selected, opt]);
  };
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
      {options.map((opt) => {
        const active = selected.includes(opt);
        return (
          <button key={opt} onClick={() => toggle(opt)} style={{
            padding: "5px 12px", borderRadius: 20,
            border: "1.5px solid", fontFamily: "var(--font-body)",
            borderColor: active ? "var(--indigo)" : "var(--border)",
            background: active ? "var(--indigo)" : "transparent",
            color: active ? "#fff" : "var(--text-2)",
            fontSize: 12.5, fontWeight: 600, cursor: "pointer",
            transition: "all .12s",
          }}>{opt}</button>
        );
      })}
    </div>
  );
}
 
function Toast({ message, type = "success", onClose }) {
  return (
    <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
      style={{ position: "fixed", bottom: 28, left: "50%", transform: "translateX(-50%)", zIndex: 200,
        background: type === "success" ? "var(--navy)" : "#dc2626",
        color: "#fff", padding: "12px 20px", borderRadius: "var(--r-md)",
        display: "flex", alignItems: "center", gap: 10, boxShadow: "var(--shadow-lg)",
        fontSize: 13.5, fontWeight: 600, fontFamily: "var(--font-body)", whiteSpace: "nowrap",
      }}>
      {type === "success" ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
      {message}
      <button onClick={onClose} style={{ background: "none", border: "none", color: "rgba(255,255,255,.6)", cursor: "pointer", marginLeft: 4, display: "flex" }}><X size={14} /></button>
    </motion.div>
  );
}
 
export default function Profile() {
  const [profile, setProfile] = useState(DEMO_PROFILE);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [showPwPanel, setShowPwPanel] = useState(false);
  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [showPw, setShowPw] = useState(false);
  const fileRef = useRef(null);
 
  useEffect(() => {
    profileAPI.get()
      .then((res) => setProfile(res.data))
      .catch((err) => console.error("Failed to load profile:", err));
  }, []);
 
  const set = (key, val) => setProfile((p) => ({ ...p, [key]: val }));
 
  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await profileAPI.update(profile);
      setProfile(res.data);
      setSaving(false);
      setToast({ message: "Profile saved successfully!", type: "success" });
    } catch (error) {
      console.error("Profile save error:", error);
      setSaving(false);
      setToast({ message: "Unable to save profile. Please try again.", type: "error" });
    }
    setTimeout(() => setToast(null), 3500);
  };
 
  // Recalculate completion % (matches backend logic)
  const calcCompletion = () => {
    const fields = [profile.full_name, profile.email, profile.gpa, profile.major, profile.nationality, profile.study_level, profile.bio, profile.field_of_interest?.length > 0];
    return Math.round((fields.filter(Boolean).length / fields.length) * 100);
  };
  const completion = calcCompletion();
 
  const missingFields = [
    !profile.gpa && "GPA",
    !profile.major && "Major",
    !profile.nationality && "Nationality",
    !profile.bio && "Bio",
    !profile.field_of_interest?.length && "Fields of Interest",
  ].filter(Boolean);
 
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ maxWidth: 860, margin: "0 auto" }}>
      <style>{`
        .profile-input { width:100%; padding:9px 12px; border:1.5px solid var(--border); border-radius:var(--r-md); font-family:var(--font-body); font-size:13.5px; color:var(--text-1); background:var(--bg-surface-2); outline:none; transition:border-color .15s,box-shadow .15s; }
        .profile-input:focus { border-color:var(--indigo); box-shadow:var(--shadow-focus); background:var(--bg-surface); }
        .profile-input::placeholder { color:var(--text-3); }
        .profile-select { width:100%; padding:9px 12px; border:1.5px solid var(--border); border-radius:var(--r-md); font-family:var(--font-body); font-size:13.5px; color:var(--text-1); background:var(--bg-surface-2); outline:none; cursor:pointer; transition:border-color .15s; }
        .profile-select:focus { border-color:var(--indigo); }
        .profile-textarea { width:100%; padding:9px 12px; border:1.5px solid var(--border); border-radius:var(--r-md); font-family:var(--font-body); font-size:13.5px; color:var(--text-1); background:var(--bg-surface-2); outline:none; resize:vertical; min-height:80px; transition:border-color .15s; line-height:1.6; }
        .profile-textarea:focus { border-color:var(--indigo); box-shadow:var(--shadow-focus); background:var(--bg-surface); }
        .profile-textarea::placeholder { color:var(--text-3); }
      `}</style>
 
      {/* Page header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 800, color: "var(--text-1)", letterSpacing: "-0.5px", marginBottom: 6 }}>My Profile</h1>
        <p style={{ fontSize: 14, color: "var(--text-2)" }}>Keep your profile updated to get better scholarship matches</p>
      </div>
 
      <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 20, alignItems: "start" }}>
 
        {/* ── Left column ───────────────────────────────────── */}
        <div>
 
          {/* ── Identity ── */}
          <Section title="Personal Information" icon={User}>
            {/* Avatar */}
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24, paddingBottom: 20, borderBottom: "1px solid var(--border)" }}>
              <div style={{ position: "relative" }}>
                <div style={{ width: 64, height: 64, borderRadius: "50%", background: "linear-gradient(135deg,var(--gold),#f97316)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 800, color: "var(--navy)" }}>
                  {profile.full_name ? profile.full_name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase() : "?"}
                </div>
                <button onClick={() => fileRef.current?.click()} style={{ position: "absolute", bottom: -2, right: -2, width: 22, height: 22, borderRadius: "50%", background: "var(--indigo)", border: "2px solid var(--bg-surface)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                  <Camera size={11} style={{ color: "#fff" }} />
                </button>
                <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} />
              </div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text-1)" }}>{profile.full_name || "Your Name"}</div>
                <div style={{ fontSize: 13, color: "var(--text-3)", marginTop: 2 }}>{profile.email}</div>
                <div style={{ fontSize: 12, color: "var(--indigo)", fontWeight: 600, marginTop: 4 }}>{profile.study_level} · {profile.major || "No major set"}</div>
              </div>
            </div>
 
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
              <Field label="Full Name">
                <input className="profile-input" value={profile.full_name} onChange={(e) => set("full_name", e.target.value)} placeholder="Your full name" />
              </Field>
              <Field label="Email Address">
                <input className="profile-input" value={profile.email} onChange={(e) => set("email", e.target.value)} placeholder="your@email.com" type="email" />
              </Field>
              <Field label="LinkedIn (optional)">
                <input className="profile-input" value={profile.linkedin || ""} onChange={(e) => set("linkedin", e.target.value)} placeholder="linkedin.com/in/yourname" />
              </Field>
            </div>
 
            <Field label="Bio">
              <textarea className="profile-textarea" value={profile.bio || ""} onChange={(e) => set("bio", e.target.value)} placeholder="Briefly describe your academic background and goals…" />
            </Field>
          </Section>
 
          {/* ── Academic ── */}
          <Section title="Academic Profile" icon={GraduationCap}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
              <Field label="GPA / Grade">
                <input className="profile-input" value={profile.gpa || ""} onChange={(e) => set("gpa", e.target.value)} placeholder="e.g. 3.7 or First Class" />
              </Field>
              <Field label="Study Level">
                <select className="profile-select" value={profile.study_level || ""} onChange={(e) => set("study_level", e.target.value)}>
                  <option value="">Select level…</option>
                  {STUDY_LEVELS.map((l) => <option key={l}>{l}</option>)}
                </select>
              </Field>
              <Field label="Major / Field of Study">
                <select className="profile-select" value={profile.major || ""} onChange={(e) => set("major", e.target.value)}>
                  <option value="">Select major…</option>
                  {MAJORS.map((m) => <option key={m}>{m}</option>)}
                </select>
              </Field>
              <Field label="Nationality">
                <select className="profile-select" value={profile.nationality || ""} onChange={(e) => set("nationality", e.target.value)}>
                  <option value="">Select nationality…</option>
                  {NATIONALITIES.map((n) => <option key={n}>{n}</option>)}
                </select>
              </Field>
            </div>
          </Section>
 
          {/* ── Preferences ── */}
          <Section title="Scholarship Preferences" icon={Target}>
            <Field label="Fields of Interest">
              <MultiChips options={INTERESTS} selected={profile.field_of_interest || []} onChange={(v) => set("field_of_interest", v)} />
            </Field>
            <div style={{ marginTop: 16 }}>
              <Field label="Funding Types">
                <MultiChips options={FUNDING_TYPES} selected={profile.funding_preferences || []} onChange={(v) => set("funding_preferences", v)} />
              </Field>
            </div>
          </Section>
 
          {/* ── Notifications ── */}
          <Section title="Notification Preferences" icon={Bell}>
            <Toggle label="Email Notifications" sub="Receive scholarship updates by email" checked={profile.notifications_email} onChange={(v) => set("notifications_email", v)} />
            <Toggle label="Deadline Alerts" sub="Get reminded 7 days before deadlines" checked={profile.notifications_deadline} onChange={(v) => set("notifications_deadline", v)} />
            <Toggle label="New Match Alerts" sub="Notify me when new matches are found" checked={profile.notifications_new_matches} onChange={(v) => set("notifications_new_matches", v)} />
          </Section>
 
          {/* ── Security ── */}
          <Section title="Security" icon={Shield}
            action={<button onClick={() => setShowPwPanel((p) => !p)} style={{ fontSize: 12.5, fontWeight: 600, color: "var(--indigo)", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
              <Pencil size={13} /> Change Password
            </button>}>
            <AnimatePresence>
              {showPwPanel && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: .2 }}>
                  <Field label="Current Password">
                    <div style={{ position: "relative" }}>
                      <input className="profile-input" type={showPw ? "text" : "password"} value={pwForm.current} onChange={(e) => setPwForm((p) => ({ ...p, current: e.target.value }))} placeholder="••••••••" style={{ paddingRight: 40 }} />
                      <button onClick={() => setShowPw((p) => !p)} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--text-3)" }}>
                        {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </Field>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
                    <Field label="New Password">
                      <input className="profile-input" type="password" value={pwForm.next} onChange={(e) => setPwForm((p) => ({ ...p, next: e.target.value }))} placeholder="••••••••" />
                    </Field>
                    <Field label="Confirm Password">
                      <input className="profile-input" type="password" value={pwForm.confirm} onChange={(e) => setPwForm((p) => ({ ...p, confirm: e.target.value }))} placeholder="••••••••" />
                    </Field>
                  </div>
                  <button className="btn-primary" style={{ marginTop: 4 }}>
                    <Lock size={14} /> Update Password
                  </button>
                  <div style={{ marginTop: 16 }} />
                </motion.div>
              )}
            </AnimatePresence>
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 0", borderTop: showPwPanel ? "1px solid var(--border)" : "none" }}>
              <CheckCircle size={15} style={{ color: "var(--emerald)" }} />
              <span style={{ fontSize: 13, color: "var(--text-2)" }}>Account secured with a password</span>
            </div>
          </Section>
 
          {/* ── Danger zone ── */}
          <div className="card" style={{ padding: "16px 20px", border: "1.5px solid #fca5a5", marginBottom: 18 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "var(--red)", marginBottom: 3 }}>Delete Account</div>
                <div style={{ fontSize: 13, color: "var(--text-3)" }}>Permanently remove your account and all data</div>
              </div>
              <button style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: "var(--r-md)", border: "1.5px solid #fca5a5", background: "transparent", color: "var(--red)", fontWeight: 600, fontSize: 13, cursor: "pointer", fontFamily: "var(--font-body)", transition: "background .12s" }}
                onMouseEnter={(e) => e.currentTarget.style.background = "var(--red-light)"}
                onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
                <Trash2 size={14} /> Delete
              </button>
            </div>
          </div>
 
          {/* Save button */}
          <button className="btn-primary" onClick={handleSave} disabled={saving}
            style={{ width: "100%", justifyContent: "center", padding: "13px", fontSize: 15, opacity: saving ? .7 : 1 }}>
            {saving ? (
              <><span style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,.4)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin .7s linear infinite", display: "inline-block" }} /> Saving…</>
            ) : (
              <><Save size={16} /> Save All Changes</>
            )}
          </button>
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
 
        {/* ── Right sidebar ─────────────────────────────────── */}
        <div style={{ position: "sticky", top: 88, display: "flex", flexDirection: "column", gap: 16 }}>
 
          {/* Completion card */}
          <div className="card" style={{ padding: "20px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
              <CompletionRing pct={completion} />
              <div>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 800, color: "var(--text-1)" }}>Profile Strength</div>
                <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 2 }}>
                  {completion >= 80 ? "Great! You'll get top matches" : "Add more info for better matches"}
                </div>
              </div>
            </div>
            {missingFields.length > 0 && (
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em", color: "var(--text-3)", marginBottom: 8 }}>Missing fields</div>
                {missingFields.map((f) => (
                  <div key={f} style={{ display: "flex", alignItems: "center", gap: 7, padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
                    <AlertCircle size={13} style={{ color: "var(--amber)", flexShrink: 0 }} />
                    <span style={{ fontSize: 13, color: "var(--text-2)" }}>{f}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
 
          {/* Match quality card */}
          <div className="card" style={{ padding: "18px 20px" }}>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 13.5, fontWeight: 700, color: "var(--text-1)", marginBottom: 12 }}>Your Match Quality</div>
            {[
              { label: "Scholarship matches",    value: "94", unit: "found" },
              { label: "Avg. match accuracy",    value: "87", unit: "%" },
              { label: "Eligible for",           value: "340+", unit: "scholarships" },
            ].map(({ label, value, unit }) => (
              <div key={label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                <span style={{ fontSize: 12.5, color: "var(--text-2)" }}>{label}</span>
                <span style={{ fontSize: 14, fontWeight: 800, color: "var(--indigo)" }}>{value} <span style={{ fontSize: 11, fontWeight: 500, color: "var(--text-3)" }}>{unit}</span></span>
              </div>
            ))}
          </div>
 
          {/* Quick links */}
          <div className="card" style={{ padding: "14px 18px" }}>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 700, color: "var(--text-1)", marginBottom: 10 }}>Quick Links</div>
            {[
              { label: "View my matches",    href: "/dashboard" },
              { label: "Saved scholarships", href: "/bookmarks" },
              { label: "My applications",    href: "/applications" },
            ].map(({ label, href }) => (
              <a key={label} href={href} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 0", borderBottom: "1px solid var(--border)", textDecoration: "none", color: "var(--text-2)", fontSize: 13.5, fontWeight: 500, transition: "color .12s" }}
                onMouseEnter={(e) => e.currentTarget.style.color = "var(--indigo)"}
                onMouseLeave={(e) => e.currentTarget.style.color = "var(--text-2)"}>
                {label} <ChevronRight size={14} />
              </a>
            ))}
          </div>
        </div>
      </div>
 
      {/* Toast */}
      <AnimatePresence>
        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      </AnimatePresence>
    </motion.div>
  );
}