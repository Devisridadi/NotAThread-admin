/*
 * Slows down password guessing: five wrong tries from one address lock it for 15 minutes.
 * Kept in memory, so a restart clears it and each server copy counts on its own. The backend
 * sign-in will keep this in the database.
 */

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

const failures = new Map<string, { count: number; last: number }>();

function recent(address: string) {
  const entry = failures.get(address);
  if (entry && Date.now() - entry.last > WINDOW_MS) {
    failures.delete(address);
    return undefined;
  }
  return entry;
}

/** Minutes left before this address may try again, or 0. */
export function minutesLocked(address: string): number {
  const entry = recent(address);
  if (!entry || entry.count < MAX_FAILURES) return 0;
  return Math.ceil((entry.last + WINDOW_MS - Date.now()) / 60_000);
}

export function recordFailure(address: string): void {
  // Stops the list growing without end if many addresses try.
  if (failures.size > 5000) failures.clear();
  failures.set(address, { count: (recent(address)?.count ?? 0) + 1, last: Date.now() });
}

export function clearFailures(address: string): void {
  failures.delete(address);
}
