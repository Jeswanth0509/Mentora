export class ApiError extends Error {
  code: string
  status: number
  constructor(message: string, code: string, status: number) {
    super(message)
    this.code = code
    this.status = status
  }
}

export const UNREACHABLE =
  "Can't reach the MENTORA server. It may still be starting up, so wait a few seconds and try again. If you run MENTORA yourself, make sure the server is running (npm run dev)."
export const TIMED_OUT = 'This is taking longer than expected. The AI may be busy, so please try again in a moment.'

async function parse<T>(res: Response): Promise<T> {
  let body: unknown = null
  try {
    body = await res.json()
  } catch {
    // non-JSON response (for example a proxy error page)
  }
  const b = body as { data?: T; error?: { code: string; message: string } } | null
  if (!res.ok || !b || b.data === undefined) {
    if (b?.error) throw new ApiError(b.error.message, b.error.code, res.status)
    throw new ApiError(res.status >= 500 ? UNREACHABLE : 'The server sent an unexpected response.', 'BAD_RESPONSE', res.status)
  }
  return b.data
}

export async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(url, init)
  } catch (err) {
    // AbortSignal.timeout() rejects with a TimeoutError; that is a slow response, not a missing server.
    if (err instanceof DOMException && (err.name === 'TimeoutError' || err.name === 'AbortError')) throw new ApiError(TIMED_OUT, 'TIMEOUT', 0)
    throw new ApiError(UNREACHABLE, 'NETWORK', 0)
  }
  return parse<T>(res)
}

