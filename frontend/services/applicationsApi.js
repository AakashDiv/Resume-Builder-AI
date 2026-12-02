import api from "./apiClient.js";

export async function fetchApplications() {
  const { data } = await api.get("/applications");
  return data;
}

export async function updateApplicationStatus(applicationId, payload) {
  const { data } = await api.patch(`/applications/${applicationId}/status`, payload);
  return data;
}

export async function trackApplication(payload) {
  const { data } = await api.post("/applications/track", payload);
  return data;
}

export async function editApplication(applicationId, payload) {
  const { data } = await api.patch(`/applications/${applicationId}`, payload);
  return data;
}

export async function deleteApplication(applicationId) {
  await api.delete(`/applications/${applicationId}`);
}
