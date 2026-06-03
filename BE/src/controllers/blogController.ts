import type { Request, Response } from "express";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";
import { notifyAllUsers } from "../utils/notificationService.js";

type BlogBody = {
  title?: string;
  content?: string;
  coverImage?: string;
  tags?: string[];
};

const PAGE_LIMIT = 9;

export const getAllBlogs = asyncHandler(async (req: Request, res: Response) => {
  const { search, page: pageStr, limit: limitStr } = req.query as Record<string, string | undefined>;

  const page = Math.max(1, parseInt(pageStr ?? "1") || 1);
  const limit = Math.min(50, Math.max(1, parseInt(limitStr ?? String(PAGE_LIMIT)) || PAGE_LIMIT));
  const skip = (page - 1) * limit;

  const where: Prisma.BlogWhereInput = {};

  if (search?.trim()) {
    const q = search.trim();
    where.OR = [
      { title:   { contains: q, mode: "insensitive" } },
      { content: { contains: q, mode: "insensitive" } },
      { tags:    { has: q } },
    ];
  }

  const [blogs, total] = await Promise.all([
    prisma.blog.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: limit }),
    prisma.blog.count({ where }),
  ]);

  res.json({
    blogs,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
});

export const getBlogById = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params["id"] as string;
  const blog = await prisma.blog.findUnique({ where: { id } });
  if (!blog) throw new HttpError(404, "Blog not found");
  res.json(blog);
});

export const createBlog = asyncHandler(async (req: Request, res: Response) => {
  const { title, content, coverImage, tags } = req.body as BlogBody;
  if (!title || !content) {
    throw new HttpError(400, "title and content are required");
  }
  const blog = await prisma.blog.create({
    data: {
      title,
      content,
      coverImage: coverImage ?? null,
      tags: tags ?? [],
    },
  });

  notifyAllUsers({
    type: "NEW_BLOG",
    title: "New Blog Post",
    message: `"${blog.title}" has been published`,
    link: `/blogs/${blog.id}`,
  }).catch(() => {});

  res.status(201).json(blog);
});

export const updateBlog = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params["id"] as string;
  const existing = await prisma.blog.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Blog not found");

  const { title, content, coverImage, tags } = req.body as BlogBody;
  const blog = await prisma.blog.update({
    where: { id },
    data: {
      ...(title !== undefined && { title }),
      ...(content !== undefined && { content }),
      ...(coverImage !== undefined && { coverImage }),
      ...(tags !== undefined && { tags }),
    },
  });
  res.json(blog);
});

export const deleteBlog = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params["id"] as string;
  const existing = await prisma.blog.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Blog not found");
  await prisma.blog.delete({ where: { id } });
  res.status(204).send();
});
