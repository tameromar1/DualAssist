import { create } from 'zustand';
import type { AppMode, StudyView, UserProfile } from '../types';

// Initialize theme from localStorage on module load
const savedTheme = localStorage.getItem('theme');
if (savedTheme === 'light') {
  document.documentElement.classList.add('light');
  document.documentElement.classList.remove('dark');
}

interface AppState {
  mode: AppMode;
  studyView: StudyView;
  user: UserProfile | null;
  sidebarOpen: boolean;
  settingsOpen: boolean;
  pendingProjectSetup: { name: string; language: string; code: string } | null;
  pendingStudyMessage: string | null;
  theme: 'dark' | 'light';
  setMode: (mode: AppMode) => void;
  setStudyView: (view: StudyView) => void;
  setUser: (user: UserProfile | null) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setPendingProjectSetup: (setup: { name: string; language: string; code: string } | null) => void;
  setPendingStudyMessage: (msg: string | null) => void;
  setTheme: (t: 'dark' | 'light') => void;
}

export const useAppStore = create<AppState>((set) => ({
  mode: 'study',
  studyView: 'chat',
  user: null,
  sidebarOpen: true,
  settingsOpen: false,
  pendingProjectSetup: null,
  pendingStudyMessage: null,
  theme: (savedTheme === 'light' ? 'light' : 'dark') as 'dark' | 'light',
  setMode: (mode) => set({ mode }),
  setStudyView: (view) => set({ studyView: view }),
  setUser: (user) => set({ user }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setSettingsOpen: (open) => set({ settingsOpen: open }),
  setPendingProjectSetup: (setup) => set({ pendingProjectSetup: setup }),
  setPendingStudyMessage: (msg) => set({ pendingStudyMessage: msg }),
  setTheme: (t) => {
    set({ theme: t });
    document.documentElement.classList.toggle('light', t === 'light');
    document.documentElement.classList.toggle('dark', t === 'dark');
    localStorage.setItem('theme', t);
  },
}));
