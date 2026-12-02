import mongoose from "mongoose";
import Resume from "../models/Resume.js";
import ApiError from "../utils/ApiError.js";
import { saveCandidateProfile } from "./profile.service.js";

export const MAX_RESUMES_PER_USER = 20;

const isPlainObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const text = (value, max) => String(value ?? "").trim().slice(0, max);

function toSummary(resume) {
  return {
    id: String(resume._id),
    title: resume.title,
    templateId: resume.templateId,
    isPrimary: resume.isPrimary,
    fullName: text(resume.data?.header?.fullName, 120),
    updatedAt: resume.updatedAt
  };
}

function toDetail(resume) {
  return {
    ...toSummary(resume),
    data: resume.data,
    designSettings: resume.designSettings || {},
    plainText: resume.plainText
  };
}

/* Picks only the fields a client may set. `partial` allows updates that omit data. */
function readInput(input, { partial = false } = {}) {
  const fields = {};

  if (input.data !== undefined || !partial) {
    if (!isPlainObject(input.data) || !isPlainObject(input.data.header)) {
      throw new ApiError(400, "Resume data is required");
    }
    fields.data = input.data;
  }
  if (input.designSettings !== undefined) {
    if (!isPlainObject(input.designSettings)) throw new ApiError(400, "designSettings must be an object");
    fields.designSettings = input.designSettings;
  }
  if (input.title !== undefined) fields.title = text(input.title, 120) || "Untitled resume";
  if (input.templateId !== undefined) fields.templateId = text(input.templateId, 80);
  if (input.plainText !== undefined) fields.plainText = text(input.plainText, 50000);

  return fields;
}

async function findOwned(userId, resumeId) {
  // Same answer for "missing" and "someone else's", so ids cannot be probed.
  const resume = mongoose.isValidObjectId(resumeId) ? await Resume.findOne({ _id: resumeId, userId }) : null;
  if (!resume) throw new ApiError(404, "Resume not found");
  return resume;
}

/* Job matching reads the candidate profile, so keep it in step with the primary resume. */
async function syncCandidateProfile(userId, resume) {
  if (!resume.isPrimary || !resume.plainText) return;
  const header = resume.data?.header || {};
  const skills = String(resume.data?.skills?.primarySkills || "")
    .replace(/<[^>]+>/g, ",")
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 50);

  try {
    await saveCandidateProfile({
      userId,
      rawResumeText: resume.plainText,
      resumeMarkdown: resume.plainText,
      extractedProfile: {
        ...(header.fullName ? { fullName: header.fullName } : {}),
        ...(header.email ? { email: header.email } : {}),
        ...(header.phone ? { phone: header.phone } : {}),
        ...(header.location ? { location: header.location } : {}),
        ...(header.headline ? { targetRole: header.headline } : {}),
        ...(skills.length ? { skills } : {})
      },
      source: "builder"
    });
  } catch (error) {
    // The resume itself is saved; matching can be refreshed on the next save.
    console.warn("[saved-resume] Could not update the candidate profile:", error.message);
  }
}

export async function listResumes(userId) {
  const items = await Resume.find({ userId }).sort({ isPrimary: -1, updatedAt: -1 });
  return items.map(toSummary);
}

export async function getResume(userId, resumeId) {
  return toDetail(await findOwned(userId, resumeId));
}

export async function createResume(userId, input) {
  const fields = readInput(input);
  const count = await Resume.countDocuments({ userId });
  if (count >= MAX_RESUMES_PER_USER) {
    throw new ApiError(400, `You can save up to ${MAX_RESUMES_PER_USER} resumes. Delete one to add another.`);
  }

  const resume = await Resume.create({ ...fields, userId, isPrimary: count === 0 });
  await syncCandidateProfile(userId, resume);
  return toDetail(resume);
}

export async function updateResume(userId, resumeId, input) {
  const resume = await findOwned(userId, resumeId);
  resume.set(readInput(input, { partial: true }));
  resume.markModified("data");
  resume.markModified("designSettings");
  await resume.save();
  await syncCandidateProfile(userId, resume);
  return toDetail(resume);
}

export async function setPrimaryResume(userId, resumeId) {
  const resume = await findOwned(userId, resumeId);
  await Resume.updateMany({ userId, _id: { $ne: resume._id } }, { isPrimary: false });
  resume.isPrimary = true;
  await resume.save();
  await syncCandidateProfile(userId, resume);
  return toDetail(resume);
}

export async function deleteResume(userId, resumeId) {
  const resume = await findOwned(userId, resumeId);
  await resume.deleteOne();

  if (resume.isPrimary) {
    const next = await Resume.findOne({ userId }).sort({ updatedAt: -1 });
    if (next) await setPrimaryResume(userId, next._id);
  }
}
