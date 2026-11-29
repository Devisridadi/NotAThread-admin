'use client';

import type { ReviewStatus } from '@nat/contracts/enums';
import { AlertTriangle, CircleCheck, EyeOff, Hourglass, Star, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { formatDate, plural } from '@/shared/lib/format';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { EmptyState } from '@/shared/ui/empty-state';
import { Flash, useFlash } from '@/shared/ui/flash';
import { CheckboxField } from '@/shared/ui/form-field';
import { ListCard } from '@/shared/ui/list-card';
import { Panel } from '@/shared/ui/panel';
import { StageCards } from '@/shared/ui/stage-cards';
import { StatusBadge, type BadgeTone } from '@/shared/ui/status-badge';
import type { AdminReview } from '../services/reviews.service';

const STATUS: Record<ReviewStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: 'Waiting', tone: 'warning' },
  approved: { label: 'Public', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  hidden: { label: 'Hidden', tone: 'neutral' },
};

const CARD: Record<ReviewStatus, { icon: typeof Star; hint: string }> = {
  pending: { icon: Hourglass, hint: 'Approve or reject' },
  approved: { icon: CircleCheck, hint: 'Customers can read these' },
  rejected: { icon: XCircle, hint: 'Never published' },
  hidden: { icon: EyeOff, hint: 'Taken off the site' },
};

type Sort = 'newest' | 'lowest' | 'highest';

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`} role="img">
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          aria-hidden
          className={`size-4 ${value <= rating ? 'fill-accent text-accent' : 'text-border'}`}
        />
      ))}
    </span>
  );
}

export function ReviewModeration({ reviews: initial }: { reviews: AdminReview[] }) {
  const [reviews, setReviews] = useState(initial);
  const [tab, setTab] = useState<ReviewStatus>('pending');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('newest');
  const [flash, showFlash] = useFlash();

  const patch = (id: string, change: Partial<AdminReview>) =>
    setReviews((list) => list.map((item) => (item.id === id ? { ...item, ...change } : item)));
  const setStatus = (review: AdminReview, status: ReviewStatus, message: string) => {
    patch(review.id, {
      status,
      ...(status === 'approved' ? {} : { featuredOnLanding: false, featuredOnHome: false }),
    });
    showFlash(message);
  };
  const count = (status: ReviewStatus) => reviews.filter((item) => item.status === status).length;
  const visible = reviews
    .filter((item) => {
      if (item.status !== tab) return false;
      const q = query.trim().toLowerCase();
      return !q || `${item.body} ${item.userDisplayName} ${item.productName} ${item.orderRef}`.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sort === 'lowest') return a.rating - b.rating;
      if (sort === 'highest') return b.rating - a.rating;
      return b.createdAt.localeCompare(a.createdAt);
    });
  const approved = reviews.filter((item) => item.status === 'approved');
  const average = approved.length ? approved.reduce((sum, item) => sum + item.rating, 0) / approved.length : null;

  return (
    <div className="flex flex-col gap-6">
      <StageCards<ReviewStatus>
        label="Show reviews by status"
        value={tab}
        onChange={setTab}
        options={(Object.keys(STATUS) as ReviewStatus[]).map((value) => ({
          value,
          label: STATUS[value].label,
          hint: CARD[value].hint,
          icon: CARD[value].icon,
          count: count(value),
          alert: value === 'pending' && count(value) > 0,
        }))}
      />
      <Flash message={flash} />
      <ListCard
        label="Reviews"
        search={{ label: 'Search reviews', value: query, onChange: setQuery, placeholder: 'Words, name, product or order' }}
        sort={{
          value: sort,
          onChange: setSort,
          options: [
            { value: 'newest', label: 'Newest first' },
            { value: 'lowest', label: 'Lowest rating' },
            { value: 'highest', label: 'Highest rating' },
          ],
        }}
        summary={
          <>
            Showing <strong className="text-text">{plural(visible.length, 'review')}</strong>
            {average !== null && ` · public reviews average ${average.toFixed(1)} of 5`}
          </>
        }
        onClear={query ? () => setQuery('') : undefined}
      >
      {visible.length === 0 ? (
          <EmptyState title={query ? 'No reviews match' : tab === 'pending' ? 'No reviews waiting' : 'Nothing here'}>
            {tab === 'pending' && !query ? 'New reviews appear here after a customer receives their order.' : undefined}
          </EmptyState>
      ) : (
        <ul className="grid gap-4 p-4 sm:p-5 lg:grid-cols-2 2xl:grid-cols-3">
          {visible.map((review) => (
            <li key={review.id}>
              <Panel className="h-full">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Stars rating={review.rating} />
                  <StatusBadge tone={STATUS[review.status].tone}>{STATUS[review.status].label}</StatusBadge>
                </div>
                <p className="mt-3 whitespace-pre-line">{review.body}</p>
                <p className="mt-3 text-sm text-text-muted">
                  {review.userDisplayName} on <span className="font-semibold text-text">{review.productName}</span> ·{' '}
                  {formatDate(review.createdAt)} ·{' '}
                  <Link href={routes.order(review.orderRef)} className="text-brand underline">
                    order {review.orderRef}
                  </Link>
                </p>
                {review.images.length > 0 && <p className="mt-1 text-sm">{review.images.length} photos attached</p>}
                {review.flag && (
                  <p className="mt-3 flex items-start gap-2 rounded-xl bg-warning/10 p-3 text-sm text-warning">
                    <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
                    {review.flag}
                  </p>
                )}

                {review.status === 'approved' && (
                  <fieldset className="mt-4 border-t border-border pt-3">
                    <legend className="sr-only">Where to feature this review</legend>
                    <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2">
                      <CheckboxField
                        label="Feature on the landing page"
                        checked={review.featuredOnLanding}
                        onChange={(event) => {
                          patch(review.id, { featuredOnLanding: event.target.checked });
                          showFlash(event.target.checked ? 'Added to the landing page' : 'Removed from the landing page');
                        }}
                      />
                      <CheckboxField
                        label="Feature on the customer home page"
                        checked={review.featuredOnHome}
                        onChange={(event) => {
                          patch(review.id, { featuredOnHome: event.target.checked });
                          showFlash(event.target.checked ? 'Added to the home page' : 'Removed from the home page');
                        }}
                      />
                    </div>
                  </fieldset>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {review.status !== 'approved' && (
                    <button type="button" className={buttonClass('primary')} onClick={() => setStatus(review, 'approved', 'Review is now public')}>
                      Approve
                    </button>
                  )}
                  {review.status === 'pending' && (
                    <ConfirmDialog
                      trigger="Reject"
                      triggerVariant="danger"
                      danger
                      requireReason
                      title="Reject this review?"
                      description="It will never be public. The reason is kept in the audit log, not shown to the customer."
                      confirmLabel="Reject review"
                      onConfirm={() => setStatus(review, 'rejected', 'Review rejected')}
                    />
                  )}
                  {review.status === 'approved' && (
                    <ConfirmDialog
                      trigger="Hide"
                      requireReason
                      title="Hide this review?"
                      description="It disappears from the site and from any featured spot. You can approve it again later."
                      confirmLabel="Hide review"
                      onConfirm={() => setStatus(review, 'hidden', 'Review hidden')}
                    />
                  )}
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      )}
      </ListCard>
    </div>
  );
}
