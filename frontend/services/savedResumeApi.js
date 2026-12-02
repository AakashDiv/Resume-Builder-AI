import api from "./apiClient.js";
import { resumeToText } from "../utils/resumeText.js";

const CURRENT_KEY = "resume_builder_resume_id";

/* Which saved resume the builder draft belongs to ("" = not saved to the account yet). */
export function getCurrentResumeId() {
  return localStorage.getItem(CURRENT_KEY) || "";
}

export function setCurrentResumeId(id) {
  if (id) localStorage.setItem(CURRENT_KEY, id);
  else localStorage.removeItem(CURRENT_KEY);
}

export async function listSavedResumes() {
  const { data } = await api.get("/resumes");
  return data.items || [];
}

export async function fetchSavedResume(id) {
  const { data } = await api.get(`/resumes/${id}`);
  return data.item;
}

export async function renameSavedResume(id, title) {
  const { data } = await api.put(`/resumes/${id}`, { title });
  return data.item;
}

export async function makePrimaryResume(id) {
  const { data } = await api.post(`/resumes/${id}/primary`);
  return data.item;
}

export async function removeSavedResume(id) {
  await api.delete(`/resumes/${id}`);
  if (getCurrentResumeId() === id) setCurrentResumeId("");
}

function defaultTitle(data) {
  return [data?.header?.fullName, data?.header?.headline].map((v) => String(v || "").trim()).filter(Boolean).join(" - ").slice(0, 120) || "Untitled resume";
}

/* Updates the resume being edited, or creates one when there is none (or `asNew`). */
export async function saveCurrentResume({ data, templateId, designSettings }, { asNew = false } = {}) {
  const payload = { data, templateId, designSettings, plainText: resumeToText(data) };
  const id = asNew ? "" : getCurrentResumeId();

  if (id) {
    try {
      const response = await api.put(`/resumes/${id}`, payload);
      return response.data.item;
    } catch (error) {
      // Deleted elsewhere, or the id belongs to another account on this device.
      if (error?.response?.status !== 404) throw error;
    }
  }

  const response = await api.post("/resumes", { ...payload, title: defaultTitle(data) });
  setCurrentResumeId(response.data.item.id);
  return response.data.item;
}

/* A new copy for one job; the resume it came from is left untouched. */
export async function createTailoredResume({ base, data, jobTitle }) {
  const title = [base.title || defaultTitle(base.data), jobTitle ? `for ${jobTitle}` : "(tailored)"].join(" ").slice(0, 120);
  const response = await api.post("/resumes", {
    title,
    data,
    templateId: base.templateId || "",
    designSettings: base.designSettings || {},
    plainText: resumeToText(data)
  });
  return response.data.item;
}

/* The primary saved resume, or the builder draft when nothing is saved. */
export async function fetchDefaultResumeText(draft) {
  const items = await listSavedResumes().catch(() => []);
  const primary = items.find((item) => item.isPrimary);
  if (primary) {
    const item = await fetchSavedResume(primary.id);
    return { text: item.plainText || resumeToText(item.data), source: primary.id };
  }
  const text = draft?.header?.fullName?.trim() ? resumeToText(draft) : "";
  return { text, source: text ? "draft" : "" };
}

const DESIGN_KEY = "resume_builder_pending_design";

/* Carries a resume's design over to the builder when another page opens it. */
export function setPendingDesign(templateId, design) {
  sessionStorage.setItem(DESIGN_KEY, JSON.stringify({ templateId, design: design || {} }));
}

export function readPendingDesign() {
  try {
    return JSON.parse(sessionStorage.getItem(DESIGN_KEY));
  } catch {
    return null;
  }
}

export function clearPendingDesign() {
  sessionStorage.removeItem(DESIGN_KEY);
}
