import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import Cookies from 'js-cookie';
import api, { handleApiError } from '@/lib/api';

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  provider: 'LOCAL' | 'GOOGLE';
  isVerified: boolean;
  createdAt: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  fetchUser: () => Promise<void>;
  updateProfile: (data: { name?: string; avatar?: string }) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  clearError: () => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: true, // Start as true to prevent redirect flash
      error: null,

      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const response = await api.post('/auth/login', { email, password });
          const { user, tokens } = response.data.data;

          Cookies.set('accessToken', tokens.accessToken, { expires: 7 });
          Cookies.set('refreshToken', tokens.refreshToken, { expires: 30 });

          set({ user, isAuthenticated: true, isLoading: false });
        } catch (error: any) {
          const message = handleApiError(error);
          set({ error: message, isLoading: false });
          throw new Error(message);
        }
      },

      register: async (email: string, password: string, name: string) => {
        set({ isLoading: true, error: null });
        try {
          const response = await api.post('/auth/register', { email, password, name });
          const { user, tokens } = response.data.data;

          Cookies.set('accessToken', tokens.accessToken, { expires: 7 });
          Cookies.set('refreshToken', tokens.refreshToken, { expires: 30 });

          set({ user, isAuthenticated: true, isLoading: false });
        } catch (error: any) {
          const message = handleApiError(error);
          set({ error: message, isLoading: false });
          throw new Error(message);
        }
      },

      logout: async () => {
        try {
          await api.post('/auth/logout');
        } catch (error) {
          // Ignore logout errors
        } finally {
          Cookies.remove('accessToken');
          Cookies.remove('refreshToken');
          set({ user: null, isAuthenticated: false });
        }
      },

      fetchUser: async () => {
        const token = Cookies.get('accessToken');
        if (!token) {
          set({ user: null, isAuthenticated: false, isLoading: false });
          return;
        }

        set({ isLoading: true });
        try {
          const response = await api.get('/auth/me');
          const { user } = response.data.data;
          set({ user, isAuthenticated: true, isLoading: false });
        } catch (error) {
          Cookies.remove('accessToken');
          Cookies.remove('refreshToken');
          set({ user: null, isAuthenticated: false, isLoading: false });
        }
      },

      updateProfile: async (data: { name?: string; avatar?: string }) => {
        set({ isLoading: true, error: null });
        try {
          const response = await api.put('/auth/me', data);
          const { user } = response.data.data;
          set({ user, isLoading: false });
        } catch (error: any) {
          const message = handleApiError(error);
          set({ error: message, isLoading: false });
          throw new Error(message);
        }
      },

      changePassword: async (currentPassword: string, newPassword: string) => {
        set({ isLoading: true, error: null });
        try {
          await api.post('/auth/change-password', { currentPassword, newPassword });
          set({ isLoading: false });
        } catch (error: any) {
          const message = handleApiError(error);
          set({ error: message, isLoading: false });
          throw new Error(message);
        }
      },

      clearError: () => set({ error: null }),

      setTokens: (accessToken: string, refreshToken: string) => {
        Cookies.set('accessToken', accessToken, { expires: 7 });
        Cookies.set('refreshToken', refreshToken, { expires: 30 });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
    }
  )
);
