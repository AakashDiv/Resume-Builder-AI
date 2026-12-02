/* Tracking for applications the user submits themselves. */
import { createHash } from "crypto";
import mongoose from "mongoose";
import Application from "../models/Application.js";
import Job from "../models/Job.js";
import Resume from "../models/Resume.js";
import ApiError from "../utils/ApiError.js";
import { buildApplicationItem } from "./application.service.js";

export const TRACK_STATUSES = ["saved", "applied"];

const text = (value, max) => String(value ?? "").trim().slice(0, max);

/* Links are rendered as <a href>, so only web addresses are accepted. */
function webUrl(value) {
  const raw = text(value, 2000);
  if (!raw) return "";
  try {
    const url = new URL(raw);
    if (url.protocol === "http:" || url.protocol === "https:") return url.href;
  } catch {
    // falls through to the error below
  }
  throw new ApiError(400, "Job link must start with http:// or https://");
}

async function resolveJob(userId, { jobId, job }) {
  if (jobId) {
    const found = mongoose.isValidObjectId(jobId) ? await Job.findById(jobId) : null;
    if (!found) throw new ApiError(404, "Job not found");
    return found;
  }

  const title = text(job?.title, 200);
  if (!title) throw new ApiError(400, "Job title is required");
  const company = text(job?.company, 200);
  const location = text(job?.location, 200);
  const applyUrl = webUrl(job?.url);

  if (applyUrl) {
    // Reuse a job a search already stored, without changing it.
    const shared = await Job.findOne({ applyUrl, isActive: true });
    if (shared) return shared;
  }

  // Jobs typed in by a user stay private to them and out of other people's matching.
  const fingerprint = createHash("sha1").update(applyUrl || `${title}|${company}|${location}`.toLowerCase()).digest("hex");
  return Job.findOneAndUpdate(
    { sourceKey: `manual:${userId}:${fingerprint}` },
    {
      $set: { title, company, location, applyUrl, platform: text(job?.platform, 80) || "Manual", source: "manual", isActive: false },
      $setOnInsert: { description: text(job?.description, 20000) }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

async function resumeFields(userId, resumeId) {
  if (!resumeId) return {};
  const resume = mongoose.isValidObjectId(resumeId) ? await Resume.findOne({ _id: resumeId, userId }) : null;
  if (!resume) throw new ApiError(404, "Resume not found");
  return { resumeId: resume._id, resumeTitle: resume.title, resumeVersion: resume.plainText };
}

export async function trackApplication(userId, input = {}) {
  const status = input.status || "applied";
  if (!TRACK_STATUSES.includes(status)) throw new ApiError(400, "Status must be saved or applied");

  const resume = await resumeFields(userId, input.resumeId);
  const job = await resolveJob(userId, input);
  const existing = await Application.findOne({ candidateId: userId, jobId: job._id });
  const application = existing || new Application({ candidateId: userId, jobId: job._id, source: "manual", status });

  application.set(resume);
  if (text(input.coverLetter, 20000)) application.coverLetter = text(input.coverLetter, 20000);
  if (input.notes !== undefined) application.notes = text(input.notes, 2000);
  // "Save for later" never moves an application that is already further along.
  if (status === "applied" && ["saved", "queued", "failed"].includes(application.status)) application.status = "applied";
  if (application.status === "applied" && !application.appliedAt) application.appliedAt = new Date();
  if (application.status !== "failed") application.failReason = "";

  await application.save();
  await application.populate("jobId");
  return { item: buildApplicationItem(application), created: !existing };
}

async function findOwned(userId, applicationId) {
  const application = mongoose.isValidObjectId(applicationId)
    ? await Application.findOne({ _id: applicationId, candidateId: userId })
    : null;
  if (!application) throw new ApiError(404, "Application not found");
  return application;
}

export async function editApplication(userId, applicationId, input = {}) {
  const application = await findOwned(userId, applicationId);
  if (input.notes !== undefined) application.notes = text(input.notes, 2000);
  if (input.coverLetter !== undefined) application.coverLetter = text(input.coverLetter, 20000);
  await application.save();
  await application.populate("jobId");
  return buildApplicationItem(application);
}

export async function deleteApplication(userId, applicationId) {
  const application = await findOwned(userId, applicationId);
  await application.deleteOne();
}
