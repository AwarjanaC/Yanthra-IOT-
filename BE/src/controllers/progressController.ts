import type { Request, Response } from "express";
import type { ProgressStatus } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";
import { BADGE_DEFINITIONS } from "../utils/badges.js";

export const getUserProgress = asyncHandler(
  async (_req: Request, res: Response) => {
    const userId = res.locals.user.id as string;

    const progress = await prisma.tutorialProgress.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
    });

    if (progress.length === 0) {
      res.json([]);
      return;
    }

    const tutorials = await prisma.tutorial.findMany({
      where: { id: { in: progress.map((p) => p.tutorialId) } },
      select: {
        id: true,
        title: true,
        description: true,
        level: true,
        thumbnail: true,
        youtubeUrl: true,
        duration: true,
      },
    });

    const tutorialMap = new Map(tutorials.map((t) => [t.id, t]));

    const result = progress
      .map((p) => ({
        ...p,
        tutorial: tutorialMap.get(p.tutorialId) ?? null,
      }))
      .filter((p) => p.tutorial !== null);

    res.json(result);
  },
);

export const upsertProgress = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = res.locals.user.id as string;
    const tutorialId = req.params["tutorialId"] as string;
    const { status } = req.body as { status?: ProgressStatus };

    if (!status || !["IN_PROGRESS", "COMPLETED"].includes(status)) {
      throw new HttpError(400, "status must be IN_PROGRESS or COMPLETED");
    }

    const tutorial = await prisma.tutorial.findUnique({ where: { id: tutorialId } });
    if (!tutorial) throw new HttpError(404, "Tutorial not found");

    const progress = await prisma.tutorialProgress.upsert({
      where: { userId_tutorialId: { userId, tutorialId } },
      create: { userId, tutorialId, status },
      update: {
        status,
        completedAt: status === "COMPLETED" ? new Date() : null,
      },
    });

    // Check and award badges when a tutorial is marked complete
    let newBadges: typeof BADGE_DEFINITIONS[number][] = [];
    if (status === "COMPLETED") {
      const completedCount = await prisma.tutorialProgress.count({
        where: { userId, status: "COMPLETED" },
      });

      const alreadyEarned = await prisma.userBadge.findMany({
        where: { userId },
        select: { badgeKey: true },
      });
      const earnedKeys = new Set(alreadyEarned.map((b) => b.badgeKey));

      const toAward = BADGE_DEFINITIONS.filter(
        (def) => completedCount >= def.threshold && !earnedKeys.has(def.key),
      );

      if (toAward.length > 0) {
        await Promise.all(
          toAward.map((def) =>
            prisma.userBadge.upsert({
              where: { userId_badgeKey: { userId, badgeKey: def.key } },
              create: { userId, badgeKey: def.key },
              update: {},
            }),
          ),
        );
        newBadges = [...toAward];
      }
    }

    res.json({ progress, newBadges });
  },
);

export const getProgressByTutorial = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = res.locals.user.id as string;
    const tutorialId = req.params["tutorialId"] as string;
    const progress = await prisma.tutorialProgress.findUnique({
      where: { userId_tutorialId: { userId, tutorialId } },
    });
    res.json(progress ?? null);
  },
);

export const deleteProgress = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = res.locals.user.id as string;
    const tutorialId = req.params["tutorialId"] as string;

    const existing = await prisma.tutorialProgress.findUnique({
      where: { userId_tutorialId: { userId, tutorialId } },
    });
    if (!existing) throw new HttpError(404, "Progress entry not found");

    await prisma.tutorialProgress.delete({
      where: { userId_tutorialId: { userId, tutorialId } },
    });

    res.status(204).send();
  },
);
