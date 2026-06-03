import jwt, { type JwtPayload } from "jsonwebtoken";
import type { UserRole } from "@prisma/client";
import { env } from "../config/env.js";

export type AuthTokenPayload = JwtPayload & { sub: string; role: UserRole };

export const createAccessToken = (userId: string, role: UserRole): string => {
  return jwt.sign({ sub: userId, role }, env.accessTokenSecret, {
    expiresIn: env.accessTokenTtlSeconds,
  });
};

export const createRefreshToken = (userId: string): string => {
  return jwt.sign({ sub: userId }, env.refreshTokenSecret, {
    expiresIn: env.refreshTokenTtlSeconds,
  });
};

export const verifyAccessToken = (token: string): AuthTokenPayload => {
  return jwt.verify(token, env.accessTokenSecret) as AuthTokenPayload;
};

export const verifyRefreshToken = (token: string): AuthTokenPayload => {
  return jwt.verify(token, env.refreshTokenSecret) as AuthTokenPayload;
};
