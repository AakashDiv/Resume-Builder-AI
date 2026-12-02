import mongoose from "mongoose";
import Application from "../models/Application.js";
import CandidateProfile from "../models/CandidateProfile.js";
import Job from "../models/Job.js";
import JobMatch from "../models/JobMatch.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import { queueTopMatchesForAutoApply } from "./match.service.js";
import { enqueueQueuedApplicationsForUser, getAutoApplyQueueStatus } from "./queueService.js";
import { tailorResumeToJob } from "./resumeTailor.service.js";
import { generateCoverLetterForJob } from "./coverLetter.service.js";

const VALID_STATUSES = ["saved", "queued", "applied", "viewed", "responded", "interview", "offer", "rejected", "failed"];

export function buildApplicationItem(application) {
  const job = application.jobId || {};
  return {
    id: application._id,
    status: application.status,
    source: application.source,
    matchScore: application.matchScore,
    appliedAt: application.appliedAt,
    failReason: application.failReason,
    createdAt: application.createdAt,
    updatedAt: application.updatedAt,
    coverLetter: application.coverLetter,
    resumeVersion: application.resumeVersion,
    resumeTitle: application.resumeTitle,
    notes: application.notes,
    job: {
      id: job._id,
      title: job.title,
      company: job.company,
      platform: job.platform,
      location: job.location,
      applyUrl: job.applyUrl,
      description: job.description
    }
  };
}

export async function setAutoApplyEnabled(userId, enabled) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  user.autoApplyEnabled = Boolean(enabled);
  await user.save();

  const queueResult = user.autoApplyEnabled
    ? await queueTopMatchesForAutoApply(userId)
    : { queuedCount: await Application.countDocuments({ candidateId: userId, status: "queued" }), createdCount: 0 };

  let bullQueuedCount = 0;
  if (user.autoApplyEnabled) {
    try {
      const bullResult = await enqueueQueuedApplicationsForUser(userId);
      bullQueuedCount = bullResult.queuedCount;
    } catch (error) {
      console.warn("[queue] Failed to enqueue existing queued applications:", error.message || error);
    }
  }

  return {
    autoApplyEnabled: user.autoApplyEnabled,
    autoApplyLimit: user.autoApplyLimit,
    queuedCount: queueResult.queuedCount,
    createdCount: queueResult.createdCount,
    bullQueuedCount
  };
}

export async function getQueueStatus(userId) {
  const user = await User.findById(userId).select("_id autoApplyEnabled autoApplyLimit");
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const queuedCount = await Application.countDocuments({ candidateId: userId, status: "queued" });
  const bull = await getAutoApplyQueueStatus().catch((error) => ({
    enabled: false,
    error: error.message || "Unable to read queue status"
  }));

  return {
    autoApplyEnabled: user.autoApplyEnabled,
    autoApplyLimit: user.autoApplyLimit,
    queuedCount,
    bull
  };
}

export async function applyToJobManually(userId, jobId) {
  const [user, job, profile, match] = await Promise.all([
    User.findById(userId).select("_id name email"),
    Job.findById(jobId),
    CandidateProfile.findOne({ userId }),
    JobMatch.findOne({ candidateId: userId, jobId })
  ]);

  if (!user) {
    throw new ApiError(404, "User not found");
  }
  if (!job) {
    throw new ApiError(404, "Job not found");
  }
  if (!profile) {
    throw new ApiError(400, "Create your profile before applying to jobs");
  }

  const existing = await Application.findOne({ candidateId: userId, jobId }).populate("jobId");
  if (existing && existing.status === "applied") {
    return buildApplicationItem(existing);
  }

  let tailoredResume = profile.resumeMarkdown || profile.rawResumeText || "";
  if (profile.rawResumeText && job.description) {
    const tailored = await tailorResumeToJob({
      resumeText: profile.rawResumeText,
      jobDescriptionText: job.description
    });
    tailoredResume = tailored.improved_resume || tailoredResume;
  }

  const coverLetterResult = await generateCoverLetterForJob({
    userId,
    jobId,
    role: job.title,
    company: job.company,
    jobDescriptionText: job.description
  });

  const application = await Application.findOneAndUpdate(
    { candidateId: userId, jobId },
    {
      candidateId: userId,
      jobId,
      matchScore: match?.matchScore || 0,
      resumeVersion: tailoredResume,
      coverLetter: coverLetterResult.coverLetter,
      source: existing?.source || "manual",
      status: "applied",
      appliedAt: new Date(),
      failReason: ""
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true
    }
  ).populate("jobId");

  return buildApplicationItem(application);
}

export async function listApplicationsForUser(userId) {
  const applications = await Application.find({ candidateId: userId })
    .sort({ updatedAt: -1, createdAt: -1 })
    .populate("jobId");

  const summary = applications.reduce(
    (accumulator, application) => {
      accumulator.total += 1;
      accumulator[application.status] = (accumulator[application.status] || 0) + 1;
      return accumulator;
    },
    { total: 0, ...Object.fromEntries(VALID_STATUSES.map((status) => [status, 0])) }
  );

  return {
    items: applications.map(buildApplicationItem),
    summary
  };
}

export async function getApplicationForUser(userId, applicationId) {
  const application = mongoose.isValidObjectId(applicationId)
    ? await Application.findOne({ _id: applicationId, candidateId: userId }).populate("jobId")
    : null;
  if (!application) {
    throw new ApiError(404, "Application not found");
  }

  return buildApplicationItem(application);
}

export async function updateApplicationStatusForUser(userId, applicationId, status, failReason = "") {
  if (!VALID_STATUSES.includes(status)) {
    throw new ApiError(400, "Invalid application status");
  }

  const application = mongoose.isValidObjectId(applicationId)
    ? await Application.findOne({ _id: applicationId, candidateId: userId })
    : null;
  if (!application) {
    throw new ApiError(404, "Application not found");
  }

  application.status = status;
  application.failReason = status === "failed" ? String(failReason || "").trim() : "";
  // The first time it was applied stays on record as the status moves on.
  if (status === "applied" && !application.appliedAt) application.appliedAt = new Date();
  if (status === "saved" || status === "queued") application.appliedAt = null;
  await application.save();
  await application.populate("jobId");

  return buildApplicationItem(application);
}
