'use client';

import { useCallback, useEffect, useState } from 'react';

/** A short confirmation such as "Status updated", read out by screen readers. */
export function useFlash(): [string | null, (message: string) => void] {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(null), 6000);
    return () => window.clearTimeout(timer);
  }, [message]);

  return [message, useCallback((next: string) => setMessage(next), [])];
}

/** Keep this mounted so the live region exists before a message arrives. */
export function Flash({ message }: { message: string | null }) {
  return (
    <p role="status" className="text-sm font-semibold text-success empty:hidden">
      {message}
    </p>
  );
}
