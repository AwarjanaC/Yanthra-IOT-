import { Router } from "express";
import {
  deleteProgress,
  getProgressByTutorial,
  getUserProgress,
  upsertProgress,
} from "../controllers/progressController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", requireAuth, getUserProgress);
router.get("/:tutorialId", requireAuth, getProgressByTutorial);
router.put("/:tutorialId", requireAuth, upsertProgress);
router.delete("/:tutorialId", requireAuth, deleteProgress);

export default router;
