// lib/store.js — Global state with Zustand
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import API, { authAPI } from './api';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user:        null,
      token:       null,
      isLoading:   false,
      isHydrated:  false,

      setHydrated: () => set({ isHydrated: true }),

      login: async (email, password, role = null) => {
        set({ isLoading: true });
        try {
          const { data } = await authAPI.login({ email, password, role });
          localStorage.setItem('ee_token', data.token);
          set({ user: data.user, token: data.token, isLoading: false });
          return { success: true, user: data.user };
        } catch (err) {
          set({ isLoading: false });
          return { success: false, error: err.response?.data?.error || 'Login failed' };
        }
      },

      logout: () => {
        localStorage.removeItem('ee_token');
        localStorage.removeItem('ee_user');
        set({ user: null, token: null });
        window.location.href = '/login';
      },

      refreshUser: async () => {
        try {
          const { data } = await authAPI.me();
          set({ user: data.user });
          return data.user;
        } catch { get().logout(); }
      },

      updateUser: (updates) => set(state => ({ user: { ...state.user, ...updates } })),

      isAdmin:    () => get().user?.role === 'admin',
      isStudent:  () => get().user?.role === 'student',
      isLoggedIn: () => !!get().token && !!get().user,

      isEnrolledIn: (courseId) => {
        const user = get().user;
        if (!user) return false;
        return user.enrolledCourses?.some(c =>
          (c._id || c).toString() === courseId.toString()
        );
      },
    }),
    {
      name:      'ee-auth',
      partialize: (state) => ({ user: state.user, token: state.token }),
      onRehydrateStorage: () => (state) => state?.setHydrated(),
    }
  )
);
