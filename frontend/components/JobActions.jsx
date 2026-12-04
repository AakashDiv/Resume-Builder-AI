import { useState } from "react";
import { useNavigate } from "react-router-dom";
import EmailApply from "./EmailApply.jsx";
import { useResumeBuilder } from "../context/ResumeBuilderContext.jsx";
import { scoreResume } from "../services/resumeApi.js";
import { fetchDefaultResumeText } from "../services/savedResumeApi.js";

const MIN_DESCRIPTION = 30;

const style = {
  padding: "6px 11px", borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: "pointer",
  background: "var(--bg-card)", border: "1px solid var(--border)", color: "var(--t2)", whiteSpace: "nowrap"
};

/* Next steps for one search result: match score, tailoring and cover letter. */
export default function JobActions({ job }) {
  const navigate = useNavigate();
  const { resumeData } = useResumeBuilder();
  const [match, setMatch] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [emailOpen, setEmailOpen] = useState(false);
  const description = String(job.description || "").trim();
  const hasDescription = description.length >= MIN_DESCRIPTION;

  const state = { jobDescriptionText: description, role: job.title, company: job.company };

  async function checkMatch() {
    setBusy(true);
    setMessage("");
    try {
      const resume = await fetchDefaultResumeText(resumeData);
      if (!resume.text) {
        setMessage("Save a resume first to see your match.");
        return;
      }
      const result = await scoreResume({
        resumeText: resume.text,
        jobDescriptionText: `${job.title}\n${description}`
      });
      setMatch(result);
    } catch (error) {
      setMessage(error?.response?.data?.message || "Could not calculate the match.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 8 }}>
      {hasDescription ? (
        <button type="button" style={style} onClick={checkMatch} disabled={busy}>
          {busy ? "Checking..." : match ? `Match ${Math.round(match.total_score)}/100` : "Check match"}
        </button>
      ) : (
        <span style={{ fontSize: 11, color: "var(--t3)" }}>No description in this result</span>
      )}
      <button type="button" style={style} onClick={() => navigate("/app/tailor-resume", { state })}>Tailor resume</button>
      <button type="button" style={style} onClick={() => navigate("/app/cover-letter", { state })}>Cover letter</button>
      <button
        type="button"
        style={{ ...style, background: "#2563eb", borderColor: "#2563eb", color: "#fff" }}
        onClick={() => navigate("/app/apply", { state: { job: { title: job.title, company: job.company, location: job.location, platform: job.platform, url: job.url, description } } })}
      >
        Prepare to apply
      </button>
      {job.contact?.email ? (
        <button type="button" style={style} onClick={() => setEmailOpen((open) => !open)} aria-expanded={emailOpen}>
          ✉ Email to apply
        </button>
      ) : null}
      {job.contact?.asksPayment ? (
        <span style={{ fontSize: 11, color: "#d97706", flexBasis: "100%" }}>
          ⚠ This post mentions a fee or deposit. Genuine employers do not ask candidates to pay.
        </span>
      ) : null}
      {emailOpen && job.contact?.email ? <EmailApply job={job} onClose={() => setEmailOpen(false)} /> : null}
      {match?.missing_keywords?.length ? (
        <span style={{ fontSize: 11, color: "var(--t3)", flexBasis: "100%" }}>
          Missing: {match.missing_keywords.slice(0, 6).join(", ")}
        </span>
      ) : null}
      {message ? <span style={{ fontSize: 11, color: "#f59e0b", flexBasis: "100%" }}>{message}</span> : null}
    </div>
  );
}
