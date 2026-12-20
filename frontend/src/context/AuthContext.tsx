import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import api, { TOKEN_STORAGE_KEY } from '../services/api';
import type { User } from '../types';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  role: 'patient' | 'doctor';
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (values: LoginPayload) => Promise<User>;
  register: (values: RegisterPayload) => Promise<User>;
  refreshUser: () => Promise<User | null>;
  updateUser: (value: Partial<User>) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setUser(null);
      return null;
    }
    try {
      const { data } = await api.get<{ user: User }>('/auth/me');
      setUser(data.user);
      return data.user;
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 401 || status === 403) {
        clearSession();
      }
      return null;
    }
  }, [clearSession]);

  useEffect(() => {
    if (localStorage.getItem(TOKEN_STORAGE_KEY)) {
      refreshUser().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => clearSession();
    window.addEventListener('medibook:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('medibook:unauthorized', handleUnauthorized);
  }, [clearSession]);

  const login = async (values: LoginPayload): Promise<User> => {
    const { data } = await api.post<{ token: string; user: User }>('/auth/login', values);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    queryClient.clear();
    setUser(data.user);
    return data.user;
  };

  const register = async (values: RegisterPayload): Promise<User> => {
    const { data } = await api.post<{ token: string; user: User }>('/auth/register', values);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    queryClient.clear();
    setUser(data.user);
    return data.user;
  };

  const updateUser = useCallback((value: Partial<User>) => {
    setUser((current) => (current ? { ...current, ...value } : current));
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, refreshUser, updateUser, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
