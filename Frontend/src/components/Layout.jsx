import { useState, useRef, useEffect } from "react";
import { Outlet, Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  GraduationCap, LayoutDashboard, Bookmark, Search,
  Bell, ChevronDown, LogOut, User, Settings,
  Twitter, Linkedin, Github, Mail,
  Sparkles, MessageCircle, Menu, X, Clock
} from "lucide-react";
import {
  fetchNotifications,
  markNotificationRead,
  subscribeNewsletter,
  clearAuth,
  getStoredUsername,
} from "../utils/dashboardAxios";

const FONT = `system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`;

const FALLBACK_NOTIFICATIONS = [
  { id:1, text:"New scholarship matches found for your profile",  time:"2m ago", is_read:false, type:"match"    },
  { id:2, text:"Commonwealth Scholarship deadline in 7 days",     time:"1h ago", is_read:false, type:"deadline" },
  { id:3, text:"Your profile is 80% complete — add your GPA",     time:"3h ago", is_read:true,  type:"profile"  },
];

// ── Dropdown ──────────────────────────────────────────────────────────────────
function Dropdown({ trigger, children, align = "right" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  return (
    <div style={{ position:"relative" }} ref={ref}>
      <div onClick={() => setOpen(p => !p)} style={{ cursor:"pointer" }}>{trigger}</div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity:0, y:6, scale:.97 }}
            animate={{ opacity:1, y:0, scale:1 }}
            exit={{ opacity:0, y:4, scale:.97 }}
            transition={{ duration:.15 }}
            style={{
              position:"absolute", [align]:0, top:"calc(100% + 8px)",
              background:"#fff", border:"1px solid #e4e9f2",
              borderRadius:14, boxShadow:"0 8px 32px rgba(11,20,38,.12)",
              zIndex:1000, minWidth:220, overflow:"hidden",
              fontFamily:FONT,
            }}
          >{children}</motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Mobile Menu ───────────────────────────────────────────────────────────────
function MobileMenu({ isOpen, onClose, navLinks, username, onLogout }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            onClick={onClose}
            style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", zIndex:40 }} />
          <motion.div
            initial={{ x:"100%" }} animate={{ x:0 }} exit={{ x:"100%" }}
            transition={{ type:"spring", damping:25, stiffness:200 }}
            style={{ position:"fixed", right:0, top:0, bottom:0, width:"280px",
              background:"#0b1426", zIndex:50, display:"flex", flexDirection:"column" }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between",
              padding:"20px", borderBottom:"1px solid rgba(255,255,255,0.1)" }}>
              <span style={{ fontSize:15, fontWeight:700, color:"#fff" }}>Menu</span>
              <button onClick={onClose}
                style={{ width:32, height:32, borderRadius:8, background:"rgba(255,255,255,0.1)",
                  border:"none", display:"flex", alignItems:"center", justifyContent:"center",
                  color:"#fff", cursor:"pointer" }}>
                <X size={16} />
              </button>
            </div>
            <nav style={{ flex:1, padding:16 }}>
              {navLinks.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} onClick={onClose}
                  style={({ isActive }) => ({
                    display:"flex", alignItems:"center", gap:12, padding:"12px 16px",
                    borderRadius:12, fontSize:14, fontWeight:600, textDecoration:"none",
                    marginBottom:4, transition:"all 0.12s",
                    color: isActive ? "#f0a500" : "rgba(255,255,255,0.6)",
                    background: isActive ? "rgba(240,165,0,0.1)" : "transparent",
                  })}>
                  <Icon size={18} />{label}
                </NavLink>
              ))}
            </nav>
            <div style={{ padding:16, borderTop:"1px solid rgba(255,255,255,0.1)" }}>
              <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:16 }}>
                <div style={{ width:36, height:36, borderRadius:"50%",
                  background:"linear-gradient(135deg,#f0a500,#f97316)",
                  display:"flex", alignItems:"center", justifyContent:"center",
                  fontSize:11, fontWeight:800, color:"#0b1426" }}>
                  {username.slice(0,2).toUpperCase()}
                </div>
                <div>
                  <p style={{ fontSize:13, fontWeight:700, color:"#fff" }}>{username}</p>
                  <p style={{ fontSize:11, color:"rgba(255,255,255,0.4)" }}>Student Account</p>
                </div>
              </div>
              <button onClick={() => { onClose(); onLogout(); }}
                style={{ width:"100%", display:"flex", alignItems:"center", gap:8, padding:"10px 16px",
                  borderRadius:12, fontSize:13, fontWeight:600, color:"#ef4444",
                  background:"transparent", border:"none", cursor:"pointer" }}
                onMouseEnter={e => e.currentTarget.style.background = "rgba(239,68,68,0.1)"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                <LogOut size={16} /> Log Out
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export default function Layout() {
  const navigate  = useNavigate();
  const location  = useLocation();

  const username = getStoredUsername() || "Student";
  const initials = username.slice(0,2).toUpperCase();
  const [notifications, setNotifications] = useState(FALLBACK_NOTIFICATIONS);
  const [mobileOpen,    setMobileOpen]    = useState(false);
  const [newsletter,    setNewsletter]    = useState("");
  const [subLoading,    setSubLoading]    = useState(false);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  useEffect(() => {
    fetchNotifications()
      .then(({ data }) => setNotifications(data))
      .catch(() => {}); 
  }, []);

  useEffect(() => {
    const checkAuth = () => {
      if (!localStorage.getItem("access_token")) navigate("/login");
    };
    checkAuth();
    window.addEventListener("storage", checkAuth);
    return () => window.removeEventListener("storage", checkAuth);
  }, [navigate]);

  const handleLogout = () => {
    clearAuth();
    navigate("/login");
  };

  const handleReadNotif = async (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read:true } : n));
    try { await markNotificationRead(id); } catch {}
  };

  const handleSubscribe = async () => {
    if (!newsletter.trim()) return;
    setSubLoading(true);
    try {
      await subscribeNewsletter(newsletter);
      setNewsletter("");
      alert("Subscribed successfully!");
    } catch {
      alert("Could not subscribe. Please try again.");
    } finally { setSubLoading(false); }
  };

  const navLinks = [
    { to:"/dashboard",     label:"Dashboard",   icon:LayoutDashboard },
    { to:"/chat",          label:"AI Chat",      icon:MessageCircle   },
    { to:"/opportunities", label:"Opportunities", icon:Search          },
    { to:"/bookmarks",     label:"Saved",        icon:Bookmark        },
  ];

  const footerCols = {
    Product: [
      { label:"Dashboard",    to:"/dashboard"     },
      { label:"AI Chat",      to:"/chat"          },
      { label:"Opportunities", to:"/opportunities" },
      { label:"Saved",        to:"/bookmarks"     },
      { label:"Profile",      to:"/profile"       },
    ],
    Resources: [
      { label:"How It Works",     to:"/how-it-works" },
      { label:"Application Tips", to:"/tips"          },
      { label:"Blog",             to:"/blog"          },
      { label:"FAQ",              to:"/faq"           },
    ],
    Company: [
      { label:"About Us",       to:"/about"   },
      { label:"Contact",        to:"/contact" },
      { label:"Privacy Policy", to:"/privacy" },
      { label:"Terms of Use",   to:"/terms"   },
    ],
  };

  const S = `
    * { font-family: ${FONT}; box-sizing: border-box; }
    html, body { max-width: 100%; overflow-x: hidden; }
    .sf-layout { min-height:100vh; display:flex; flex-direction:column; width:100%; max-width:100%; overflow-x:hidden; }
    .sf-announce {
      background: linear-gradient(90deg, #3d5af1, #5b21b6);
      text-align:center; padding:7px 16px; font-size:12.5px;
      color:rgba(255,255,255,.88); display:flex; align-items:center;
      justify-content:center; gap:8px; font-family:${FONT}; flex-wrap:wrap;
    }
    .sf-announce a { color:#f0a500; font-weight:700; text-decoration:none; }
    .sf-header { background:#0b1426; position:sticky; top:0; z-index:100; border-bottom:1px solid rgba(255,255,255,.08); width:100%; }
    .sf-header-inner { max-width:1280px; margin:0 auto; padding:0 28px; height:64px; display:flex; align-items:center; }
    .sf-logo { display:flex; align-items:center; gap:10px; text-decoration:none; flex-shrink:0; margin-right:36px; }
    .sf-logo-mark { width:36px; height:36px; background:#f0a500; border-radius:10px; display:flex; align-items:center; justify-content:center; color:#0b1426; }
    .sf-logo-name { font-size:17px; font-weight:800; color:#fff; letter-spacing:-0.3px; }
    .sf-logo-name em { color:#f0a500; font-style:normal; }
    .sf-nav { display:flex; align-items:center; gap:2px; flex:1; min-width:0; }
    .sf-navlink {
      display:flex; align-items:center; gap:6px; padding:7px 13px;
      border-radius:8px; font-size:13.5px; font-weight:600; font-family:${FONT};
      text-decoration:none; transition:all .12s;
      color:rgba(255,255,255,.6); position:relative; white-space:nowrap;
    }
    .sf-navlink:hover { background:rgba(255,255,255,.07); color:rgba(255,255,255,.9); }
    .sf-navlink.active { background:rgba(61,90,241,.18); color:#fff; }
    .sf-navlink.active.chat-link { background:rgba(240,165,0,.15); color:#f0a500; }
    .sf-navlink.chat-link:hover { background:rgba(240,165,0,.1); color:#f0a500; }
    .sf-right { display:flex; align-items:center; gap:8px; margin-left:auto; flex-shrink:0; }
    .sf-icon-btn {
      width:36px; height:36px; border-radius:8px;
      background:rgba(255,255,255,.07); border:1px solid rgba(255,255,255,.08);
      display:flex; align-items:center; justify-content:center;
      cursor:pointer; color:rgba(255,255,255,.6);
      transition:background .12s,color .12s; position:relative; flex-shrink:0;
      text-decoration:none;
    }
    .sf-icon-btn:hover { background:rgba(255,255,255,.13); color:#fff; }
    .notif-dot {
      position:absolute; top:6px; right:6px; width:7px; height:7px;
      border-radius:50%; background:#ef4444; border:1.5px solid #0b1426;
    }
    .sf-userpill {
      display:flex; align-items:center; gap:8px; padding:5px 10px 5px 5px;
      background:rgba(255,255,255,.07); border:1px solid rgba(255,255,255,.08);
      border-radius:40px; cursor:pointer; transition:background .12s;
    }
    .sf-userpill:hover { background:rgba(255,255,255,.13); }
    .sf-avatar {
      width:28px; height:28px; border-radius:50%;
      background:linear-gradient(135deg,#f0a500,#f97316);
      display:flex; align-items:center; justify-content:center;
      font-size:11px; font-weight:800; color:#0b1426; flex-shrink:0;
      font-variant-numeric:tabular-nums;
    }
    .sf-uname { font-size:13px; font-weight:600; color:rgba(255,255,255,.85); white-space:nowrap; }
    .sf-mobile-btn { display:none !important; }
    @media(max-width:768px) {
      .sf-nav { display:none; }
      .sf-desktop-only { display:none !important; }
      .sf-mobile-btn { display:flex !important; }
      .sf-header-inner { padding-left:16px; padding-right:16px; }
    }
    .dd-notif-header { padding:12px 16px 10px; border-bottom:1px solid #e4e9f2; display:flex; align-items:center; gap:8px; }
    .dd-notif-item { padding:12px 16px; border-bottom:1px solid #e4e9f2; cursor:pointer; transition:background .12s; }
    .dd-notif-item:last-of-type { border-bottom:none; }
    .dd-notif-item:hover { background:#f8fafd; }
    .dd-notif-item.unread { background:#eef1fe; }
    .dd-notif-item.unread:hover { background:#e0e7ff; }
    .dd-menu-hd { padding:14px 16px 10px; border-bottom:1px solid #e4e9f2; }
    .dd-menu-item {
      display:flex; align-items:center; gap:10px; padding:10px 16px;
      font-size:13.5px; font-weight:500; color:#0b1426; cursor:pointer;
      transition:background .12s; text-decoration:none; font-family:${FONT};
    }
    .dd-menu-item:hover { background:#f8fafd; }
    .dd-menu-item.danger { color:#dc2626; }
    .dd-menu-item.danger:hover { background:#fef2f2; }
    .dd-sep { height:1px; background:#e4e9f2; margin:4px 0; }
    .sf-main { flex:1 1 auto; width:100%; min-width:0; }
    .sf-page-container { max-width:1280px; margin:0 auto; width:100%; padding:28px; box-sizing:border-box; min-width:0; }
    @media(max-width:640px) { .sf-page-container { padding:16px; } }
    .sf-footer { background:#0b1426; margin-top:auto; width:100%; }
    .sf-footer-body { max-width:1280px; margin:0 auto; padding:56px 28px 32px; }
    .sf-footer-grid { display:grid; grid-template-columns:2fr 1fr 1fr 1fr; gap:48px; padding-bottom:40px; border-bottom:1px solid rgba(255,255,255,.08); }
    .sf-footer-desc { font-size:13.5px; color:rgba(255,255,255,.4); line-height:1.7; max-width:260px; margin-bottom:20px; }
    .sf-footer-stat-num { display:block; font-size:22px; font-weight:800; color:#f0a500; font-variant-numeric:tabular-nums; }
    .sf-footer-stat-lbl { font-size:11px; color:rgba(255,255,255,.35); margin-top:1px; }
    .sf-social-btn { width:34px; height:34px; border-radius:8px; background:rgba(255,255,255,.06); border:1px solid rgba(255,255,255,.08); display:flex; align-items:center; justify-content:center; color:rgba(255,255,255,.45); cursor:pointer; text-decoration:none; transition:background .12s,color .12s; }
    .sf-social-btn:hover { background:rgba(255,255,255,.12); color:#fff; }
    .sf-footer-col-title { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.09em; color:rgba(255,255,255,.35); margin-bottom:16px; }
    .sf-footer-lnk { display:block; font-size:13.5px; color:rgba(255,255,255,.5); text-decoration:none; margin-bottom:10px; transition:color .12s; }
    .sf-footer-lnk:hover { color:rgba(255,255,255,.88); }
    .sf-newsletter-input { flex:1; min-width:0; padding:8px 12px; background:rgba(255,255,255,.07); border:1px solid rgba(255,255,255,.1); border-radius:8px; font-family:${FONT}; font-size:13px; color:#fff; outline:none; transition:border-color .12s; }
    .sf-newsletter-input::placeholder { color:rgba(255,255,255,.3); }
    .sf-newsletter-input:focus { border-color:rgba(240,165,0,.5); }
    .sf-newsletter-btn { padding:8px 14px; background:#f0a500; color:#0b1426; font-size:12px; font-weight:700; border:none; border-radius:8px; cursor:pointer; font-family:${FONT}; transition:background .12s; flex-shrink:0; }
    .sf-newsletter-btn:hover { background:#c47f00; }
    .sf-newsletter-btn:disabled { opacity:0.6; cursor:not-allowed; }
    @media(max-width:900px) { .sf-footer-grid{grid-template-columns:1fr 1fr;gap:32px;} .sf-footer-brand-col{grid-column:1/-1;} }
    @media(max-width:640px) { .sf-footer-body{padding:36px 16px 24px;} .sf-footer-grid{grid-template-columns:1fr;} }
  `;

  return (
    <>
      <style>{S}</style>
      <div className="sf-layout">

        {/* Announcement strip */}
        <div className="sf-announce">
          <Sparkles size={13} />
          <span>🎓 <strong>500+ new scholarships</strong> added this week —{" "}
            <Link to="/opportunities">browse them now</Link>
          </span>
        </div>

        {/* ── Header ─────────────────────────────────────────────────────── */}
        <header className="sf-header">
          <div className="sf-header-inner">
            <Link to="/dashboard" className="sf-logo">
              <div className="sf-logo-mark"><GraduationCap size={19} /></div>
              <span className="sf-logo-name">Scholar<em>Find</em></span>
            </Link>

            <nav className="sf-nav">
              {navLinks.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to}
                  className={({ isActive }) =>
                    `sf-navlink${to === "/chat" ? " chat-link" : ""}${isActive ? " active" : ""}`
                  }>
                  <Icon size={15} />{label}
                </NavLink>
              ))}
            </nav>

            <div className="sf-right">
              <Link to="/opportunities" className="sf-icon-btn sf-desktop-only" title="Search scholarships">
                <Search size={16} />
              </Link>

              {/* ── Notifications (loaded from API via dashboardAxios) ── */}
              <div className="sf-desktop-only">
                <Dropdown trigger={
                  <button className="sf-icon-btn">
                    <Bell size={16} />
                    {unreadCount > 0 && <span className="notif-dot" />}
                  </button>
                }>
                  <div className="dd-notif-header">
                    <span style={{ fontSize:13, fontWeight:700, color:"#0b1426" }}>Notifications</span>
                    {unreadCount > 0 && (
                      <span style={{ fontSize:11, background:"#3d5af1", color:"#fff", padding:"1px 7px", borderRadius:20, fontWeight:700 }}>
                        {unreadCount}
                      </span>
                    )}
                  </div>
                  {notifications.map(n => (
                    <div key={n.id}
                      className={`dd-notif-item${!n.is_read ? " unread" : ""}`}
                      onClick={() => handleReadNotif(n.id)}>
                      <div className="flex items-center gap-2 mb-1">
                        {n.type === "match"    && <Sparkles size={12} className="text-indigo-500" />}
                        {n.type === "deadline" && <Clock    size={12} className="text-red-500"    />}
                        {n.type === "profile"  && <User     size={12} className="text-amber-500"  />}
                        <p style={{ fontSize:13, color:"#0b1426", lineHeight:1.4, fontWeight:500 }}>{n.text}</p>
                      </div>
                      <p style={{ fontSize:11, color:"#8fa3bf", marginTop:3 }}>{n.time}</p>
                    </div>
                  ))}
                  <div style={{ padding:"10px 16px", borderTop:"1px solid #e4e9f2", textAlign:"center" }}>
                    <Link to="/notifications" style={{ fontSize:12.5, color:"#3d5af1", fontWeight:600, textDecoration:"none" }}>
                      View all →
                    </Link>
                  </div>
                </Dropdown>
              </div>

              {/* ── User pill — shows real username + initials from localStorage ── */}
              <div className="sf-desktop-only">
                <Dropdown trigger={
                  <div className="sf-userpill">
                    {/* Initials derived from the stored username */}
                    <div className="sf-avatar">{initials}</div>
                    <span className="sf-uname">{username}</span>
                    <ChevronDown size={13} style={{ color:"rgba(255,255,255,.4)", marginLeft:2 }} />
                  </div>
                }>
                  <div className="dd-menu-hd">
                    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                      <div className="sf-avatar" style={{ width:36, height:36, fontSize:13 }}>{initials}</div>
                      <div>
                        <div style={{ fontSize:14, fontWeight:700, color:"#0b1426" }}>{username}</div>
                        <div style={{ fontSize:12, color:"#8fa3bf" }}>Student Account</div>
                      </div>
                    </div>
                  </div>
                  <Link to="/profile"   className="dd-menu-item"><User size={15} />My Profile</Link>
                  <Link to="/chat"      className="dd-menu-item"><MessageCircle size={15} />AI Chat</Link>
                  <Link to="/settings"  className="dd-menu-item"><Settings size={15} />Settings</Link>
                  <Link to="/bookmarks" className="dd-menu-item"><Bookmark size={15} />Saved Scholarships</Link>
                  <div className="dd-sep" />
                  <div className="dd-menu-item danger" onClick={handleLogout}><LogOut size={15} />Log Out</div>
                </Dropdown>
              </div>

              <button className="sf-icon-btn sf-mobile-btn" onClick={() => setMobileOpen(true)} style={{ border:"none" }}>
                <Menu size={18} />
              </button>
            </div>
          </div>
        </header>

        <MobileMenu
          isOpen={mobileOpen}
          onClose={() => setMobileOpen(false)}
          navLinks={navLinks}
          username={username}
          onLogout={handleLogout}
        />

        {/* ── Page outlet ─────────────────────────────────────────────────── */}
        <motion.main className="sf-main"
          initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }}
          exit={{ opacity:0 }} transition={{ duration:.25 }} key={location.pathname}>
          <div className="sf-page-container">
            <Outlet />
          </div>
        </motion.main>

        {/* ── Footer ──────────────────────────────────────────────────────── */}
        <footer className="sf-footer">
          <div className="sf-footer-body">
            <div className="sf-footer-grid">
              <div className="sf-footer-brand-col">
                <Link to="/dashboard" className="sf-logo" style={{ marginBottom:14, display:"inline-flex" }}>
                  <div className="sf-logo-mark" style={{ width:30, height:30 }}><GraduationCap size={15} /></div>
                  <span className="sf-logo-name" style={{ fontSize:15 }}>Scholar<em>Find</em></span>
                </Link>
                <p className="sf-footer-desc">
                  AI-powered scholarship discovery for students worldwide. We match your academic
                  profile with thousands of funding opportunities every day.
                </p>
                <div style={{ display:"flex", gap:24, marginBottom:20, flexWrap:"wrap" }}>
                  {[["12k+","Scholarships"],["180+","Countries"],["$2.4B","Funding"]].map(([n,l]) => (
                    <div key={l}>
                      <span className="sf-footer-stat-num">{n}</span>
                      <span className="sf-footer-stat-lbl">{l}</span>
                    </div>
                  ))}
                </div>
                <div style={{ display:"flex", gap:8 }}>
                  {[Twitter,Linkedin,Github,Mail].map((Icon,i) => (
                    <a key={i} href="#" className="sf-social-btn"><Icon size={14} /></a>
                  ))}
                </div>
              </div>

              {Object.entries(footerCols).map(([title, links]) => (
                <div key={title}>
                  <div className="sf-footer-col-title">{title}</div>
                  {links.map(l => (
                    <Link key={l.label} to={l.to} className="sf-footer-lnk">{l.label}</Link>
                  ))}
                </div>
              ))}
            </div>

            {/* Bottom */}
            <div style={{ display:"flex", alignItems:"flex-end", justifyContent:"space-between", gap:32, flexWrap:"wrap", paddingTop:28 }}>
              <div style={{ minWidth:0 }}>
                <div style={{ fontSize:13, fontWeight:700, color:"rgba(255,255,255,.5)", marginBottom:8 }}>
                  Get weekly scholarship alerts
                </div>
                <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                  <input
                    className="sf-newsletter-input"
                    type="email"
                    placeholder="your@email.com"
                    value={newsletter}
                    onChange={e => setNewsletter(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleSubscribe()}
                  />
                  <button
                    className="sf-newsletter-btn"
                    onClick={handleSubscribe}
                    disabled={subLoading}>
                    {subLoading ? "..." : "Subscribe"}
                  </button>
                </div>
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:8, alignItems:"flex-end" }}>
                <span style={{ fontSize:12.5, color:"rgba(255,255,255,.28)" }}>© 2026 ScholarFind. All rights reserved.</span>
                <div style={{ display:"flex", gap:18, flexWrap:"wrap" }}>
                  {["Privacy","Terms","Cookies"].map(t => (
                    <a key={t} href={`/${t.toLowerCase()}`}
                      style={{ fontSize:12.5, color:"rgba(255,255,255,.3)", textDecoration:"none" }}
                      onMouseEnter={e => e.target.style.color = "rgba(255,255,255,.65)"}
                      onMouseLeave={e => e.target.style.color = "rgba(255,255,255,.3)"}>
                      {t}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}