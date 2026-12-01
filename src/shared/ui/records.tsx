import type { ReactNode } from 'react';
import { Table, Td, Th } from './table';

export interface Column<Row> {
  /** Column title. On a phone card it labels the value. */
  header: string;
  cell: (row: Row) => ReactNode;
  align?: 'right';
  /** Row buttons. The title is hidden and the buttons sit at the foot of a phone card. */
  action?: boolean;
  /** Extra classes for the table cell. */
  className?: string;
}

interface RecordsProps<Row> {
  caption: string;
  rows: Row[];
  rowKey: (row: Row) => string;
  /** The first column is the heading of each phone card. */
  columns: Column<Row>[];
  minWidth?: string;
}

/*
 * The table appears once its own box is wide enough, so it never hides row buttons off the side.
 * Chosen by the table's minimum width.
 */
const LAYOUT = {
  compact: { cards: '@lg:hidden', table: 'hidden @lg:block' },
  narrow: { cards: '@xl:hidden', table: 'hidden @xl:block' },
  medium: { cards: '@2xl:grid @2xl:grid-cols-2 @3xl:hidden', table: 'hidden @3xl:block' },
  wide: { cards: '@2xl:grid @2xl:grid-cols-2 @4xl:hidden', table: 'hidden @4xl:block' },
} as const;

function layoutFor(minWidth: string) {
  const rem = parseFloat(minWidth);
  return rem <= 30 ? LAYOUT.compact : rem <= 36 ? LAYOUT.narrow : rem <= 48 ? LAYOUT.medium : LAYOUT.wide;
}

/** Rows as a table where there is room, and as one card each on phones and narrow screens. */
export function Records<Row>({ caption, rows, rowKey, columns, minWidth = '40rem' }: RecordsProps<Row>) {
  const layout = layoutFor(minWidth);
  const [first, ...rest] = columns;
  if (!first) return null;
  const facts = rest.filter((column) => !column.action);
  const actions = rest.filter((column) => column.action);

  return (
    <div className="@container">
      <ul aria-label={caption} className={`divide-y divide-border ${layout.cards}`}>
        {rows.map((row) => (
          <li
            key={rowKey(row)}
            className="border-border p-4 text-sm @2xl:border-b @2xl:odd:border-r [&_a+p]:-mt-2 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center"
          >
            <div>{first.cell(row)}</div>
            <dl className="mt-2 flex flex-col gap-1.5">
              {facts.map((column) => (
                <div key={column.header} className="flex items-start justify-between gap-4">
                  <dt className="shrink-0 text-text-muted">{column.header}</dt>
                  <dd className="min-w-0 break-words text-right">{column.cell(row)}</dd>
                </div>
              ))}
            </dl>
            {actions.map((column) => (
              <div key={column.header} className="mt-3 flex flex-wrap gap-2 empty:hidden">
                {column.cell(row)}
              </div>
            ))}
          </li>
        ))}
      </ul>
      <div className={layout.table}>
        <Table caption={caption} minWidth={minWidth}>
          <thead>
            <tr>
              {columns.map((column) => (
                <Th key={column.header} className={column.align === 'right' ? 'text-right' : ''}>
                  {column.action ? <span className="sr-only">{column.header}</span> : column.header}
                </Th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)} className="hover:bg-surface-muted/30">
                {columns.map((column) => (
                  <Td
                    key={column.header}
                    className={`pointer-coarse:[&_a]:inline-flex pointer-coarse:[&_a]:min-h-11 pointer-coarse:[&_a]:items-center ${
                      column.align === 'right' || column.action ? 'text-right tabular-nums' : ''
                    } ${column.className ?? ''}`}
                  >
                    {column.action ? <div className="flex justify-end gap-2">{column.cell(row)}</div> : column.cell(row)}
                  </Td>
                ))}
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </div>
  );
}
