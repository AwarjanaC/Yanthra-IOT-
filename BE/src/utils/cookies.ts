import type { Response } from "express";
import { env } from "../config/env.js";

const buildCookieOptions = (path: string, maxAge: number) => {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: env.cookieSecure,
    path,
    maxAge,
    domain: env.cookieDomain,
  };
};

export const setAuthCookies = (
  res: Response,
  accessToken: string,
  refreshToken: string,
) => {
  res.cookie(
    "access_token",
    accessToken,
    buildCookieOptions("/", env.accessTokenTtlSeconds * 1000),
  );
  res.cookie(
    "refresh_token",
    refreshToken,
    buildCookieOptions("/auth/refresh", env.refreshTokenTtlSeconds * 1000),
  );
};

export const clearAuthCookies = (res: Response) => {
  res.clearCookie("access_token", buildCookieOptions("/", 0));
  res.clearCookie("refresh_token", buildCookieOptions("/auth/refresh", 0));
};
