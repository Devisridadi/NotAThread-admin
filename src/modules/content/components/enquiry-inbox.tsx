'use client';

import { shopPaths } from '@nat/contracts/paths';
import { ArrowLeft, CircleCheck, Inbox, Layers, Mail, MailPlus, Reply } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { adminRequest, problemsOf } from '@/shared/lib/admin-client';
import { formatDateTime, formatPhone, plural } from '@/shared/lib/format';
import { text } from '@/shared/lib/form-text';
import { buttonClass } from '@/shared/ui/button-styles';
import { EmptyState } from '@/shared/ui/empty-state';
import { Flash, useFlash } from '@/shared/ui/flash';
import { TextAreaField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { SearchBox } from '@/shared/ui/search-box';
import { StageCards } from '@/shared/ui/stage-cards';
import { StatusBadge, type BadgeTone } from '@/shared/ui/status-badge';
import { Timeline } from '@/shared/ui/timeline';
import type { Enquiry } from '@nat/contracts/content/site';

const STATUS: Record<Enquiry['status'], { label: string; tone: BadgeTone }> = {
  new: { label: 'New', tone: 'info' },
  replied: { label: 'Replied', tone: 'success' },
  closed: { label: 'Closed', tone: 'neutral' },
};

export function EnquiryInbox({ enquiries: initial }: { enquiries: Enquiry[] }) {
  const [enquiries, setEnquiries] = useState(initial);
  const [tab, setTab] = useState<'open' | Enquiry['status'] | 'all'>('open');
  const [selected, setSelected] = useState<string | null>(initial.find((item) => item.status === 'new')?.id ?? null);
  /** Phones show either the list or one message. Wider screens show both. */
  const [reading, setReading] = useState(false);
  const [query, setQuery] = useState('');
  const [flash, showFlash] = useFlash();

  const inTab = (item: Enquiry, key: typeof tab) =>
    key === 'all' || (key === 'open' ? item.status !== 'closed' : item.status === key);
  const count = (key: typeof tab) => enquiries.filter((item) => inTab(item, key)).length;
  const visible = enquiries.filter((item) => {
    if (!inTab(item, tab)) return false;
    const q = query.trim().toLowerCase();
    return !q || `${item.subject} ${item.name} ${item.email} ${item.message}`.toLowerCase().includes(q);
  });
  const current = enquiries.find((item) => item.id === selected) ?? null;
  const router = useRouter();
  const [problems, setProblems] = useState<string[]>([]);

  /** Saves on the server; the message shown is the one it answers with. */
  const act = async (call: () => Promise<Enquiry>, done: string): Promise<boolean> => {
    setProblems([]);
    try {
      const saved = await call();
      setEnquiries((list) => list.map((item) => (item.id === saved.id ? saved : item)));
      showFlash(done);
      router.refresh();
      return true;
    } catch (error) {
      setProblems(problemsOf(error));
      return false;
    }
  };
  const setStatus = (id: string, status: Enquiry['status'], done: string) =>
    void act(() => adminRequest<Enquiry>(shopPaths.admin.enquiry(id), { method: 'PATCH', body: { status } }), done);

  return (
    <div className="flex flex-col gap-6">
      <StageCards<typeof tab>
        label="Show enquiries"
        value={tab}
        onChange={(next) => {
          setTab(next);
          setReading(false);
        }}
        options={[
          { value: 'open', label: 'Open', hint: 'Not closed yet', icon: Inbox, count: count('open') },
          { value: 'new', label: 'New', hint: 'Waiting for a reply', icon: MailPlus, count: count('new'), alert: count('new') > 0 },
          { value: 'replied', label: 'Replied', hint: 'You have answered', icon: Reply, count: count('replied') },
          { value: 'closed', label: 'Closed', hint: 'Finished', icon: CircleCheck, count: count('closed') },
          { value: 'all', label: 'All', hint: 'Every message', icon: Layers, count: enquiries.length },
        ]}
      />
      <Flash message={flash} />
      {problems.length > 0 && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
          {problems.join(' ')}
        </p>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel flush className={reading ? 'hidden lg:block' : ''}>
          <div className="border-b border-border p-4">
            <SearchBox label="Search enquiries" value={query} onChange={setQuery} placeholder="Subject, name or words" />
            <p className="mt-2 text-sm text-text-muted" aria-live="polite">
              {plural(visible.length, 'message')}
            </p>
          </div>
          {visible.length === 0 ? (
            <EmptyState title="No enquiries here" />
          ) : (
            <ul className="divide-y divide-border">
              {visible.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-current={item.id === selected ? 'true' : undefined}
                    onClick={() => {
                      setSelected(item.id);
                      setReading(true);
                    }}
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

        <div className={`min-w-0 flex-col gap-3 ${reading ? 'flex' : 'hidden lg:flex'}`}>
        {reading && (
          <button type="button" className={buttonClass('quiet', 'self-start lg:hidden')} onClick={() => setReading(false)}>
            <ArrowLeft aria-hidden className="size-4" />
            All enquiries
          </button>
        )}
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
                  onClick={() => setStatus(current.id, 'replied', 'Marked as replied')}
                >
                  Mark replied
                </button>
              )}
              {current.status !== 'closed' ? (
                <button
                  type="button"
                  className={buttonClass('secondary')}
                  onClick={() => setStatus(current.id, 'closed', 'Enquiry closed')}
                >
                  Close
                </button>
              ) : (
                <button
                  type="button"
                  className={buttonClass('secondary')}
                  onClick={() => setStatus(current.id, 'new', 'Enquiry reopened')}
                >
                  Reopen
                </button>
              )}
            </div>
            <h3 className="mt-6 font-sans text-sm font-semibold">Internal notes</h3>
            <form
              key={current.id}
              method="post"
              onSubmit={(event: FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                const form = event.currentTarget;
                const body = text(new FormData(form), 'note');
                if (!body) return;
                void act(() => adminRequest<Enquiry>(shopPaths.admin.enquiryNotes(current.id), { method: 'POST', body: { body } }), 'Note added').then((ok) => ok && form.reset());
              }}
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
    </div>
  );
}
