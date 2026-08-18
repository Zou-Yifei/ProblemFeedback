import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User, AuthState } from '@/types/user';
import { authApi } from '@/api/auth';
import { setAuthToken, storage } from '@/api/request';

interface AuthContextType extends AuthState {
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AuthState>(() => {
    const token = storage.get('token');
    const userStr = storage.get('user');
    if (token) {
      setAuthToken(token);
    }
    return {
      token,
      user: userStr ? JSON.parse(userStr) : null,
      isAuthenticated: !!token,
    };
  });

  useEffect(() => {
    if (state.token) {
      setAuthToken(state.token);
    } else {
      setAuthToken(null);
    }
  }, [state.token]);

  const login = useCallback(async (username: string, password: string) => {
    const res = await authApi.login({ username, password });
    setAuthToken(res.token);
    storage.set('user', JSON.stringify(res.user));
    setState({ token: res.token, user: res.user, isAuthenticated: true });
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    storage.remove('user');
    setState({ token: null, user: null, isAuthenticated: false });
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};