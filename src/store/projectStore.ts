import { create } from 'zustand';
import type { Project, ProjectFile } from '../types';

interface ProjectState {
  projects: Project[];
  activeProject: Project | null;
  activeFile: ProjectFile | null;
  openFiles: ProjectFile[];
  outputContent: string;
  isRunning: boolean;
  setProjects: (projects: Project[]) => void;
  setActiveProject: (project: Project | null) => void;
  setActiveFile: (file: ProjectFile | null) => void;
  setOpenFiles: (files: ProjectFile[]) => void;
  addOpenFile: (file: ProjectFile) => void;
  removeOpenFile: (path: string) => void;
  updateFileContent: (path: string, content: string) => void;
  setOutputContent: (content: string) => void;
  setIsRunning: (running: boolean) => void;
}

export const useProjectStore = create<ProjectState>((set) => ({
  projects: [],
  activeProject: null,
  activeFile: null,
  openFiles: [],
  outputContent: '',
  isRunning: false,
  setProjects: (projects) => set({ projects }),
  setActiveProject: (project) => set({ activeProject: project }),
  setActiveFile: (file) => set({ activeFile: file }),
  setOpenFiles: (files) => set({ openFiles: files }),
  addOpenFile: (file) =>
    set((state) => {
      const exists = state.openFiles.some((f) => f.path === file.path);
      if (exists) return state;
      return { openFiles: [...state.openFiles, file] };
    }),
  removeOpenFile: (path) =>
    set((state) => ({
      openFiles: state.openFiles.filter((f) => f.path !== path),
      activeFile:
        state.activeFile?.path === path ? null : state.activeFile,
    })),
  updateFileContent: (path, content) =>
    set((state) => ({
      openFiles: state.openFiles.map((f) =>
        f.path === path ? { ...f, content } : f
      ),
      activeFile:
        state.activeFile?.path === path
          ? { ...state.activeFile, content }
          : state.activeFile,
      activeProject: state.activeProject
        ? {
            ...state.activeProject,
            files: state.activeProject.files.map((f) =>
              f.path === path ? { ...f, content } : f
            ),
          }
        : null,
    })),
  setOutputContent: (content) => set({ outputContent: content }),
  setIsRunning: (running) => set({ isRunning: running }),
}));
