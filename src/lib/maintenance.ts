export function isMaintenanceModeEnabled(): boolean {
  return process.env.MAINTENANCE_MODE === "true";
}

export function getMaintenanceBypassSecret(): string | undefined {
  return process.env.MAINTENANCE_BYPASS_SECRET;
}

const MAINTENANCE_ALLOWED_PREFIXES = [
  "/maintenance",
  "/api/stripe/webhooks",
  "/api/subscription/webhook",
] as const;

export function isMaintenanceAllowedPath(pathname: string): boolean {
  return MAINTENANCE_ALLOWED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}
