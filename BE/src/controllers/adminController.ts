import type { Request, Response } from "express";
import { prisma } from "../../lib/prisma.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getStats = asyncHandler(async (_req: Request, res: Response) => {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    newUsersThisMonth,
    totalTutorials,
    inProgressSessions,
    completedSessions,
    totalBlogs,
    pendingRequests,
    approvedRequests,
    rejectedRequests,
    totalRequests,
    totalPosts,
    totalComments,
    totalLikes,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "USER" } }),
    prisma.user.count({ where: { role: "USER", createdAt: { gte: thirtyDaysAgo } } }),
    prisma.tutorial.count(),
    prisma.tutorialProgress.count({ where: { status: "IN_PROGRESS" } }),
    prisma.tutorialProgress.count({ where: { status: "COMPLETED" } }),
    prisma.blog.count(),
    prisma.purchaseRequest.count({ where: { status: "PENDING" } }),
    prisma.purchaseRequest.count({ where: { status: "APPROVED" } }),
    prisma.purchaseRequest.count({ where: { status: "REJECTED" } }),
    prisma.purchaseRequest.count(),
    prisma.post.count(),
    prisma.comment.count(),
    prisma.postLike.count(),
  ]);

  res.json({
    users: { total: totalUsers, newThisMonth: newUsersThisMonth },
    tutorials: { total: totalTutorials, inProgress: inProgressSessions, completed: completedSessions },
    blogs: { total: totalBlogs },
    marketplace: {
      pending: pendingRequests,
      approved: approvedRequests,
      rejected: rejectedRequests,
      total: totalRequests,
    },
    community: { posts: totalPosts, comments: totalComments, likes: totalLikes },
  });
});
