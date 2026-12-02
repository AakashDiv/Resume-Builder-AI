/* The application being prepared, kept while the user visits tailoring or the builder. */
const KEY = "resume_builder_pending_apply";

export function readPendingApply() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function savePendingApply(value) {
  sessionStorage.setItem(KEY, JSON.stringify(value));
}

export function updatePendingApply(changes) {
  const current = readPendingApply();
  if (current) savePendingApply({ ...current, ...changes });
}

export function clearPendingApply() {
  sessionStorage.removeItem(KEY);
}
