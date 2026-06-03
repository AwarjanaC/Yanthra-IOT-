import type { Request, Response } from "express";
import { prisma } from "../../lib/prisma.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { BADGE_DEFINITIONS } from "../utils/badges.js";

export const getUserBadges = asyncHandler(
  async (_req: Request, res: Response) => {
    const userId = res.locals.user.id as string;

    const earned = await prisma.userBadge.findMany({
      where: { userId },
      orderBy: { awardedAt: "asc" },
    });

    const earnedKeys = new Set(earned.map((b) => b.badgeKey));

    const result = BADGE_DEFINITIONS.map((def) => {
      const record = earned.find((e) => e.badgeKey === def.key);
      return {
        ...def,
        earned: earnedKeys.has(def.key),
        awardedAt: record?.awardedAt ?? null,
      };
    });

    res.json(result);
  },
);
