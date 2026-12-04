import { useState } from "react";

const SHOWN = 5;
const day = (value) => new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/* The user's saved searches, newest first. Opening one costs no search credit. */
export default function SearchHistory({ searches, openedId, busy, onOpen, onRemove }) {
  const [all, setAll] = useState(false);
  const visible = all ? searches : searches.slice(0, SHOWN);

  return (
    <section aria-label="Job search history" style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "14px 18px" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
        <h4 style={{ fontSize: 14, fontWeight: 800, color: "var(--t1)", margin: 0 }}>Job search history</h4>
        <span style={{ fontSize: 11, color: "var(--t3)" }}>Kept for 30 days</span>
      </div>
      {!searches.length ? <p style={{ fontSize: 12, color: "var(--t3)", margin: 0 }}>No searches yet. Your next search will be saved here.</p> : null}
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6, maxHeight: 280, overflowY: "auto" }}>
        {visible.map((search) => {
          const name = [search.role || "Any role", search.location].filter(Boolean).join(" · ");
          const open = search._id === openedId;
          return (
            <li key={search._id} style={{ display: "flex", alignItems: "center", gap: 6, borderRadius: 10, border: `1px solid ${open ? "#2563eb" : "var(--border)"}`, background: "var(--bg-card2)" }}>
              <button type="button" onClick={() => onOpen(search._id)} disabled={busy} aria-current={open || undefined}
                style={{ flex: 1, minWidth: 0, display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8, padding: "9px 12px", background: "none", border: "none", cursor: "pointer", textAlign: "left" }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: "var(--t1)", overflowWrap: "anywhere" }}>{name}</span>
                <span style={{ fontSize: 11, color: "var(--t3)" }}>
                  {search.jobCount} {search.jobCount === 1 ? "job" : "jobs"} · {search.timeFilter} · {day(search.searchedAt)}
                </span>
              </button>
              <button type="button" onClick={() => onRemove(search._id)} disabled={busy} aria-label={`Remove ${name} from history`}
                style={{ padding: "6px 12px", background: "none", border: "none", cursor: "pointer", color: "var(--t3)", fontSize: 16 }}>×</button>
            </li>
          );
        })}
      </ul>
      {searches.length > SHOWN ? (
        <button type="button" onClick={() => setAll((value) => !value)} style={{ marginTop: 8, background: "none", border: "none", padding: 0, cursor: "pointer", color: "#2563eb", fontSize: 12, fontWeight: 700 }}>
          {all ? "Show fewer" : `Show all ${searches.length}`}
        </button>
      ) : null}
    </section>
  );
}
