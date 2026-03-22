import { create } from 'zustand';
import type { AppMode, UserProfile } from '../types';

interface AppState {
  mode: AppMode;
  user: UserProfile | null;
  sidebarOpen: boolean;
  settingsOpen: boolean;
  setMode: (mode: AppMode) => void;
  setUser: (user: UserProfile | null) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  mode: 'study',
  user: null,
  sidebarOpen: true,
  settingsOpen: false,
  setMode: (mode) => set({ mode }),
  setUser: (user) => set({ user }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setSettingsOpen: (open) => set({ settingsOpen: open }),
}));
