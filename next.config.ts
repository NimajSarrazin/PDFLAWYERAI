import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

function stripTrailingSlash(url: string) {
  return url.replace(/\/$/, "");
}

function toHttpsUrl(hostOrUrl: string) {
  const raw = hostOrUrl.trim();
  return stripTrailingSlash(raw.startsWith("http") ? raw : `https://${raw}`);
}

function resolveVercelSiteUrl(): string | undefined {
  if (process.env.VERCEL !== "1") return undefined;

  const host =
    process.env.VERCEL_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.NEXT_PUBLIC_APP_URL;

  if (!host) return undefined;
  return toHttpsUrl(host);
}

function resolveKindeUrl(
  explicit: string | undefined,
  fallbackPath = ""
): string | undefined {
  const vercelSite = resolveVercelSiteUrl();
  const explicitIsLocalhost = explicit?.includes("localhost");

  // On Vercel, ignore localhost values copied from local .env files.
  if (vercelSite && (!explicit || explicitIsLocalhost)) {
    return fallbackPath ? `${vercelSite}${fallbackPath}` : vercelSite;
  }

  if (explicit) return stripTrailingSlash(explicit);
  if (vercelSite) return fallbackPath ? `${vercelSite}${fallbackPath}` : vercelSite;
  return undefined;
}

const kindeSiteUrl = resolveKindeUrl(process.env.KINDE_SITE_URL);
const kindePostLoginRedirectUrl = resolveKindeUrl(
  process.env.KINDE_POST_LOGIN_REDIRECT_URL,
  "/dashboard"
);
const kindePostLogoutRedirectUrl = resolveKindeUrl(
  process.env.KINDE_POST_LOGOUT_REDIRECT_URL,
  "/logout-callback"
);

const nextConfig: NextConfig = {
  turbopack: {
    root: projectRoot,
  },
  outputFileTracingRoot: projectRoot,
  images: {
    qualities: [100, 75],
  },
  env: {
    ...(kindeSiteUrl ? { KINDE_SITE_URL: kindeSiteUrl } : {}),
    ...(kindePostLoginRedirectUrl
      ? { KINDE_POST_LOGIN_REDIRECT_URL: kindePostLoginRedirectUrl }
      : {}),
    ...(kindePostLogoutRedirectUrl
      ? { KINDE_POST_LOGOUT_REDIRECT_URL: kindePostLogoutRedirectUrl }
      : {}),
  },
};

export default nextConfig;
