import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  createResume,
  deleteResume,
  getResume,
  listResumes,
  setPrimaryResume,
  updateResume
} from "../services/savedResume.service.js";

const router = Router();

router.use(authMiddleware);

router.get("/", asyncHandler(async (req, res) => {
  res.json({ items: await listResumes(req.user._id) });
}));

router.post("/", asyncHandler(async (req, res) => {
  res.status(201).json({ item: await createResume(req.user._id, req.body || {}) });
}));

router.get("/:id", asyncHandler(async (req, res) => {
  res.json({ item: await getResume(req.user._id, req.params.id) });
}));

router.put("/:id", asyncHandler(async (req, res) => {
  res.json({ item: await updateResume(req.user._id, req.params.id, req.body || {}) });
}));

router.post("/:id/primary", asyncHandler(async (req, res) => {
  res.json({ item: await setPrimaryResume(req.user._id, req.params.id) });
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  await deleteResume(req.user._id, req.params.id);
  res.status(204).end();
}));

export default router;
