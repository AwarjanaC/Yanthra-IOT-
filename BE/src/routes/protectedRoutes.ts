import bcrypt from "bcrypt";
import type { Request, Response } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import {
  requireAdmin,
  requireAuth
} from "../middleware/authMiddleware.js";
import { getStats } from "../controllers/adminController.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";

const router = Router();

router.get("/me", requireAuth, async (_req, res) => {
  const { id } = res.locals.user;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, name: true, role: true },
  });
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  return res.json(user);
});

router.patch(
  "/me",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = res.locals.user;
    const { name, currentPassword, newPassword } = req.body as {
      name?: string;
      currentPassword?: string;
      newPassword?: string;
    };

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new HttpError(404, "User not found.");

    const data: { name?: string; passwordHash?: string } = {};

    if (name !== undefined) {
      if (!name.trim()) throw new HttpError(400, "Name cannot be empty.");
      data.name = name.trim();
    }

    if (newPassword !== undefined) {
      if (!currentPassword) throw new HttpError(400, "Current password is required.");
      const valid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!valid) throw new HttpError(400, "Current password is incorrect.");
      if (newPassword.length < 8) throw new HttpError(400, "New password must be at least 8 characters.");
      data.passwordHash = await bcrypt.hash(newPassword, 12);
    }

    if (Object.keys(data).length === 0) throw new HttpError(400, "Nothing to update.");

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, email: true, name: true, role: true },
    });

    res.json(updated);
  }),
);

router.get("/admin/stats", requireAdmin, getStats);

export default router;
