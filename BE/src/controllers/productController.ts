import type { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";

type ProductBody = {
  name?: string;
  description?: string;
  image?: string;
  price?: number;
  specifications?: string;
  available?: boolean;
  externalLink?: string;
};

export const getAllProducts = asyncHandler(async (req: Request, res: Response) => {
  const { search, available, page = "1", limit = "12" } = req.query as Record<string, string>;

  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const where: Prisma.ProductWhereInput = {};
  if (available === "true") where.available = true;
  else if (available === "false") where.available = false;

  if (search?.trim()) {
    where.OR = [
      { name: { contains: search.trim(), mode: "insensitive" } },
      { description: { contains: search.trim(), mode: "insensitive" } },
      { specifications: { contains: search.trim(), mode: "insensitive" } },
    ];
  }

  const [total, data] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: limitNum }),
  ]);

  res.json({ data, total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) || 1 });
});

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const { name, description, price, image, specifications, available, externalLink } =
    req.body as ProductBody;
  if (!name || !description || price === undefined) {
    throw new HttpError(400, "name, description, and price are required");
  }
  const product = await prisma.product.create({
    data: {
      name,
      description,
      price,
      image: image ?? null,
      specifications: specifications ?? null,
      available: available ?? true,
      externalLink: externalLink ?? null,
    },
  });
  res.status(201).json(product);
});

export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params["id"] as string;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Product not found");

  const { name, description, price, image, specifications, available, externalLink } =
    req.body as ProductBody;
  const product = await prisma.product.update({
    where: { id },
    data: {
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(price !== undefined && { price }),
      ...(image !== undefined && { image }),
      ...(specifications !== undefined && { specifications }),
      ...(available !== undefined && { available }),
      ...(externalLink !== undefined && { externalLink }),
    },
  });
  res.json(product);
});

export const deleteProduct = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params["id"] as string;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Product not found");
  await prisma.product.delete({ where: { id } });
  res.status(204).send();
});
