import type { Request, Response } from "express";
import { prisma } from "../../lib/prisma.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";
import { notifyUser } from "../utils/notificationService.js";

type CommentWithAuthor = {
  id: string;
  userId: string;
  postId: string;
  parentId: string | null;
  content: string;
  createdAt: Date;
  updatedAt: Date;
  author: { id: string; name: string | null; email: string } | null;
  replies: CommentWithAuthor[];
};

export const getComments = asyncHandler(async (req: Request, res: Response) => {
  const { postId } = req.params as { postId: string };

  const comments = await prisma.comment.findMany({
    where: { postId },
    orderBy: { createdAt: "asc" },
  });

  if (comments.length === 0) { res.json([]); return; }

  const userIds = [...new Set(comments.map((c) => c.userId))];
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, name: true, email: true },
  });
  const userMap = new Map(users.map((u) => [u.id, u]));

  const withAuthors: CommentWithAuthor[] = comments.map((c) => ({
    ...c,
    author: userMap.get(c.userId) ?? null,
    replies: [],
  }));

  const topLevel = withAuthors.filter((c) => !c.parentId);
  const replyMap = new Map<string, CommentWithAuthor[]>();
  for (const c of withAuthors) {
    if (c.parentId) {
      const bucket = replyMap.get(c.parentId) ?? [];
      bucket.push(c);
      replyMap.set(c.parentId, bucket);
    }
  }

  res.json(topLevel.map((c) => ({ ...c, replies: replyMap.get(c.id) ?? [] })));
});

export const createComment = asyncHandler(async (req: Request, res: Response) => {
  const { id: userId } = res.locals.user as { id: string };
  const { postId } = req.params as { postId: string };
  const { content } = req.body as { content?: string };

  if (!content?.trim()) throw new HttpError(400, "content is required");

  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) throw new HttpError(404, "Post not found");

  const comment = await prisma.comment.create({
    data: { userId, postId, content: content.trim(), parentId: null },
  });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });

  res.status(201).json({ ...comment, author: user, replies: [] });
});

export const replyToComment = asyncHandler(async (req: Request, res: Response) => {
  const { id: userId } = res.locals.user as { id: string };
  const { id: parentId } = req.params as { id: string };
  const { content } = req.body as { content?: string };

  if (!content?.trim()) throw new HttpError(400, "content is required");

  const parent = await prisma.comment.findUnique({ where: { id: parentId } });
  if (!parent) throw new HttpError(404, "Comment not found");
  if (parent.parentId) throw new HttpError(400, "Cannot reply to a reply");

  const reply = await prisma.comment.create({
    data: { userId, postId: parent.postId, parentId, content: content.trim() },
  });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });

  if (parent.userId !== userId) {
    const replierName = user?.name ?? user?.email?.split("@")[0] ?? "Someone";
    notifyUser(parent.userId, {
      type: "COMMENT_REPLY",
      title: "New Reply to Your Comment",
      message: `${replierName} replied to your comment`,
      link: `/user/communities`,
    }).catch(() => {});
  }

  res.status(201).json({ ...reply, author: user });
});

export const updateComment = asyncHandler(async (req: Request, res: Response) => {
  const { id: userId } = res.locals.user as { id: string };
  const { id } = req.params as { id: string };
  const { content } = req.body as { content?: string };

  if (!content?.trim()) throw new HttpError(400, "content is required");

  const comment = await prisma.comment.findUnique({ where: { id } });
  if (!comment) throw new HttpError(404, "Comment not found");
  if (comment.userId !== userId) throw new HttpError(403, "Forbidden");

  const updated = await prisma.comment.update({
    where: { id },
    data: { content: content.trim() },
  });

  res.json(updated);
});

export const deleteComment = asyncHandler(async (req: Request, res: Response) => {
  const { id: userId, role } = res.locals.user as { id: string; role: string };
  const { id } = req.params as { id: string };

  const comment = await prisma.comment.findUnique({ where: { id } });
  if (!comment) throw new HttpError(404, "Comment not found");
  if (comment.userId !== userId && role !== "ADMIN") throw new HttpError(403, "Forbidden");

  // Delete replies first, then the comment itself
  await prisma.comment.deleteMany({ where: { parentId: id } });
  await prisma.comment.delete({ where: { id } });

  res.status(204).send();
});
