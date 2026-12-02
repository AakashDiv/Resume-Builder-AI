import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { deleteApplication, editApplication } from "../services/applicationsApi.js";
import { downloadCoverLetterPdf } from "../utils/coverLetterPdf.js";

const button = "rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800";

/* Notes, the documents that were used, and removal for one tracked application. */
export default function ApplicationDetails({ item, onChanged }) {
  const navigate = useNavigate();
  const [notes, setNotes] = useState(item.notes || "");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");

  async function run(action, done) {
    setBusy(true);
    setMessage("");
    try {
      await action();
      setMessage(done);
      await onChanged();
    } catch (error) {
      setMessage(error?.response?.data?.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-800 lg:grid-cols-2">
      <div>
        <label className="block text-xs font-bold">
          Notes
          <textarea rows={4} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Interview date, contact person, follow-up..." className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" />
        </label>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" className={button} disabled={busy} onClick={() => run(() => editApplication(item.id, { notes }), "Notes saved.")}>Save notes</button>
          <button
            type="button"
            className={button}
            onClick={() => navigate("/app/apply", { state: { jobId: item.job?.id, coverLetter: item.coverLetter, job: { title: item.job?.title || "", company: item.job?.company || "", location: item.job?.location || "", url: item.job?.applyUrl || "", description: item.job?.description || "" } } })}
          >
            Review and apply
          </button>
          <button type="button" className={`${button} !text-red-600`} disabled={busy} onClick={() => (confirming ? run(() => deleteApplication(item.id), "Removed.") : setConfirming(true))}>
            {confirming ? "Click again to remove" : "Remove"}
          </button>
          {message ? <span className="text-xs text-slate-600 dark:text-slate-300">{message}</span> : null}
        </div>
      </div>
      <div className="text-xs">
        <p className="font-bold">Resume used: <span className="font-normal">{item.resumeTitle || (item.resumeVersion ? "Saved text" : "Not recorded")}</span></p>
        {item.resumeVersion ? (
          <details className="mt-2">
            <summary className="cursor-pointer font-bold">View resume text</summary>
            <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap font-sans">{item.resumeVersion}</pre>
          </details>
        ) : null}
        {item.coverLetter ? (
          <details className="mt-2">
            <summary className="cursor-pointer font-bold">View cover letter</summary>
            <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap font-sans">{item.coverLetter}</pre>
            <button type="button" className={`${button} mt-2`} onClick={() => downloadCoverLetterPdf(item.coverLetter, { company: item.job?.company })}>Download letter PDF</button>
          </details>
        ) : null}
      </div>
    </div>
  );
}
