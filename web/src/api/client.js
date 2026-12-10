// ──────────────────────────────────────────────────────────────────────────
// API BASE URL — change this ONE line when you change hosts. No trailing "/".
// Examples:
//   'http://localhost:4000/api'    → local API during development
//   '/happy_couples/api'           → Alwaysdata (API under the /happy_couples path)
//   'https://api.example.com/api'  → API on its own domain
//   '/api'                         → same origin (behind a reverse proxy)
// ──────────────────────────────────────────────────────────────────────────
export const API_BASE = '/happy_couples/api';

export class ApiError extends Error {
  constructor(message, status, code, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function raw(path, { method = 'GET', body, headers = {} } = {}) {
  const opts = { method, credentials: 'include', headers: { ...headers } };
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(API_BASE + path, opts);
  if (res.status === 204) return null;
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) {
    throw new ApiError(data?.error?.message || 'حدث خطأ، حاول مرة أخرى', res.status, data?.error?.code, data?.error?.details);
  }
  return data;
}

export async function request(path, options = {}) {
  try {
    return await raw(path, options);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (!options.method || options.method === 'GET') {
      try {
        return await raw(path, options);
      } catch (err2) {
        if (err2 instanceof ApiError) throw err2;
        throw new ApiError('حدث خطأ، حاول مرة أخرى', 0, 'NETWORK');
      }
    }
    throw new ApiError('حدث خطأ، حاول مرة أخرى', 0, 'NETWORK');
  }
}

export const get = (path, headers) => request(path, { headers });
export const post = (path, body, headers) => request(path, { method: 'POST', body, headers });
export const put = (path, body, headers) => request(path, { method: 'PUT', body, headers });
export const patch = (path, body) => request(path, { method: 'PATCH', body });
export const del = (path, headers) => request(path, { method: 'DELETE', headers });
