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
