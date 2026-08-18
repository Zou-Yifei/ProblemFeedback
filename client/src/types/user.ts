export type UserRole = 'admin' | 'leader' | 'employee';

export interface User {
  id: number;
  username: string;
  role: UserRole;
  displayName?: string | null;
  department?: string | null;
  createdAt?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
}