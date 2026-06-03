import type { NextFunction, Request, Response } from "express";
import {
  loginUser,
  refreshSession,
  registerUser,
  revokeRefreshToken,
} from "../services/authService.js";
import { clearAuthCookies, setAuthCookies } from "../utils/cookies.js";
import { HttpError } from "../utils/httpError.js";

const parseRegisterPayload = (req: Request) => {
  const { name, email, password } = req.body ?? {};
  if (!name || !email || !password) {
    throw new HttpError(400, "Name, email, and password are required.");
  }
  return { name, email, password };
};

const parseLoginPayload = (req: Request) => {
  const { email, password } = req.body ?? {};
  if (!email || !password) {
    throw new HttpError(400, "Email and password are required.");
  }
  return { email, password };
};

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const payload = parseRegisterPayload(req);
    const { user, accessToken, refreshToken } = await registerUser(payload);
    setAuthCookies(res, accessToken, refreshToken);
    res.status(201).json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const payload = parseLoginPayload(req);
    const { user, accessToken, refreshToken } = await loginUser(payload);
    setAuthCookies(res, accessToken, refreshToken);
    res.status(200).json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const refreshToken = req.cookies?.refresh_token;
    if (!refreshToken) {
      throw new HttpError(401, "Refresh token missing.");
    }
    const { accessToken, refreshToken: newRefreshToken } =
      await refreshSession(refreshToken);
    setAuthCookies(res, accessToken, newRefreshToken);
    res.status(200).json({ ok: true });
  } catch (error) {
    next(error);
  }
};

export const logout = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await revokeRefreshToken(req.cookies?.refresh_token);
    clearAuthCookies(res);
    res.status(200).json({ ok: true });
  } catch (error) {
    next(error);
  }
};
