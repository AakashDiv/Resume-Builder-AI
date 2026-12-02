import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import requireProPlan from "../middleware/requireProPlan.js";
import { getApplication, listApplications, updateApplicationStatus } from "../controllers/applications.controller.js";
import { deleteApplication, editApplication, trackApplication } from "../services/applicationTracker.service.js";
import asyncHandler from "../utils/asyncHandler.js";

const router = Router();

router.get("/", authMiddleware, requireProPlan, listApplications);
router.get("/:id", authMiddleware, requireProPlan, getApplication);
router.patch("/:id/status", authMiddleware, requireProPlan, updateApplicationStatus);

router.post("/track", authMiddleware, requireProPlan, asyncHandler(async (req, res) => {
  const result = await trackApplication(req.user._id, req.body || {});
  res.status(result.created ? 201 : 200).json({ item: result.item });
}));

router.patch("/:id", authMiddleware, requireProPlan, asyncHandler(async (req, res) => {
  res.json({ item: await editApplication(req.user._id, req.params.id, req.body || {}) });
}));

router.delete("/:id", authMiddleware, requireProPlan, asyncHandler(async (req, res) => {
  await deleteApplication(req.user._id, req.params.id);
  res.status(204).end();
}));

export default router;
