import { validationResult } from "express-validator";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { buildResumeWithAI } from "../services/resume.service.js";
import { improveResumeFromUpload } from "../services/resumeImprove.service.js";
import { scoreResumeAgainstJobDescription } from "../services/resumeScore.service.js";
import { tailorResumeToJob } from "../services/resumeTailor.service.js";
import { generateCoverLetterForJob } from "../services/coverLetter.service.js";
import { saveExtractedCandidateProfile } from "../services/profile.service.js";
import { getResumeSuggestionLibrary } from "../services/resumeSuggestions.service.js";
import { parseResumeFile } from "../services/resumeParse.service.js";
import { reserveUsage } from "../services/usageLimit.service.js";

export const generateResume = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(400, errors.array()[0].msg);
  }

  const result = await buildResumeWithAI(req.body);

  res.status(200).json({
    markdownResume: result.markdownResume,
    suggestions: result.suggestions
  });
});

export const improveResume = asyncHandler(async (req, res) => {
  const allowance = await reserveUsage(req.user, "aiImprove");
  let result;
  try {
    result = await improveResumeFromUpload(req.file);
  } catch (error) {
    await allowance.release();
    throw error;
  }
  if (result.aiUsed === false) {
    await allowance.release(); // the AI service is off, so nothing is counted
    allowance.usage.remaining += 1;
  }
  let profile = null;

  try {
    if (result.rawText) {
      const saved = await saveExtractedCandidateProfile({
        userId: req.user._id,
        resumeText: result.rawText,
        source: "improved"
      });
      profile = saved.profile;
    }
  } catch (error) {
    console.warn("[resume] Unable to auto-save candidate profile:", error.message);
  }

  res.status(200).json({
    ...result,
    usage: allowance.usage,
    profileSaved: Boolean(profile),
    profile
  });
});

export const scoreResume = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(400, errors.array()[0].msg);
  }

  const allowance = await reserveUsage(req.user, "atsScore");
  let result;
  try {
    result = scoreResumeAgainstJobDescription(req.body);
  } catch (error) {
    await allowance.release();
    throw error;
  }
  res.status(200).json({ ...result, usage: allowance.usage });
});

export const tailorResume = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(400, errors.array()[0].msg);
  }

  const result = await tailorResumeToJob(req.body);
  res.status(200).json(result);
});

export const generateCoverLetter = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(400, errors.array()[0].msg);
  }

  const result = await generateCoverLetterForJob({
    userId: req.user._id,
    jobId: req.body.jobId,
    role: req.body.role,
    company: req.body.company,
    jobDescriptionText: req.body.jobDescriptionText,
    resumeText: req.body.resumeText,
    resumeName: req.body.resumeName,
    resumeSkills: req.body.resumeSkills
  });

  res.status(200).json(result);
});

export const getResumeSuggestions = asyncHandler(async (req, res) => {
  const suggestions = await getResumeSuggestionLibrary({
    type: req.query.type,
    query: req.query.q
  });

  res.status(200).json(suggestions);
});

export const parseResume = asyncHandler(async (req, res) => {
  const result = await parseResumeFile(req.file);

  if (req.user && result.rawText) {
    try {
      await saveExtractedCandidateProfile({
        userId: req.user._id,
        resumeText: result.rawText,
        source: "upload"
      });
    } catch (err) {
      console.warn("[resume] Could not auto-save candidate profile after parse:", err.message);
    }
  }

  res.status(200).json(result);
});
