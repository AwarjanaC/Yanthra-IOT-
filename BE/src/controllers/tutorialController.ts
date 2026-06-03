import type { Request, Response } from "express";
import type { Prisma, TutorialLevel } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";
import { notifyAllUsers } from "../utils/notificationService.js";

type ResourceItem = {
  name: string;
  url: string;
  mimeType: string;
  size: number;
};

type TutorialBody = {
  title?: string;
  description?: string;
  level?: TutorialLevel;
  youtubeUrl?: string;
  thumbnail?: string;
  resources?: ResourceItem[];
  duration?: string;
};

const VALID_LEVELS: TutorialLevel[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];
const PAGE_LIMIT = 12;

export const getAllTutorials = asyncHandler(async (req: Request, res: Response) => {
  const { search, level, page: pageStr, limit: limitStr } = req.query as Record<string, string | undefined>;

  const page = Math.max(1, parseInt(pageStr ?? "1") || 1);
  const limit = Math.min(50, Math.max(1, parseInt(limitStr ?? String(PAGE_LIMIT)) || PAGE_LIMIT));
  const skip = (page - 1) * limit;

  const where: Prisma.TutorialWhereInput = {};

  if (search?.trim()) {
    where.OR = [
      { title: { contains: search.trim(), mode: "insensitive" } },
      { description: { contains: search.trim(), mode: "insensitive" } },
    ];
  }

  if (level && VALID_LEVELS.includes(level as TutorialLevel)) {
    where.level = level as TutorialLevel;
  }

  const [tutorials, total] = await Promise.all([
    prisma.tutorial.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: limit }),
    prisma.tutorial.count({ where }),
  ]);

  res.json({
    tutorials,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
});

export const getTutorialById = asyncHandler(
  async (req: Request, res: Response) => {
    const id = req.params["id"] as string;
    const tutorial = await prisma.tutorial.findUnique({ where: { id } });
    if (!tutorial) throw new HttpError(404, "Tutorial not found");
    res.json(tutorial);
  },
);

export const createTutorial = asyncHandler(
  async (req: Request, res: Response) => {
    const { title, description, level, youtubeUrl, thumbnail, resources, duration } =
      req.body as TutorialBody;
    if (!title || !description || !level || !youtubeUrl) {
      throw new HttpError(400, "title, description, level, and youtubeUrl are required");
    }
    const tutorial = await prisma.tutorial.create({
      data: {
        title,
        description,
        level,
        youtubeUrl,
        thumbnail: thumbnail ?? null,
        resources: resources ?? [],
        duration: duration ?? null,
      },
    });

    notifyAllUsers({
      type: "NEW_TUTORIAL",
      title: "New Tutorial Available",
      message: `"${tutorial.title}" has been published`,
      link: `/tutorials/${tutorial.id}`,
    }).catch(() => {});

    res.status(201).json(tutorial);
  },
);

export const updateTutorial = asyncHandler(
  async (req: Request, res: Response) => {
    const id = req.params["id"] as string;
    const existing = await prisma.tutorial.findUnique({ where: { id } });
    if (!existing) throw new HttpError(404, "Tutorial not found");

    const { title, description, level, youtubeUrl, thumbnail, resources, duration } =
      req.body as TutorialBody;
    const tutorial = await prisma.tutorial.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(level !== undefined && { level }),
        ...(youtubeUrl !== undefined && { youtubeUrl }),
        ...(thumbnail !== undefined && { thumbnail }),
        ...(resources !== undefined && { resources }),
        ...(duration !== undefined && { duration }),
      },
    });
    res.json(tutorial);
  },
);

export const deleteTutorial = asyncHandler(
  async (req: Request, res: Response) => {
    const id = req.params["id"] as string;
    const existing = await prisma.tutorial.findUnique({ where: { id } });
    if (!existing) throw new HttpError(404, "Tutorial not found");
    await prisma.tutorial.delete({ where: { id } });
    res.status(204).send();
  },
);
