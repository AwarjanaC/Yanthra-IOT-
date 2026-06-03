import bcrypt from "bcrypt";
import type { UserRole } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { env } from "../config/env.js";
import { hashToken } from "../utils/hash.js";
import { HttpError } from "../utils/httpError.js";
import {
  createAccessToken,
  createRefreshToken,
  verifyRefreshToken,
} from "../utils/jwt.js";

const SALT_ROUNDS = 12;

const issueTokens = async (userId: string, role: UserRole) => {
  const accessToken = createAccessToken(userId, role);
  const refreshToken = createRefreshToken(userId);
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + env.refreshTokenTtlSeconds * 1000);

  await prisma.refreshToken.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
    },
  });

  return { accessToken, refreshToken };
};

export const registerUser = async (input: {
  name: string;
  email: string;
  password: string;
}) => {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (existingUser) {
    throw new HttpError(409, "Email already in use.");
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
    },
  });

  const tokens = await issueTokens(user.id, user.role);
  return { user, ...tokens };
};

export const loginUser = async (input: { email: string; password: string }) => {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!user) {
    throw new HttpError(401, "Invalid credentials.");
  }

  const isValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!isValid) {
    throw new HttpError(401, "Invalid credentials.");
  }

  const tokens = await issueTokens(user.id, user.role);
  return { user, ...tokens };
};

export const refreshSession = async (refreshToken: string) => {
  let payload: { sub: string };
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new HttpError(401, "Invalid refresh token.");
  }

  const tokenHash = hashToken(refreshToken);
  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
  });

  if (!storedToken || storedToken.userId !== payload.sub) {
    throw new HttpError(401, "Invalid refresh token.");
  }

  if (storedToken.expiresAt.getTime() < Date.now()) {
    await prisma.refreshToken.delete({ where: { tokenHash } });
    throw new HttpError(401, "Refresh token expired.");
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
  });

  if (!user) {
    throw new HttpError(401, "Invalid refresh token.");
  }

  await prisma.refreshToken.delete({ where: { tokenHash } });
  const tokens = await issueTokens(payload.sub, user.role);

  return { userId: payload.sub, ...tokens };
};

export const revokeRefreshToken = async (refreshToken?: string) => {
  if (!refreshToken) {
    return;
  }
  const tokenHash = hashToken(refreshToken);
  await prisma.refreshToken.deleteMany({ where: { tokenHash } });
};
