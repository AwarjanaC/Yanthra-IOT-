import { Router } from "express";
import { getUserBadges } from "../controllers/badgeController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", requireAuth, getUserBadges);

export default router;
