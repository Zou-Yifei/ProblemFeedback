import api from './request';
import type { LoginRequest, LoginResponse, User } from '@/types/user';

export const authApi = {
  login: async (data: LoginRequest): Promise<LoginResponse> => {
    const res = await api.post('/auth/login', data);
    return res.data;
  },

  getMe: async (): Promise<User> => {
    const res = await api.get('/auth/me');
    return res.data;
  },

  initUsers: async (): Promise<{ message: string; users: string[] }> => {
    const res = await api.post('/auth/init');
    return res.data;
  },

  getUsers: async (): Promise<User[]> => {
    const res = await api.get('/auth/users');
    return res.data;
  },

  updateRole: async (id: number, role: string): Promise<User> => {
    const res = await api.put(`/auth/users/${id}/role`, { role });
    return res.data;
  },

  createUser: async (data: { username: string; password: string; role?: string }): Promise<User> => {
    const res = await api.post('/auth/users', data);
    return res.data;
  },

  deleteUser: async (id: number): Promise<void> => {
    await api.delete(`/auth/users/${id}`);
  },
};