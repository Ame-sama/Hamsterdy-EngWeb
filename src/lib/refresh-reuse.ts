/**
 * How long after a rotation a re-presented refresh token is still considered
 * a benign race (parallel tabs/requests sharing one cookie) rather than theft.
 */
export const ROTATION_GRACE_MS = 30_000;

export type ReuseVerdict = "race" | "theft";

/**
 * Decide what a refresh token that was already rotated means, based on when
 * the rotation happened (the tombstone's updatedAt).
 */
export function classifyReuse(
  rotatedAt: Date | null | undefined,
  now: Date = new Date(),
  graceMs: number = ROTATION_GRACE_MS
): ReuseVerdict {
  if (!rotatedAt || Number.isNaN(rotatedAt.getTime())) return "theft";
  const age = now.getTime() - rotatedAt.getTime();
  // Allow small clock skew between app server and database (negative age).
  return age >= -5_000 && age <= graceMs ? "race" : "theft";
}
