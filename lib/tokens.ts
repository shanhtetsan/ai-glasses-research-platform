import { randomBytes } from "crypto";

export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function getSessionTtlSec(): number {
  const raw = process.env.RESEARCH_SESSION_TTL_SEC;
  const parsed = raw ? Number.parseInt(raw, 10) : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 4 * 60 * 60; // 4h default
}
