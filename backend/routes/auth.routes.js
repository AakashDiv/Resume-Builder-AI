import { body } from "express-validator";
import rateLimit from "express-rate-limit";
import { Router } from "express";
import { login, register } from "../controllers/auth.controller.js";
import { requestPasswordReset, resetPassword } from "../services/passwordReset.service.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { validationResult } from "express-validator";

const router = Router();

router.post(
  "/register",
  [
    body("name").trim().isLength({ min: 2, max: 80 }).withMessage("Name must be 2-80 characters"),
    body("email").trim().isEmail().withMessage("Valid email is required"),
    body("password")
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters")
      .matches(/[A-Z]/)
      .withMessage("Password must contain at least one uppercase letter")
      .matches(/[a-z]/)
      .withMessage("Password must contain at least one lowercase letter")
      .matches(/[0-9]/)
      .withMessage("Password must contain at least one number")
  ],
  register
);

router.post(
  "/login",
  [
    body("email").trim().isEmail().withMessage("Valid email is required"),
    body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters")
  ],
  login
);

const resetLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, message: { message: "Too many attempts. Try again later." } });

function ensureValid(req) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new ApiError(400, errors.array()[0].msg);
}

router.post(
  "/forgot-password",
  resetLimiter,
  [body("email").trim().isEmail().withMessage("Valid email is required")],
  asyncHandler(async (req, res) => {
    ensureValid(req);
    await requestPasswordReset(req.body.email);
    res.json({ message: "If an account uses that email, a reset link has been sent. It works for 30 minutes." });
  })
);

router.post(
  "/reset-password",
  resetLimiter,
  [
    body("token").isString().isLength({ min: 32, max: 200 }).withMessage("This reset link is invalid"),
    body("password")
      .isString()
      .isLength({ min: 8, max: 200 })
      .withMessage("Password must be at least 8 characters")
      .matches(/[A-Z]/)
      .withMessage("Password must contain at least one uppercase letter")
      .matches(/[a-z]/)
      .withMessage("Password must contain at least one lowercase letter")
      .matches(/[0-9]/)
      .withMessage("Password must contain at least one number")
  ],
  asyncHandler(async (req, res) => {
    ensureValid(req);
    await resetPassword(req.body.token, req.body.password);
    res.json({ message: "Your password has been changed. You can sign in now." });
  })
);

export default router;
