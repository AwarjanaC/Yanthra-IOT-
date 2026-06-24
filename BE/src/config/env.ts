type EnvConfig = {
  accessTokenSecret: string;
  refreshTokenSecret: string;
  accessTokenTtlSeconds: number;
  refreshTokenTtlSeconds: number;
  cookieSecure: boolean;
  cookieDomain?: string | undefined;
  adminEmail: string;
  adminPassword: string;
};

const requireEnv = (name: string, fallback?: string): string => {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
};

const toNumber = (value: string | undefined, fallback: number): number => {
  if (!value) {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const env: EnvConfig = {
  accessTokenSecret: requireEnv("ACCESS_TOKEN_SECRET", "dev_access_secret"),
  refreshTokenSecret: requireEnv("REFRESH_TOKEN_SECRET", "dev_refresh_secret"),
  accessTokenTtlSeconds: toNumber(process.env.ACCESS_TOKEN_TTL_SECONDS, 900),
  refreshTokenTtlSeconds: toNumber(
    process.env.REFRESH_TOKEN_TTL_SECONDS,
    60 * 60 * 24 * 7,
  ),
  cookieSecure: process.env.COOKIE_SECURE === "true",
  cookieDomain: process.env.COOKIE_DOMAIN,
  adminEmail: requireEnv("ADMIN_EMAIL", "admin@yanthra.lk"),
  adminPassword: requireEnv("ADMIN_PASSWORD", "admin1234"),
};
