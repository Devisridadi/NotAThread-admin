'use client';

import { Mail } from 'lucide-react';
import { useState } from 'react';
import { formatDateTime, formatPhone, nowIso } from '@/shared/lib/format';
import { previewSubmit, text } from '@/shared/lib/preview-submit';
import { buttonClass } from '@/shared/ui/button-styles';
import { EmptyState } from '@/shared/ui/empty-state';
import { FilterTabs } from '@/shared/ui/filter-tabs';
import { Flash, useFlash } from '@/shared/ui/flash';
import { TextAreaField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { StatusBadge, type BadgeTone } from '@/shared/ui/status-badge';
import { Timeline } from '@/shared/ui/timeline';
import type { Enquiry } from '../services/content.service';

const STATUS: Record<Enquiry['status'], { label: string; tone: BadgeTone }> = {
  new: { label: 'New', tone: 'info' },
  replied: { label: 'Replied', tone: 'success' },
  closed: { label: 'Closed', tone: 'neutral' },
};

export function EnquiryInbox({ enquiries: initial }: { enquiries: Enquiry[] }) {
  const [enquiries, setEnquiries] = useState(initial);
  const [tab, setTab] = useState<'open' | Enquiry['status'] | 'all'>('open');
  const [selected, setSelected] = useState<string | null>(initial.find((item) => item.status === 'new')?.id ?? null);
  const [flash, showFlash] = useFlash();

  const visible = enquiries.filter((item) => tab === 'all' || (tab === 'open' ? item.status !== 'closed' : item.status === tab));
  const current = enquiries.find((item) => item.id === selected) ?? null;
  const patch = (id: string, change: Partial<Enquiry>) =>
    setEnquiries((list) => list.map((item) => (item.id === id ? { ...item, ...change } : item)));

  return (
    <div className="flex flex-col gap-4">
      <FilterTabs
        label="Enquiry status"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'open', label: 'Open', count: enquiries.filter((item) => item.status !== 'closed').length },
          { value: 'new', label: 'New', count: enquiries.filter((item) => item.status === 'new').length },
          { value: 'replied', label: 'Replied' },
          { value: 'closed', label: 'Closed' },
          { value: 'all', label: 'All', count: enquiries.length },
        ]}
      />
      <Flash message={flash} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel flush>
          {visible.length === 0 ? (
            <EmptyState title="No enquiries here" />
          ) : (
            <ul className="divide-y divide-border">
              {visible.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-current={item.id === selected ? 'true' : undefined}
                    onClick={() => setSelected(item.id)}
                    className={`block w-full px-5 py-3 text-left hover:bg-surface-muted/40 ${item.id === selected ? 'bg-surface-muted/60' : ''}`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className={`truncate ${item.status === 'new' ? 'font-semibold' : ''}`}>{item.subject}</span>
                      <StatusBadge tone={STATUS[item.status].tone}>{STATUS[item.status].label}</StatusBadge>
                    </span>
                    <span className="mt-0.5 block text-xs text-text-muted">
                      {item.name} · {formatDateTime(item.createdAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {current ? (
          <Panel title={current.subject} actions={<StatusBadge tone={STATUS[current.status].tone}>{STATUS[current.status].label}</StatusBadge>}>
            <p className="text-sm text-text-muted">
              From <span className="font-semibold text-text">{current.name}</span> · <span className="break-all">{current.email}</span>
              {current.phoneE164 && ` · ${formatPhone(current.phoneE164)}`}
            </p>
            <p className="text-xs text-text-muted">{formatDateTime(current.createdAt)}</p>
            <p className="mt-4 whitespace-pre-line rounded-xl bg-surface-muted/50 p-4">{current.message}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={`mailto:${current.email}?subject=${encodeURIComponent(`Re: ${current.subject}`)}`}
                className={buttonClass('primary')}
              >
                <Mail aria-hidden className="size-4" />
                Reply by email
              </a>
              {current.status !== 'replied' && (
                <button
                  type="button"
                  className={buttonClass('secondary')}
                  onClick={() => {
                    patch(current.id, { status: 'replied' });
                    showFlash('Marked as replied');
                  }}
                >
                  Mark replied
                </button>
              )}
              {current.status !== 'closed' ? (
                <button
                  type="button"
                  className={buttonClass('secondary')}
                  onClick={() => {
                    patch(current.id, { status: 'closed' });
                    showFlash('Enquiry closed');
                  }}
                >
                  Close
                </button>
              ) : (
                <button
                  type="button"
                  className={buttonClass('secondary')}
                  onClick={() => {
                    patch(current.id, { status: 'new' });
                    showFlash('Enquiry reopened');
                  }}
                >
                  Reopen
                </button>
              )}
            </div>
            <h3 className="mt-6 font-sans text-sm font-semibold">Internal notes</h3>
            <form
              {...previewSubmit((data, form) => {
                const body = text(data, 'note');
                if (!body) return;
                patch(current.id, { notes: [...current.notes, { id: `n-${Date.now()}`, at: nowIso(), body }] });
                form.reset();
                showFlash('Note added');
              })}
              className="mt-2 flex flex-col gap-3"
            >
              <TextAreaField label="New note" name="note" required rows={2} />
              <div>
                <button type="submit" className={buttonClass('secondary')}>
                  Add note
                </button>
              </div>
            </form>
            <div className="mt-4">
              <Timeline empty="No notes yet." entries={current.notes.map((note) => ({ ...note, title: note.body, by: 'Admin' }))} />
            </div>
          </Panel>
        ) : (
          <Panel>
            <EmptyState title="Choose an enquiry to read it" />
          </Panel>
        )}
      </div>
    </div>
  );
}
