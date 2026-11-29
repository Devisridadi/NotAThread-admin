import type { FormEvent } from 'react';

/**
 * Form handling for screens that are not connected to the API yet. Nothing is sent.
 * `post` keeps typed values out of the address bar if a form is submitted before the page is ready.
 */
export function previewSubmit(onValid: (data: FormData, form: HTMLFormElement) => void) {
  return {
    method: 'post' as const,
    onSubmit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      onValid(new FormData(event.currentTarget), event.currentTarget);
    },
  };
}

/** A trimmed text value from a form, or an empty string. */
export function text(data: FormData, name: string): string {
  const value = data.get(name);
  return typeof value === 'string' ? value.trim() : '';
}
