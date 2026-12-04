import { useState } from "react";
import { useResumeBuilder } from "../context/ResumeBuilderContext.jsx";
import { buildEmailDraft, gmailLink, mailtoLink } from "../utils/emailDraft.js";

const field = {
  width: "100%", padding: "8px 10px", borderRadius: 8, fontSize: 12, fontFamily: "inherit",
  background: "var(--bg-card2)", border: "1px solid var(--border)", color: "var(--t1)"
};
const action = {
  padding: "7px 12px", borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: "pointer", textDecoration: "none",
  background: "var(--bg-card2)", border: "1px solid var(--border)", color: "var(--t2)"
};
const primary = { ...action, background: "#2563eb", borderColor: "#2563eb", color: "#fff" };

/* An editable application email to the address written in the job post. The user sends it. */
export default function EmailApply({ job, onClose }) {
  const { resumeData } = useResumeBuilder();
  const { email, freeEmail } = job.contact;
  const [draft, setDraft] = useState(() => buildEmailDraft(job, resumeData?.header));
  const [copied, setCopied] = useState("");
  const change = (key) => (event) => setDraft((prev) => ({ ...prev, [key]: event.target.value }));

  async function copy() {
    try {
      await navigator.clipboard.writeText(`To: ${email}\nSubject: ${draft.subject}\n\n${draft.body}`);
      setCopied("Copied.");
    } catch {
      setCopied("Could not copy. Select the text and copy it yourself.");
    }
  }

  return (
    <div style={{ flexBasis: "100%", display: "grid", gap: 8, padding: 12, borderRadius: 10, background: "var(--bg-card)", border: "1px solid var(--border)" }}>
      <div style={{ fontSize: 12, color: "var(--t2)", overflowWrap: "anywhere" }}>
        To <strong style={{ color: "var(--t1)" }}>{email}</strong> (written in this job post)
      </div>
      {freeEmail ? (
        <div style={{ fontSize: 11, color: "#d97706" }}>This is a free email address, not a company one. Check that the employer is real before you send your resume.</div>
      ) : null}
      <input aria-label="Email subject" style={field} value={draft.subject} onChange={change("subject")} />
      <textarea aria-label="Email message" style={{ ...field, resize: "vertical" }} rows={9} value={draft.body} onChange={change("body")} />
      <div style={{ fontSize: 11, color: "var(--t3)" }}>Attach your resume PDF before sending. It is not attached automatically.</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
        <a style={primary} href={gmailLink(email, draft)} target="_blank" rel="noreferrer">Open in Gmail</a>
        <a style={action} href={mailtoLink(email, draft)}>Open in email app</a>
        <button type="button" style={action} onClick={copy}>Copy</button>
        <button type="button" style={action} onClick={onClose}>Close</button>
        {copied ? <span role="status" style={{ fontSize: 11, color: "var(--t3)" }}>{copied}</span> : null}
      </div>
    </div>
  );
}
