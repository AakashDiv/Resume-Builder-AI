import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import ResumeDocument from "../components/ResumeDocument.jsx";
import { trackApplication } from "../services/applicationsApi.js";
import { clearPendingApply, readPendingApply, savePendingApply } from "../services/pendingApply.js";
import { generateCoverLetter } from "../services/resumeApi.js";
import { fetchSavedResume, listSavedResumes } from "../services/savedResumeApi.js";
import { downloadCoverLetterPdf, hasUnsupportedCharacters } from "../utils/coverLetterPdf.js";
import { resumeToText } from "../utils/resumeText.js";
import { exportResumePdf } from "../utils/resumeExport.js";
import { splitByCommaOrLine } from "../components/ResumePdf/common/previewUtils.js";

const card = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const field = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100";
const secondary = "rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800";
const primary = "rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50";
const emptyJob = { title: "", company: "", location: "", platform: "", url: "", description: "" };

const isWebLink = (value) => /^https?:\/\/\S+$/i.test(String(value || "").trim());

function errorMessage(error, fallback) {
  if (error?.response?.status === 403) return "This needs the Pro plan. You can still download your resume and cover letter.";
  return error?.response?.data?.message || fallback;
}

export default function ApplyReviewPage() {
  const navigate = useNavigate();
  const handedOver = useLocation().state;
  const [draft, setDraft] = useState(() => {
    const stored = readPendingApply();
    if (!handedOver?.job) return stored || { job: emptyJob, jobId: "", resumeId: "", coverLetter: "" };
    const sameJob = stored && stored.job.title === handedOver.job.title && stored.job.company === handedOver.job.company;
    return {
      job: { ...emptyJob, ...handedOver.job },
      jobId: handedOver.jobId || "",
      resumeId: sameJob ? stored.resumeId : "",
      coverLetter: handedOver.coverLetter || (sameJob ? stored.coverLetter : "")
    };
  });
  const [resumes, setResumes] = useState([]);
  const [resume, setResume] = useState(null);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState(null);
  const [tracked, setTracked] = useState("");
  const exportRef = useRef(null);
  const { job, jobId, resumeId, coverLetter } = draft;

  const patch = (changes) => setDraft((prev) => ({ ...prev, ...changes }));
  const setJob = (key, value) => setDraft((prev) => ({ ...prev, jobId: "", job: { ...prev.job, [key]: value } }));
  const fail = (text) => setMessage({ type: "error", text });

  useEffect(() => {
    if (!tracked) savePendingApply(draft);
  }, [draft, tracked]);

  useEffect(() => {
    let active = true;
    listSavedResumes()
      .then((items) => {
        if (!active) return;
        setResumes(items);
        setDraft((prev) => {
          if (items.some((item) => item.id === prev.resumeId)) return prev;
          return { ...prev, resumeId: items.find((item) => item.isPrimary)?.id || items[0]?.id || "" };
        });
      })
      .catch((error) => active && fail(errorMessage(error, "Could not load your saved resumes.")));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setResume(null);
    if (resumeId) {
      fetchSavedResume(resumeId)
        .then((item) => active && setResume(item))
        .catch(() => {});
    }
    return () => { active = false; };
  }, [resumeId]);

  async function work(name, action, fallback) {
    setBusy(name);
    setMessage(null);
    try {
      await action();
    } catch (error) {
      fail(errorMessage(error, fallback));
    } finally {
      setBusy("");
    }
  }

  const writeLetter = () =>
    work("letter", async () => {
      const result = await generateCoverLetter({
        role: job.title,
        company: job.company,
        jobDescriptionText: job.description,
        resumeText: resume ? resume.plainText || resumeToText(resume.data) : "",
        resumeName: resume?.data?.header?.fullName || "",
        resumeSkills: splitByCommaOrLine(resume?.data?.skills?.primarySkills || "").slice(0, 30)
      });
      patch({ coverLetter: result.coverLetter || "" });
    }, "Could not write the cover letter.");

  const downloadResume = () =>
    work("pdf", () => {
      const name = (resume.data?.header?.fullName || "resume").trim().replace(/\s+/g, "_");
      return exportResumePdf(exportRef.current, `${name}.pdf`);
    }, "Could not create the resume PDF.");

  const record = (status) =>
    work(status, async () => {
      await trackApplication({
        status,
        jobId: jobId || undefined,
        job: jobId ? undefined : job,
        resumeId: resumeId || undefined,
        coverLetter
      });
      setTracked(status);
      clearPendingApply();
    }, "Could not save this application.");

  if (tracked) {
    return (
      <section className={`${card} text-center`}>
        <h3 className="text-2xl font-bold">{tracked === "applied" ? "Marked as applied" : "Saved for later"}</h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{job.title}{job.company ? ` at ${job.company}` : ""} is now in your tracker.</p>
        <div className="mt-5 flex justify-center gap-3">
          <Link to="/app/applications" className={primary}>Open Applications</Link>
          <Link to="/app/job-search" className={secondary}>Back to Job Search</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <div className={card}>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-600">Application review</p>
        <h3 className="mt-2 text-2xl font-bold">Check everything, then apply</h3>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Nothing is sent from here. You submit the application on the job site yourself, then mark it as applied.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <label className="text-sm font-semibold">Job title *<input className={field} value={job.title} onChange={(e) => setJob("title", e.target.value)} /></label>
          <label className="text-sm font-semibold">Company<input className={field} value={job.company} onChange={(e) => setJob("company", e.target.value)} /></label>
          <label className="text-sm font-semibold">Job link<input className={field} value={job.url} placeholder="https://..." onChange={(e) => setJob("url", e.target.value)} /></label>
        </div>
        <label className="mt-3 block text-sm font-semibold">
          Job description
          <textarea rows={4} className={field} value={job.description} onChange={(e) => patch({ job: { ...job, description: e.target.value } })} />
        </label>
      </div>

      {message ? <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{message.text}</p> : null}

      <div className="grid gap-5 xl:grid-cols-2">
        <article className={card}>
          <h4 className="text-lg font-bold">1. Resume</h4>
          {resumes.length ? (
            <select aria-label="Resume to send" className={`${field} mt-3`} value={resumeId} onChange={(e) => patch({ resumeId: e.target.value })}>
              {resumes.map((item) => <option key={item.id} value={item.id}>{item.title}{item.isPrimary ? " (primary)" : ""}</option>)}
            </select>
          ) : (
            <p className="mt-3 text-sm text-slate-600">No saved resume yet. <Link to="/app/resume-builder" className="font-bold text-blue-600">Build and save one</Link>.</p>
          )}
          <div className="my-3 flex flex-wrap gap-2">
            <button type="button" className={secondary} disabled={!resume || Boolean(busy)} onClick={downloadResume}>{busy === "pdf" ? "Preparing..." : "Download resume PDF"}</button>
            <button
              type="button"
              className={secondary}
              disabled={!job.title}
              onClick={() => navigate("/app/tailor-resume", { state: { jobDescriptionText: job.description, role: job.title, company: job.company, source: resumeId, resumeText: resume?.plainText || "" } })}
            >
              Tailor for this job
            </button>
          </div>
          {resume ? <ResumeDocument key={resume.id} ref={exportRef} resume={resume} /> : null}
        </article>

        <article className={card}>
          <h4 className="text-lg font-bold">2. Cover letter</h4>
          <div className="my-3 flex flex-wrap gap-2">
            <button type="button" className={secondary} disabled={!job.title || Boolean(busy)} onClick={writeLetter}>
              {busy === "letter" ? "Writing..." : coverLetter ? "Write again" : "Write cover letter"}
            </button>
            <button type="button" className={secondary} disabled={!coverLetter.trim()} onClick={() => downloadCoverLetterPdf(coverLetter, { company: job.company })}>Download letter PDF</button>
          </div>
          <textarea aria-label="Cover letter" rows={22} className={field} value={coverLetter} onChange={(e) => patch({ coverLetter: e.target.value })} placeholder="Optional. Write your own or generate a draft, then edit it." />
          {hasUnsupportedCharacters(coverLetter) ? <p className="mt-1 text-xs text-amber-700">Some characters (for example Hindi text or emoji) will not print correctly in the PDF.</p> : null}
        </article>
      </div>

      <div className={card}>
        <h4 className="text-lg font-bold">3. Apply</h4>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {isWebLink(job.url) ? (
            <a href={job.url} target="_blank" rel="noreferrer" className={secondary}>Open job page ↗</a>
          ) : (
            <span className="text-sm text-slate-500">Add the job link above to open it from here.</span>
          )}
          <button type="button" className={primary} disabled={!job.title.trim() || Boolean(busy)} onClick={() => record("applied")}>
            {busy === "applied" ? "Saving..." : "I have applied"}
          </button>
          <button type="button" className={secondary} disabled={!job.title.trim() || Boolean(busy)} onClick={() => record("saved")}>Save for later</button>
        </div>
        <p className="mt-2 text-xs text-slate-500">The tracker keeps the resume text and cover letter you chose here.</p>
      </div>
    </section>
  );
}
