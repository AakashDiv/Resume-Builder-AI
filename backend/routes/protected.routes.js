import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { canSwitchPlan } from "../utils/planSwitch.js";

const router = Router();

router.get("/me", authMiddleware, (req, res) => {
  res.json({ user: req.user, canSwitchPlan: canSwitchPlan(req.user) });
});

export default router;
