import { Router } from "express";
import { body } from "express-validator";
import { removeSearchHistoryEntry, runScraper, searchHistory, searchHistoryEntry } from "../controllers/scraper.controller.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = Router();

router.post(
  "/run",
  authMiddleware,
  [
    body("role").optional().isString().withMessage("role must be a string"),
    body("location").optional().isString().withMessage("location must be a string"),
    body("platforms").optional().isArray().withMessage("platforms must be an array"),
    body("timeFilter").optional().isString().withMessage("timeFilter must be a string")
  ],
  runScraper
);

router.get("/history", authMiddleware, searchHistory);
router.get("/history/:id", authMiddleware, searchHistoryEntry);
router.delete("/history/:id", authMiddleware, removeSearchHistoryEntry);

export default router;
