import type { Request, Response } from "express";
import type { PaymentPreference, RequestStatus } from "@prisma/client";
import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";
import { notifyUser } from "../utils/notificationService.js";

export const createRequest = asyncHandler(async (req: Request, res: Response) => {
  const userId = res.locals.user.id as string;
  const { productId, quantity, paymentPreference, contactNumber, note } =
    req.body as {
      productId?: string;
      quantity?: number;
      paymentPreference?: PaymentPreference;
      contactNumber?: string;
      note?: string;
    };

  if (!productId || !quantity || !paymentPreference || !contactNumber) {
    throw new HttpError(400, "productId, quantity, paymentPreference, and contactNumber are required");
  }

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new HttpError(404, "Product not found");

  const request = await prisma.purchaseRequest.create({
    data: { userId, productId, quantity, paymentPreference, contactNumber, note: note ?? null },
  });
  res.status(201).json(request);
});

const VALID_STATUSES: RequestStatus[] = ["PENDING", "APPROVED", "REJECTED", "CANCELLED"];

export const getRequests = asyncHandler(async (req: Request, res: Response) => {
  const { id: userId, role } = res.locals.user as { id: string; role: string };
  const { page = "1", limit = "10", status } = req.query as Record<string, string>;

  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 10));
  const skip = (pageNum - 1) * limitNum;

  const where: Prisma.PurchaseRequestWhereInput = role === "ADMIN" ? {} : { userId };
  if (status && VALID_STATUSES.includes(status as RequestStatus)) {
    where.status = status as RequestStatus;
  }

  const [total, requests] = await Promise.all([
    prisma.purchaseRequest.count({ where }),
    prisma.purchaseRequest.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: limitNum }),
  ]);

  if (requests.length === 0) {
    res.json({ data: [], total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) || 1 });
    return;
  }

  const productIds = [...new Set(requests.map((r) => r.productId))];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, name: true, image: true, price: true },
  });
  const productMap = new Map(products.map((p) => [p.id, p]));

  let userMap = new Map<string, { id: string; name: string | null; email: string }>();
  if (role === "ADMIN") {
    const userIds = [...new Set(requests.map((r) => r.userId))];
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, email: true },
    });
    userMap = new Map(users.map((u) => [u.id, u]));
  }

  const data = requests.map((r) => ({
    ...r,
    product: productMap.get(r.productId) ?? null,
    ...(role === "ADMIN" && { user: userMap.get(r.userId) ?? null }),
  }));

  res.json({ data, total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) || 1 });
});

export const updateRequestStatus = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params["id"] as string;
  const { status } = req.body as { status?: RequestStatus };

  if (!status || !["APPROVED", "REJECTED"].includes(status)) {
    throw new HttpError(400, "status must be APPROVED or REJECTED");
  }

  const existing = await prisma.purchaseRequest.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Request not found");

  const request = await prisma.purchaseRequest.update({
    where: { id },
    data: { status },
  });

  const product = await prisma.product.findUnique({
    where: { id: existing.productId },
    select: { name: true },
  });
  notifyUser(existing.userId, {
    type: "REQUEST_STATUS",
    title: `Purchase Request ${status === "APPROVED" ? "Approved" : "Rejected"}`,
    message: `Your request for "${product?.name ?? "a product"}" has been ${status.toLowerCase()}`,
    link: `/marketplace`,
  }).catch(() => {});

  res.json(request);
});

export const cancelRequest = asyncHandler(async (req: Request, res: Response) => {
  const userId = res.locals.user.id as string;
  const id = req.params["id"] as string;

  const existing = await prisma.purchaseRequest.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Request not found");
  if (existing.userId !== userId) throw new HttpError(403, "Forbidden");
  if (existing.status !== "PENDING") throw new HttpError(400, "Only pending requests can be cancelled");

  const request = await prisma.purchaseRequest.update({
    where: { id },
    data: { status: "CANCELLED" },
  });
  res.json(request);
});
