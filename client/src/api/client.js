const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export class ApiRequestError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function toError(status, body) {
  const message = body?.error?.message ?? `Request failed (${status || 'network error'})`;
  const details = body?.error?.details;
  const detailText = Array.isArray(details) ? `: ${details.map((d) => `${d.field} ${d.message}`).join(', ')}` : '';
  return new ApiRequestError(message + detailText, status, details);
}

async function request(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiRequestError('Cannot reach the API server', 0);
  }
  if (response.status === 204) return null;
  const json = await response.json().catch(() => null);
  if (!response.ok) throw toError(response.status, json);
  return json;
}

/** Multipart upload via XHR, because fetch() has no upload-progress events. */
function uploadModel(file, onProgress) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('model', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE_URL}/api/models`);
    xhr.responseType = 'json';
    xhr.upload.onprogress = (event) => event.lengthComputable && onProgress?.(event.loaded / event.total);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve(xhr.response) : reject(toError(xhr.status, xhr.response)));
    xhr.onerror = () => reject(new ApiRequestError('Cannot reach the API server', 0));
    xhr.send(form);
  });
}

export const api = {
  health: () => request('/api/health'),
  uploadModel,
  listModels: () => request('/api/models'),
  listSettings: ({ page = 1, limit = 20 } = {}) => request(`/api/settings?page=${page}&limit=${limit}`),
  getLatestSettings: () => request('/api/settings/latest'),
  getSettings: (id) => request(`/api/settings/${id}`),
  saveSettings: (payload) => request('/api/settings', { method: 'POST', body: payload }),
  updateSettings: (id, payload) => request(`/api/settings/${id}`, { method: 'PUT', body: payload }),
  deleteSettings: (id) => request(`/api/settings/${id}`, { method: 'DELETE' }),
};
