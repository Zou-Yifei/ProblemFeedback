import axios from 'axios';
import type { Issue, IssueFormData, IssueListResponse, IssueQueryParams } from '@/types/issue';

export const memoryStore: Record<string, string> = {};

export const storage = (() => {
  const mem = memoryStore;
  try {
    localStorage.setItem('__t__', '1');
    localStorage.removeItem('__t__');
    return {
      get: (k: string) => localStorage.getItem(k),
      set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { mem[k] = v; } },
      remove: (k: string) => { try { localStorage.removeItem(k); } catch { delete mem[k]; } },
    };
  } catch {
    try {
      sessionStorage.setItem('__t__', '1');
      sessionStorage.removeItem('__t__');
      return {
        get: (k: string) => sessionStorage.getItem(k),
        set: (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { mem[k] = v; } },
        remove: (k: string) => { try { sessionStorage.removeItem(k); } catch { delete mem[k]; } },
      };
    } catch {
      return {
        get: (k: string) => mem[k] ?? null,
        set: (k: string, v: string) => { mem[k] = v; },
        remove: (k: string) => { delete mem[k]; },
      };
    }
  }
})();

const api = axios.create({
  baseURL: '/pf/api',
  timeout: 15000,
});

export let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
  if (token) {
    storage.set('token', token);
  } else {
    storage.remove('token');
  }
}

api.interceptors.request.use((config) => {
  const token = inMemoryToken || storage.get('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.endsWith('/auth/login')) {
      setAuthToken(null);
      storage.remove('user');
      try {
        if (window.top && window.top !== window.self) {
          window.top.location.href = '/pf/login';
        } else {
          window.location.href = '/pf/login';
        }
      } catch {
        window.location.href = '/pf/login';
      }
    }
    return Promise.reject(error);
  }
);

export const issueApi = {
  create: async (data: IssueFormData, files?: File[]): Promise<Issue> => {
    if (files && files.length > 0) {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined) formData.append(key, value);
      });
      files.forEach((file) => formData.append('attachments', file));
      const res = await api.post('/issues', formData);
      return res.data;
    }
    const res = await api.post('/issues', data);
    return res.data;
  },

  getList: async (params?: IssueQueryParams): Promise<IssueListResponse> => {
    const res = await api.get('/issues', { params });
    return res.data;
  },

  getById: async (id: number): Promise<Issue> => {
    const res = await api.get(`/issues/${id}`);
    return res.data;
  },

  update: async (id: number, data: Partial<IssueFormData & { status?: string }>): Promise<Issue> => {
    const res = await api.put(`/issues/${id}`, data);
    return res.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/issues/${id}`);
  },
};

export default api;