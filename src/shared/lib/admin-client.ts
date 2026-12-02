/**
 * Calls to the API from the admin's browser. They go to this app's own `/api/v1`, which is passed on to
 * the backend, with the admin session cookie and, for changes, the CSRF token (ARCHITECTURE.md 0.8).
 */
import { API_PREFIX, apiPaths, CSRF_COOKIES, CSRF_HEADER, type CsrfTokenResponse } from '@nat/contracts/auth';
import type { SuccessEnvelope } from '@nat/contracts/envelope';
import type { ErrorCode, ErrorEnvelope } from '@nat/contracts/errors';
import { shopPaths } from '@nat/contracts/paths';
import type { FileStatus, PresignResponse } from '@nat/contracts/files';

export const UNREACHABLE = 'We cannot reach the server right now. Please try again in a moment.';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    /** `UNAVAILABLE` means no usable answer came back. */
    readonly code: ErrorCode | 'UNAVAILABLE',
    message: string,
    readonly details: { field: string; issue: string }[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface Request {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: object;
  /** Extra headers, such as `Idempotency-Key`. */
  headers?: Record<string, string>;
}

function cookie(name: string): string | null {
  const found = document.cookie.split('; ').find((item) => item.startsWith(`${name}=`));
  return found ? decodeURIComponent(found.slice(name.length + 1)) : null;
}

async function send<T>(path: string, { method = 'GET', body, headers }: Request, token: string | null): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_PREFIX}${path}`, {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        ...headers,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { [CSRF_HEADER]: token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'UNAVAILABLE', UNREACHABLE);
  }
  if (response.status === 204) return undefined as T;
  const payload = (await response.json().catch(() => null)) as Partial<SuccessEnvelope<T> & ErrorEnvelope> | null;
  if (response.ok && payload && 'data' in payload) return payload.data as T;
  const error = payload?.error;
  if (!error) throw new ApiError(response.status, 'UNAVAILABLE', UNREACHABLE);
  throw new ApiError(response.status, error.code, error.message, error.details);
}

const newToken = async () => (await send<CsrfTokenResponse>(apiPaths.adminAuth.csrf, {}, null)).csrfToken;

export async function adminRequest<T>(path: string, request: Request = {}): Promise<T> {
  if (!request.method || request.method === 'GET') return send<T>(path, request, null);
  const kept = cookie(CSRF_COOKIES.admin);
  const token = kept ?? (await newToken());
  try {
    return await send<T>(path, request, token);
  } catch (error) {
    // An out-of-date token is refused before anything happens, so one new try is safe.
    if (!(error instanceof ApiError && error.code === 'CSRF_INVALID' && kept)) throw error;
    return send<T>(path, request, await newToken());
  }
}

/** The message to show for a failed call, with each field's problem when the server named them. */
export function problemsOf(error: unknown): string[] {
  if (!(error instanceof ApiError)) return ['Something went wrong. Please try again.'];
  const named = error.details.filter((detail) => detail.issue.includes(' ') || detail.issue.length > 20).map((detail) => detail.issue);
  return [error.message, ...named];
}

export interface UploadedPicture {
  fileId: string;
  url: string;
}

const POLL_MS = 800;
const POLL_TRIES = 40;

/**
 * Sends one picture straight to storage: asks for a signed address, sends the file there, confirms, then
 * waits until the server has checked and resized it. The file never passes through the API.
 */
export async function uploadPicture(file: File, purpose: 'product' | 'collection' | 'content'): Promise<UploadedPicture> {
  const asked = await adminRequest<PresignResponse>(shopPaths.admin.files.presign, {
    method: 'POST',
    body: { purpose, mimeType: file.type, sizeBytes: file.size },
  });
  let sent: Response;
  try {
    sent = await fetch(asked.uploadUrl, { method: asked.method, headers: asked.headers, body: file });
  } catch {
    throw new ApiError(0, 'UNAVAILABLE', 'The picture could not be sent. Please try again.');
  }
  if (!sent.ok) throw new ApiError(sent.status, 'UPLOAD_REJECTED', 'The picture could not be sent. Please try again.');
  let status = await adminRequest<FileStatus>(shopPaths.admin.files.confirm(asked.fileId), { method: 'POST' });
  for (let attempt = 0; status.status === 'pending' && attempt < POLL_TRIES; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    status = await adminRequest<FileStatus>(shopPaths.admin.files.status(asked.fileId));
  }
  if (status.status === 'rejected') {
    throw new ApiError(422, 'UPLOAD_REJECTED', `${file.name} is not a usable JPG, PNG or WebP picture.`);
  }
  if (status.status !== 'ready' || !status.url) {
    throw new ApiError(0, 'UNAVAILABLE', 'The picture is still being prepared. Check that the background worker is running, then try again.');
  }
  return { fileId: asked.fileId, url: status.thumbUrl ?? status.url };
}
