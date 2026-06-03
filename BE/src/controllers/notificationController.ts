import type { Request, Response } from "express";
import { prisma } from "../../lib/prisma.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";

export const getNotifications = asyncHandler(async (req: Request, res: Response) => {
  const { id: userId } = res.locals.user as { id: string };
  const { page = "1", limit = "20" } = req.query as Record<string, string>;

  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [total, data] = await Promise.all([
    prisma.notification.count({ where: { userId } }),
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      skip,
      take: limitNum,
    }),
  ]);

  res.json({ data, total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) || 1 });
});

export const getUnreadCount = asyncHandler(async (req: Request, res: Response) => {
  const { id: userId } = res.locals.user as { id: string };
  const count = await prisma.notification.count({ where: { userId, read: false } });
  res.json({ count });
});

export const markRead = asyncHandler(async (req: Request, res: Response) => {
  const { id: userId } = res.locals.user as { id: string };
  const { id } = req.params as { id: string };

  const notification = await prisma.notification.findUnique({ where: { id } });
  if (!notification) throw new HttpError(404, "Notification not found");
  if (notification.userId !== userId) throw new HttpError(403, "Forbidden");

  const updated = await prisma.notification.update({ where: { id }, data: { read: true } });
  res.json(updated);
});

export const markAllRead = asyncHandler(async (req: Request, res: Response) => {
  const { id: userId } = res.locals.user as { id: string };
  await prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
  res.json({ success: true });
});

export const deleteNotification = asyncHandler(async (req: Request, res: Response) => {
  const { id: userId } = res.locals.user as { id: string };
  const { id } = req.params as { id: string };

  const notification = await prisma.notification.findUnique({ where: { id } });
  if (!notification) throw new HttpError(404, "Notification not found");
  if (notification.userId !== userId) throw new HttpError(403, "Forbidden");

  await prisma.notification.delete({ where: { id } });
  res.status(204).send();
});

export const sendAnnouncement = asyncHandler(async (req: Request, res: Response) => {
  const { title, message, link } = req.body as { title?: string; message?: string; link?: string };

  if (!title?.trim() || !message?.trim()) {
    throw new HttpError(400, "title and message are required");
  }

  const users = await prisma.user.findMany({ where: { role: "USER" }, select: { id: true } });

  if (users.length > 0) {
    await prisma.notification.createMany({
      data: users.map((u) => ({
        userId: u.id,
        type: "ANNOUNCEMENT" as const,
        title: title.trim(),
        message: message.trim(),
        link: link?.trim() || null,
      })),
    });
  }

  res.json({ sent: users.length });
});
