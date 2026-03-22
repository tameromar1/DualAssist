import { create } from 'zustand';
import type { ThemeMode } from '../types';

interface ThemeState {
  theme: ThemeMode;
  hasChosenTheme: boolean;
  setTheme: (theme: ThemeMode) => void;
  setHasChosenTheme: (value: boolean) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: (localStorage.getItem('dualassist-theme') as ThemeMode) || 'dark',
  hasChosenTheme: localStorage.getItem('dualassist-theme') !== null,
  setTheme: (theme) => {
    localStorage.setItem('dualassist-theme', theme);
    set({ theme });
  },
  setHasChosenTheme: (value) => {
    set({ hasChosenTheme: value });
  },
}));
