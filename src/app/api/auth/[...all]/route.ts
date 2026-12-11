import { toNextJsHandler } from 'better-auth/next-js';
import { getAuth } from '@/lib/auth/auth';

function withNoStoreHeaders(response: Response): Response {
  const nextHeaders = new Headers(response.headers);
  nextHeaders.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  nextHeaders.set('Pragma', 'no-cache');
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: nextHeaders,
  });
}

export async function GET(request: Request) {
  const response = await toNextJsHandler(getAuth()).GET(request);
  return withNoStoreHeaders(response);
}

export async function POST(request: Request) {
  const response = await toNextJsHandler(getAuth()).POST(request);
  return withNoStoreHeaders(response);
}
