import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { isAuthenticated } from "../services/authStorage.js";
import {
  fetchSavedResume,
  getCurrentResumeId,
  listSavedResumes,
  makePrimaryResume,
  removeSavedResume,
  renameSavedResume,
  setCurrentResumeId
} from "../services/savedResumeApi.js";

const actionClass = "rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50";

export default function SavedResumesModal({ open, onClose, onOpenResume, onSaveAsNew }) {
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [renaming, setRenaming] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState("");
  const loggedIn = isAuthenticated();

  /* Runs an action, then reloads the list so it always mirrors the server. */
  async function run(action) {
    setBusy(true);
    setError("");
    try {
      await action?.();
      setItems(await listSavedResumes());
    } catch (err) {
      setError(err?.response?.data?.message || "Could not reach your saved resumes.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    setRenaming(null);
    setConfirmDelete("");
    if (open && loggedIn) run();
  }, [open, loggedIn]);

  if (!open) return null;

  const openResume = (id) =>
    run(async () => {
      const item = await fetchSavedResume(id);
      onOpenResume(item);
      setCurrentResumeId(item.id);
      onClose();
    });

  return createPortal(
    <div className="builder-modal">
      <div className="builder-modal-panel max-w-2xl" role="dialog" aria-modal="true" aria-label="My resumes">
        <div className="mb-1 flex items-center justify-between gap-3">
          <h3 className="text-xl font-extrabold text-slate-900">My Resumes</h3>
          <button type="button" onClick={onClose} className={actionClass} aria-label="Close">X</button>
        </div>
        <p className="mb-4 text-sm text-slate-500">
          The primary resume is filled in automatically for ATS score, tailoring and cover letters, and is used for job matching.
        </p>

        {!loggedIn ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600">
            <Link to="/login" className="font-bold text-blue-600">Log in</Link> to save resumes to your account.
          </p>
        ) : null}
        {error ? <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
        {loggedIn && !items.length && !busy && !error ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600">
            Nothing saved yet. Use “Save Resume” to keep the one you are editing.
          </p>
        ) : null}

        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              {renaming?.id === item.id ? (
                <form
                  className="flex gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    run(async () => {
                      await renameSavedResume(item.id, renaming.title);
                      setRenaming(null);
                    });
                  }}
                >
                  <input
                    autoFocus
                    value={renaming.title}
                    maxLength={120}
                    onChange={(event) => setRenaming({ id: item.id, title: event.target.value })}
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                  />
                  <button type="submit" className={actionClass} disabled={busy}>Save name</button>
                </form>
              ) : (
                <p className="text-sm font-bold text-slate-900">
                  {item.title}
                  {item.isPrimary ? <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-[11px] text-blue-700">Primary</span> : null}
                  {getCurrentResumeId() === item.id ? <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] text-emerald-700">Editing</span> : null}
                </p>
              )}
              <p className="mt-1 text-xs text-slate-500">Updated {new Date(item.updatedAt).toLocaleString()}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className={actionClass} disabled={busy} onClick={() => openResume(item.id)}>Open</button>
                <button type="button" className={actionClass} disabled={busy} onClick={() => setRenaming({ id: item.id, title: item.title })}>Rename</button>
                {!item.isPrimary ? (
                  <button type="button" className={actionClass} disabled={busy} onClick={() => run(() => makePrimaryResume(item.id))}>Make primary</button>
                ) : null}
                <button
                  type="button"
                  className={`${actionClass} !text-red-600`}
                  disabled={busy}
                  onClick={() => (confirmDelete === item.id ? run(() => removeSavedResume(item.id)) : setConfirmDelete(item.id))}
                >
                  {confirmDelete === item.id ? "Click again to delete" : "Delete"}
                </button>
              </div>
            </li>
          ))}
        </ul>

        <div className="builder-modal-footer">
          <button type="button" onClick={onClose} className="text-sm font-bold text-blue-600">Close</button>
          {loggedIn ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => run(onSaveAsNew)}
              className="rounded-full bg-blue-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              Save current as new
            </button>
          ) : null}
        </div>
      </div>
    </div>,
    document.body
  );
}
