import { shareTokenSchema } from "@/lib/validations";

/** Returns the trimmed token, or null when the value is missing, empty or
 * not shaped like a share identifier. Lookups must bail on null instead of
 * querying, so a NULL shareToken column is never matched. */
export function normalizeShareToken(raw: unknown): string | null {
  const parsed = shareTokenSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/** Prisma where-clause for the public share lookup, or null when the token
 * is invalid. A trip is visible when the token matches its shareToken, or —
 * for legacy public links — its shareSlug while the trip is public. */
export function sharedTripWhere(rawToken: unknown) {
  const token = normalizeShareToken(rawToken);
  if (!token) return null;
  return {
    OR: [{ shareToken: token }, { shareSlug: token, isPublic: true }],
  };
}

/** Absolute read-only link for a share token. */
export function shareUrl(origin: string, token: string): string {
  return `${origin}/share/${encodeURIComponent(token)}`;
}
