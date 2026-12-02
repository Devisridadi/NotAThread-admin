/** Server components: reviews to moderate. Only approved reviews are public (PRD 5.15). */
import { shopPaths } from '@nat/contracts/paths';
import type { AdminReview } from '@nat/contracts/reviews';
import { readAsAdmin } from '@/shared/lib/admin-server';

export type { AdminReview };

/** The latest 200, newest first. */
export async function getReviews(): Promise<AdminReview[]> {
  return (await readAsAdmin<AdminReview[]>(`${shopPaths.admin.reviews}?pageSize=200`)).data;
}
