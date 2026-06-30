const BASE_URL = ''; // Since we configured Vite proxy, relative requests will map to port 8000

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: any;
  headers?: Record<string, string>;
}

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
}

export async function request(path: string, options: RequestOptions = {}) {
  const method = options.method || 'GET';
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');

  const headers: Record<string, string> = {
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const isFormData = options.body instanceof FormData;
  
  if (options.body && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: isFormData ? options.body : (options.body ? JSON.stringify(options.body) : undefined),
  });

  if (!response.ok) {
    let errorDetail = 'An unexpected error occurred';
    try {
      const errorJson = await response.json();
      errorDetail = errorJson.detail || errorDetail;
    } catch {
      // JSON parsing failed, keep default message
    }
    throw new ApiError(response.status, errorDetail);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export const api = {
  get: (path: string, headers?: Record<string, string>) => request(path, { method: 'GET', headers }),
  post: (path: string, body: any, headers?: Record<string, string>) => request(path, { method: 'POST', body, headers }),
  put: (path: string, body: any, headers?: Record<string, string>) => request(path, { method: 'PUT', body, headers }),
  delete: (path: string, headers?: Record<string, string>) => request(path, { method: 'DELETE', headers }),
};
