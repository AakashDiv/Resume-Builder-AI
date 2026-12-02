import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useResumeBuilder } from "../context/ResumeBuilderContext.jsx";
import { updatePendingApply } from "../services/pendingApply.js";
import { createTailoredResume, fetchSavedResume, setCurrentResumeId, setPendingDesign } from "../services/savedResumeApi.js";
import { applyTailoring, hasPlaceholder, toLines } from "../utils/applyTailoring.js";
import { getMeaningfulExperience } from "./ResumePdf/common/previewUtils.js";

const box = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100";

/*
 * Lets the user pick which suggestions are true for them, then creates a new
 * resume with those changes and opens it in the builder. The original is kept.
 */
export default function TailorReview({ result, source, jobTitle }) {
  const navigate = useNavigate();
  const { resumeData, loadDraft } = useResumeBuilder();
  const [base, setBase] = useState(null);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const isAi = result.ai === true;

  const [useSummary, setUseSummary] = useState(isAi);
  const [summary, setSummary] = useState(result.rewritten_summary || "");
  const [useBullets, setUseBullets] = useState(isAi);
  const [bullets, setBullets] = useState((result.rewritten_top_5_bullets || []).join("\n"));
  const [target, setTarget] = useState(0);
  const [mode, setMode] = useState("replace");
  const [skills, setSkills] = useState([]);

  useEffect(() => {
    let active = true;
    setBase(null);
    setError("");
    if (!source) return undefined;
    const load = source === "draft"
      ? Promise.resolve({ data: resumeData, title: "", templateId: "", designSettings: {} })
      : fetchSavedResume(source);
    load.then((item) => active && setBase(item)).catch(() => active && setError("Could not load the resume you picked."));
    return () => { active = false; };
  }, [source]);

  const experience = base?.data?.experience || [];
  const filled = getMeaningfulExperience(experience);
  const blanks = (useSummary && hasPlaceholder(summary)) || (useBullets && hasPlaceholder(bullets));
  const nothing = !(useSummary && summary.trim()) && !(useBullets && filled.length && toLines(bullets).length) && !skills.length;

  async function create() {
    setCreating(true);
    setError("");
    try {
      const data = applyTailoring(base.data, {
        summary: useSummary ? summary : "",
        bullets: useBullets && filled.length ? { index: target, lines: toLines(bullets), mode } : null,
        skills
      });
      const item = await createTailoredResume({ base, data, jobTitle });
      loadDraft(item.data);
      setCurrentResumeId(item.id);
      updatePendingApply({ resumeId: item.id }); // an application in progress picks up the new copy
      setPendingDesign(item.templateId, item.designSettings);
      navigate(item.templateId ? `/app/resume-builder?template=${item.templateId}` : "/app/resume-builder");
    } catch (err) {
      setError(err?.response?.data?.message || "Could not create the tailored resume.");
      setCreating(false);
    }
  }

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <h4 className="text-lg font-bold">Use these changes in your resume</h4>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        Pick only what is true for you and edit the wording. A new copy is created; your original resume stays as it is.
      </p>

      {!isAi ? (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          AI is not configured, so these are basic template suggestions. Rewrite them in your own words before using them.
        </p>
      ) : null}

      {!source ? (
        <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700">
          To open the result in the builder, choose a saved resume or the builder draft under “Use resume” and tailor again.
        </p>
      ) : null}

      {base ? (
        <div className="mt-4 space-y-5">
          <div>
            <label className="mb-1 flex items-center gap-2 text-sm font-bold">
              <input type="checkbox" checked={useSummary} onChange={(e) => setUseSummary(e.target.checked)} />
              Replace summary
            </label>
            <textarea aria-label="New summary" rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} disabled={!useSummary} className={`${box} disabled:opacity-60`} />
          </div>

          {filled.length ? (
            <div>
              <label className="mb-1 flex items-center gap-2 text-sm font-bold">
                <input type="checkbox" checked={useBullets} onChange={(e) => setUseBullets(e.target.checked)} />
                Use rewritten bullets
              </label>
              <div className="mb-2 flex flex-wrap gap-2">
                <select aria-label="Experience to change" value={target} onChange={(e) => setTarget(Number(e.target.value))} disabled={!useBullets} className={`${box} !w-auto min-w-0 flex-1`}>
                  {experience.map((item, index) =>
                    filled.includes(item) ? (
                      <option key={index} value={index}>{[item.jobTitle, item.employer].filter(Boolean).join(" - ") || `Experience ${index + 1}`}</option>
                    ) : null
                  )}
                </select>
                <select aria-label="How to apply bullets" value={mode} onChange={(e) => setMode(e.target.value)} disabled={!useBullets} className={`${box} !w-auto`}>
                  <option value="replace">Replace its bullets</option>
                  <option value="append">Add to its bullets</option>
                </select>
              </div>
              <textarea aria-label="Rewritten bullets" rows={6} value={bullets} onChange={(e) => setBullets(e.target.value)} disabled={!useBullets} className={`${box} disabled:opacity-60`} />
              <p className="mt-1 text-xs text-slate-500">One bullet per line. Remove lines that belong to a different job.</p>
            </div>
          ) : null}

          {(result.injected_keywords || []).length ? (
            <div>
              <p className="mb-1 text-sm font-bold">Add to skills (only the ones you really have)</p>
              <div className="flex flex-wrap gap-2">
                {result.injected_keywords.map((word) => (
                  <label key={word} className="flex cursor-pointer items-center gap-2 rounded-full border border-slate-300 px-3 py-1.5 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={skills.includes(word)}
                      onChange={(e) => setSkills((list) => (e.target.checked ? [...list, word] : list.filter((item) => item !== word)))}
                    />
                    {word}
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          {blanks ? <p className="text-sm font-semibold text-amber-700">Fill in or remove the blanks like {"{X%}"} before continuing.</p> : null}

          <button
            type="button"
            onClick={create}
            disabled={creating || blanks || nothing}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {creating ? "Creating..." : "Create tailored resume and open in builder"}
          </button>
          {nothing ? <span className="ml-3 text-xs text-slate-500">Tick at least one change.</span> : null}
        </div>
      ) : null}
      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
    </article>
  );
}
