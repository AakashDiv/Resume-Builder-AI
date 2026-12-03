import { Link } from "react-router-dom";
import { BrandName, LogoMark } from "./Brand.jsx";

export default function AuthCard({ title, subtitle, children }) {
  return (
    <div style={{
      width: "100%", maxWidth: 420,
      background: "var(--bg-card)", border: "1px solid var(--border)",
      borderRadius: 20, padding: 36,
      boxShadow: "0 24px 64px rgba(0,0,0,0.5)"
    }}>
      <Link to="/" aria-label="ShortlistSetu home" style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 28, textDecoration: "none" }}>
        <LogoMark size={36} />
        <span style={{ fontSize: 16, fontWeight: 700, fontFamily: "Inter, Manrope, sans-serif", color: "var(--t1)" }}>
          <BrandName />
        </span>
      </Link>

      <h1 style={{ fontSize: 22, fontWeight: 800, fontFamily: "Inter, Manrope, sans-serif", marginBottom: 6, color: "var(--t1)" }}>{title}</h1>
      <p style={{ fontSize: 13, color: "var(--t2)", marginBottom: 28 }}>{subtitle}</p>
      {children}
    </div>
  );
}
