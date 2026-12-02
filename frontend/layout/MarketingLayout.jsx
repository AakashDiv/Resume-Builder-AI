import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { isAuthenticated } from "../services/authStorage.js";
import { DEFAULT_HOMEPAGE_TEMPLATE, HOMEPAGE_TEMPLATES } from "../data/homepageTemplates.js";
import "./MarketingLayout.css";

const navItems = [
  { label: "Features",  to: "/features" },
  { label: "Templates", to: "/templates" },
  { label: "Blog",      to: "/blog" },
  { label: "Pricing",   to: "/pricing" },
];

const footerColumns = [
  { title: "Product", links: [["Resume Builder", "/builder"], ["Templates", "/templates"], ["ATS Score", "/app/ats-score"], ["Job Search", "/app/job-search"]] },
  { title: "Pro Features", links: [["AI Improve", "/app/improve-resume"], ["Tailor Resume", "/app/tailor-resume"], ["Cover Letter", "/app/cover-letter"], ["Application Tracker", "/app/applications"]] },
  { title: "Company", links: [["Blog", "/blog"], ["Pricing", "/pricing"], ["Privacy Policy", "/privacy-policy"], ["Terms", "/terms"], ["Contact", "/contact"]] }
];

export default function MarketingLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const authed   = isAuthenticated();
  const [darkMode, setDarkMode] = useState(() => {
    const stored = localStorage.getItem("resume_builder_theme");
    return stored ? stored === "dark" : false;
  });
  const selectedHomepage = searchParams.get("homepage") || localStorage.getItem("selected_homepage_template") || DEFAULT_HOMEPAGE_TEMPLATE;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    document.documentElement.classList.toggle("theme-dark", darkMode);
    document.documentElement.classList.toggle("theme-light", !darkMode);
    localStorage.setItem("resume_builder_theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => { setMenuOpen(false); }, [location.pathname, location.search]);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => event.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const homepageSelect = (
    <select
      value={selectedHomepage}
      onChange={handleHomepageChange}
      aria-label="Select homepage template"
      title="Select homepage template"
      className={`site-select${location.pathname === "/" ? " is-home" : ""}`}
    >
      {HOMEPAGE_TEMPLATES.map((template) => (
        <option key={template.id} value={template.id}>{template.label}</option>
      ))}
    </select>
  );

  const authButtons = authed ? (
    <button type="button" onClick={() => navigate("/app/dashboard")} className="btn-primary site-btn">Dashboard →</button>
  ) : (
    <>
      <button type="button" onClick={() => navigate("/login")} className="btn-outline site-btn site-login">Log In</button>
      <button type="button" onClick={() => navigate("/signup")} className="btn-cta site-btn site-signup">Get Started Free</button>
    </>
  );

  function handleHomepageChange(event) {
    const nextTemplate = event.target.value;
    localStorage.setItem("selected_homepage_template", nextTemplate);
    navigate(`/?homepage=${nextTemplate}`);
  }

  return (
    <div className={`site-shell ${darkMode ? "theme-dark" : "theme-light"}`} style={{ background: "var(--bg)", color: "var(--t1)", minHeight: "100vh" }}>

      {/* ── Navbar ── */}
      <header className="site-header">
        <div className="site-nav">
          <Link to="/" className="site-logo">
            <span className="site-logo-mark">N</span>
            <span className="site-logo-name">NightHire<em>.</em>ai</span>
          </Link>

          <nav className="site-links" aria-label="Main">
            {homepageSelect}
            {navItems.map((item) => (
              <NavLink key={item.label} to={item.to} className={({ isActive }) => (isActive ? "is-active" : "")}>{item.label}</NavLink>
            ))}
          </nav>

          <div className="site-actions">
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className="theme-toggle-btn"
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              title={darkMode ? "Light mode" : "Dark mode"}
            >
              {darkMode ? "Light" : "Dark"}
            </button>
            <div className="site-auth">{authButtons}</div>
            <button
              type="button"
              className={`site-burger${menuOpen ? " is-open" : ""}`}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span /><span /><span />
            </button>
          </div>
        </div>

        {menuOpen ? (
          <>
            <div className="site-menu-backdrop" onClick={() => setMenuOpen(false)} aria-hidden="true" />
            <div id="site-menu" className="site-menu">
              <nav aria-label="Mobile">
                {navItems.map((item) => (
                  <NavLink key={item.label} to={item.to} className={({ isActive }) => (isActive ? "is-active" : "")}>{item.label}<span aria-hidden="true">→</span></NavLink>
                ))}
              </nav>
              <label className="site-menu-field">Homepage style{homepageSelect}</label>
              <div className="site-menu-auth">{authButtons}</div>
            </div>
          </>
        ) : null}
      </header>

      <main><Outlet /></main>

      {/* ── Footer ── */}
      <footer className="site-footer">
        <div className="site-footer-inner">
          <div className="site-footer-grid">
            <div className="site-footer-brand">
              <Link to="/" className="site-logo">
                <span className="site-logo-mark">N</span>
                <span className="site-logo-name">NightHire<em>.</em>ai</span>
              </Link>
              <p>AI-powered job search platform for Indian job seekers. Build, optimize, and apply smarter.</p>
              <span className="site-footer-tag">Made in India</span>
            </div>
            {footerColumns.map((column) => (
              <nav key={column.title} aria-label={column.title}>
                <h2>{column.title}</h2>
                {column.links.map(([label, to]) => <Link key={label} to={to}>{label}</Link>)}
              </nav>
            ))}
          </div>
          <div className="site-footer-bottom">
            <p>© {new Date().getFullYear()} NightHire.ai — All rights reserved</p>
            <p>Build · Score · Apply · Track</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
