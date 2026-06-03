import { Router } from "express";
import { requireAdmin, requireAuth } from "../middleware/authMiddleware.js";
import {
  deleteNotification,
  getNotifications,
  getUnreadCount,
  markAllRead,
  markRead,
  sendAnnouncement,
} from "../controllers/notificationController.js";

const router = Router();

// Specific paths must come before /:id to avoid shadowing
router.get("/unread-count", requireAuth, getUnreadCount);
router.get("/", requireAuth, getNotifications);
router.post("/announce", requireAdmin, sendAnnouncement);
router.patch("/read-all", requireAuth, markAllRead);
router.patch("/:id/read", requireAuth, markRead);
router.delete("/:id", requireAuth, deleteNotification);

export default router;
