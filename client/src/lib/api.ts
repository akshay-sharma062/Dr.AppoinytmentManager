const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export class ApiError extends Error {
  public status: number;
  public code: string;

  constructor(status: number, message: string, code = 'API_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiError(503, 'Unable to reach the API server. Please try again.', 'NETWORK_ERROR');
  }

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    const message =
      json?.error?.message || json?.message || `Request failed with status ${res.status}`;
    const code = json?.error?.code || 'API_ERROR';
    throw new ApiError(res.status, message, code);
  }

  return json.data as T;
}

