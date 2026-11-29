import type { Review } from '@nat/contracts/entities';

/*
 * SAMPLE DATA. These are invented reviews for layout only and must never be shown on the live site.
 * Replace with GET /admin/reviews once the API exists. Only approved reviews are public (PRD 5.15).
 */

export interface AdminReview extends Review {
  productName: string;
  orderRef: string;
  /** Set by the server when a rule looks broken, such as a second review for the same item. */
  flag: string | null;
  featuredOnLanding: boolean;
  featuredOnHome: boolean;
}

function review(n: number, seed: Omit<AdminReview, 'id' | 'images' | 'featuredOnLanding' | 'featuredOnHome' | 'flag'> & Partial<AdminReview>): AdminReview {
  return { id: `rev-${n}`, images: [], featuredOnLanding: false, featuredOnHome: false, flag: null, ...seed };
}

const REVIEWS: AdminReview[] = [
  review(1, {
    userDisplayName: 'Vikram R.', productId: 'prd-panda-spectacle-holder', productName: 'Panda Spectacle Holder',
    orderId: 'order-NAT-2611-0006', orderRef: 'NAT-2611-0006', rating: 5, status: 'pending', createdAt: '2026-11-27T08:00:00Z',
    body: 'Sample review text. Soft, neat stitching and it holds my glasses perfectly on the desk.',
  }),
  review(2, {
    userDisplayName: 'Lakshmi P.', productId: 'prd-biscuit-rug', productName: 'Biscuit Rug',
    orderId: 'order-NAT-2611-0005', orderRef: 'NAT-2611-0005', rating: 4, status: 'pending', createdAt: '2026-11-25T10:00:00Z',
    body: 'Sample review text. Lovely colours, a little smaller than I imagined but very well made.',
  }),
  review(3, {
    userDisplayName: 'Lakshmi P.', productId: 'prd-biscuit-rug', productName: 'Biscuit Rug',
    orderId: 'order-NAT-2611-0005', orderRef: 'NAT-2611-0005', rating: 2, status: 'pending', createdAt: '2026-11-26T10:00:00Z',
    body: 'Sample review text. Posting again because I could not see my first review.',
    flag: 'Second review for the same order item.',
  }),
  review(4, {
    userDisplayName: 'Aarav S.', productId: 'prd-couple-monogram-wedding-piece', productName: 'Couple Monogram Piece',
    orderId: 'order-NAT-2610-0003', orderRef: 'NAT-2610-0003', rating: 5, status: 'approved', createdAt: '2026-11-02T10:00:00Z',
    body: 'Sample review text. The monogram was the highlight of our wedding decor.', featuredOnLanding: true, featuredOnHome: true,
  }),
  review(5, {
    userDisplayName: 'Rahul N.', productId: 'prd-game-controller-mats', productName: 'Game Controller Mats',
    orderId: 'order-NAT-2610-0002', orderRef: 'NAT-2610-0002', rating: 4, status: 'approved', createdAt: '2026-10-25T10:00:00Z',
    body: 'Sample review text. One mat had a loose thread, but they sorted it quickly.',
  }),
  review(6, {
    userDisplayName: 'Guest', productId: 'prd-tufted-coaster-set', productName: 'Tufted Coaster Set',
    orderId: 'order-NAT-2611-0004', orderRef: 'NAT-2611-0004', rating: 1, status: 'rejected', createdAt: '2026-11-04T10:00:00Z',
    body: 'Sample review text. Never received it.', flag: 'The order was cancelled, so it was never delivered.',
  }),
  review(7, {
    userDisplayName: 'Meera R.', productId: 'prd-panda-spectacle-holder', productName: 'Panda Spectacle Holder',
    orderId: 'order-NAT-2611-0006', orderRef: 'NAT-2611-0006', rating: 5, status: 'hidden', createdAt: '2026-11-16T10:00:00Z',
    body: 'Sample review text. Mentions a phone number, so it was hidden.',
  }),
];

export async function getReviews(): Promise<AdminReview[]> {
  return [...REVIEWS].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getReviewCounts(): Promise<{ pending: number }> {
  return { pending: REVIEWS.filter((item) => item.status === 'pending').length };
}

/** Approved reviews that may be picked for the landing or home page. */
export async function getApprovedReviewChoices(): Promise<{ value: string; label: string }[]> {
  return REVIEWS.filter((item) => item.status === 'approved').map((item) => ({
    value: item.id,
    label: `${item.userDisplayName} on ${item.productName} (${item.rating}★)`,
  }));
}
