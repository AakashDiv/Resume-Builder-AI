import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useResumeBuilder } from "../context/ResumeBuilderContext.jsx";
import { fetchSavedResume, listSavedResumes } from "../services/savedResumeApi.js";
import { resumeToText } from "../utils/resumeText.js";

const DRAFT = "draft";

/*
 * "Which resume?" selector. On first load it fills in the primary saved resume
 * (or the builder draft) without ever overwriting text the user already typed.
 */
export default function ResumeSourcePicker({ value, onPick, onSource, initialSource = "", showPreview = false }) {
  const { resumeData } = useResumeBuilder();
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(initialSource);
  useEffect(() => { onSource?.(selected); }, [selected]);
  const [error, setError] = useState("");
  const valueRef = useRef(value);
  valueRef.current = value;
  const hasDraft = Boolean(resumeData?.header?.fullName?.trim());

  async function readText(source) {
    if (source === DRAFT) return resumeToText(resumeData);
    const item = await fetchSavedResume(source);
    return item.plainText || resumeToText(item.data);
  }

  async function choose(source, { onlyIfEmpty = false } = {}) {
    setSelected(source);
    setError("");
    if (!source) return;
    try {
      const text = await readText(source);
      if (onlyIfEmpty && valueRef.current.trim()) setSelected("");
      else onPick(text);
    } catch {
      setSelected("");
      setError("Could not load that resume.");
    }
  }

  useEffect(() => {
    let active = true;
    listSavedResumes()
      .catch(() => {
        if (active) setError("Saved resumes are unavailable right now.");
        return [];
      })
      .then((list) => {
        if (!active) return;
        setItems(list);
        const first = list.find((item) => item.isPrimary)?.id || (hasDraft ? DRAFT : "");
        if (first && !valueRef.current.trim()) choose(first, { onlyIfEmpty: true });
      });
    return () => { active = false; };
  }, []);

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          Use resume
          <select
            value={selected}
            onChange={(event) => choose(event.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="">{items.length || hasDraft ? "Choose a resume…" : "No saved resume yet"}</option>
            {items.map((item) => (
              <option key={item.id} value={item.id}>{item.title}{item.isPrimary ? " (primary)" : ""}</option>
            ))}
            {hasDraft ? <option value={DRAFT}>Current builder draft</option> : null}
          </select>
        </label>
        <Link to="/app/resume-builder" className="text-sm font-bold text-blue-600">Open builder</Link>
      </div>
      {error ? <p className="mt-2 text-xs text-red-600">{error}</p> : null}
      {showPreview && value ? (
        <details className="mt-2 text-xs text-slate-600 dark:text-slate-300">
          <summary className="cursor-pointer font-semibold">View the resume text being used</summary>
          <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap font-sans">{value}</pre>
        </details>
      ) : null}
    </div>
  );
}
