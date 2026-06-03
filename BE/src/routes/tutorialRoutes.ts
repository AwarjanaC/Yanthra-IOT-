import { Router } from "express";
import {
  createTutorial,
  deleteTutorial,
  getAllTutorials,
  getTutorialById,
  updateTutorial,
} from "../controllers/tutorialController.js";
import { requireAdmin } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", getAllTutorials);
router.get("/:id", getTutorialById);
router.post("/", requireAdmin, createTutorial);
router.put("/:id", requireAdmin, updateTutorial);
router.delete("/:id", requireAdmin, deleteTutorial);

export default router;
