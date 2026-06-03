import type { Request, Response } from "express";
import { prisma } from "../../lib/prisma.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";

export const getPosts = asyncHandler(async (req: Request, res: Response) => {
  const { id: currentUserId } = res.locals.user as { id: string };
  const { page = "1", limit = "10" } = req.query as Record<string, string>;

  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [total, posts] = await Promise.all([
    prisma.post.count(),
    prisma.post.findMany({ orderBy: { createdAt: "desc" }, skip, take: limitNum }),
  ]);

  if (posts.length === 0) {
    res.json({ data: [], total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) || 1 });
    return;
  }

  const postIds = posts.map((p) => p.id);

  const userIds = [...new Set(posts.map((p) => p.userId))];
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, name: true, email: true },
  });
  const userMap = new Map(users.map((u) => [u.id, u]));

  const [likes, comments] = await Promise.all([
    prisma.postLike.findMany({ where: { postId: { in: postIds } }, select: { postId: true, userId: true } }),
    prisma.comment.findMany({ where: { postId: { in: postIds } }, select: { postId: true } }),
  ]);

  const likeCountMap = new Map<string, number>();
  const userLikedSet = new Set<string>();
  for (const like of likes) {
    likeCountMap.set(like.postId, (likeCountMap.get(like.postId) ?? 0) + 1);
    if (like.userId === currentUserId) userLikedSet.add(like.postId);
  }

  const commentCountMap = new Map<string, number>();
  for (const c of comments) {
    commentCountMap.set(c.postId, (commentCountMap.get(c.postId) ?? 0) + 1);
  }

  const data = posts.map((p) => ({
    ...p,
    author: userMap.get(p.userId) ?? null,
    likeCount: likeCountMap.get(p.id) ?? 0,
    commentCount: commentCountMap.get(p.id) ?? 0,
    likedByMe: userLikedSet.has(p.id),
  }));

  res.json({ data, total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) || 1 });
});

export const createPost = asyncHandler(async (req: Request, res: Response) => {
  const { id: userId } = res.locals.user as { id: string };
  const { title, content, image } = req.body as { title?: string; content?: string; image?: string };

  if (!title?.trim() || !content?.trim()) {
    throw new HttpError(400, "title and content are required");
  }

  const post = await prisma.post.create({
    data: { userId, title: title.trim(), content: content.trim(), image: image ?? null },
  });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });

  res.status(201).json({ ...post, author: user, likeCount: 0, commentCount: 0, likedByMe: false });
});

export const updatePost = asyncHandler(async (req: Request, res: Response) => {
  const { id: userId } = res.locals.user as { id: string };
  const { id } = req.params as { id: string };
  const { title, content, image } = req.body as { title?: string; content?: string; image?: string | null };

  const existing = await prisma.post.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Post not found");
  if (existing.userId !== userId) throw new HttpError(403, "Forbidden");

  const post = await prisma.post.update({
    where: { id },
    data: {
      ...(title?.trim() && { title: title.trim() }),
      ...(content?.trim() && { content: content.trim() }),
      ...(image !== undefined && { image: image || null }),
    },
  });

  res.json(post);
});

export const deletePost = asyncHandler(async (req: Request, res: Response) => {
  const { id: userId, role } = res.locals.user as { id: string; role: string };
  const { id } = req.params as { id: string };

  const existing = await prisma.post.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Post not found");
  if (existing.userId !== userId && role !== "ADMIN") throw new HttpError(403, "Forbidden");

  await prisma.postLike.deleteMany({ where: { postId: id } });
  await prisma.comment.deleteMany({ where: { postId: id } });
  await prisma.post.delete({ where: { id } });

  res.status(204).send();
});

export const likePost = asyncHandler(async (req: Request, res: Response) => {
  const { id: userId } = res.locals.user as { id: string };
  const { id: postId } = req.params as { id: string };

  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) throw new HttpError(404, "Post not found");

  const existing = await prisma.postLike.findUnique({
    where: { userId_postId: { userId, postId } },
  });

  if (existing) {
    await prisma.postLike.delete({ where: { userId_postId: { userId, postId } } });
  } else {
    await prisma.postLike.create({ data: { userId, postId } });
  }

  const likeCount = await prisma.postLike.count({ where: { postId } });
  res.json({ likedByMe: !existing, likeCount });
});
