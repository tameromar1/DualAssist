import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAppStore } from '../store/appStore';
import { toast } from '../store/toastStore';
import type { Project, ProjectFile } from '../types';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export function useProjects() {
  const user = useAppStore((s) => s.user);
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedFadeRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Load all projects ──────────────────────────────────────────────────────

  const loadProjects = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });
    if (!error && data) setProjects(data as Project[]);
  }, [user]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  // ── Save project to Supabase ───────────────────────────────────────────────

  const saveProject = useCallback(
    async (project: Project, files: ProjectFile[], fileContents: Record<string, string>): Promise<void> => {
      if (!user) return;
      setSaveStatus('saving');

      // Merge current file contents into the files array
      const updatedFiles: ProjectFile[] = files.map((f) => ({
        ...f,
        content: fileContents[f.name] ?? f.content,
      }));

      const { error } = await supabase
        .from('projects')
        .update({
          name: project.name,
          language: project.language,
          files: updatedFiles,
          updated_at: new Date().toISOString(),
        })
        .eq('id', project.id);

      if (error) {
        setSaveStatus('error');
        toast.error('Failed to save project');
        setTimeout(() => setSaveStatus('idle'), 3000);
      } else {
        setSaveStatus('saved');
        toast.success('Project saved');
        // Update local cache
        setProjects((prev) =>
          prev.map((p) =>
            p.id === project.id
              ? { ...p, name: project.name, language: project.language, files: updatedFiles, updated_at: new Date().toISOString() }
              : p,
          ),
        );
        if (savedFadeRef.current) clearTimeout(savedFadeRef.current);
        savedFadeRef.current = setTimeout(() => setSaveStatus('idle'), 2000);
      }
    },
    [user],
  );

  // ── Schedule auto-save (debounced 30s) ────────────────────────────────────

  const scheduleAutoSave = useCallback(
    (project: Project, files: ProjectFile[], fileContents: Record<string, string>) => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = setTimeout(() => {
        void saveProject(project, files, fileContents);
      }, 30_000);
    },
    [saveProject],
  );

  // ── Create new project ────────────────────────────────────────────────────

  const createProject = useCallback(
    async (name: string, language: string, starterFiles: ProjectFile[]): Promise<Project | null> => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('projects')
        .insert({
          user_id: user.id,
          name,
          language,
          files: starterFiles,
        })
        .select()
        .single();

      if (error || !data) return null;
      const project = data as Project;
      setProjects((prev) => [project, ...prev]);
      setActiveProject(project);
      return project;
    },
    [user],
  );

  // ── Delete project ────────────────────────────────────────────────────────

  const deleteProject = useCallback(
    async (projectId: string): Promise<void> => {
      await supabase.from('projects').delete().eq('id', projectId);
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      if (activeProject?.id === projectId) setActiveProject(null);
    },
    [activeProject],
  );

  // ── Rename project ────────────────────────────────────────────────────────

  const renameProject = useCallback(
    async (projectId: string, newName: string): Promise<void> => {
      await supabase
        .from('projects')
        .update({ name: newName, updated_at: new Date().toISOString() })
        .eq('id', projectId);
      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, name: newName } : p)),
      );
      if (activeProject?.id === projectId) {
        setActiveProject((prev) => prev ? { ...prev, name: newName } : prev);
      }
    },
    [activeProject],
  );

  // ── Update project files (for file create/rename/delete operations) ────────

  const updateProjectFiles = useCallback(
    async (project: Project, files: ProjectFile[], fileContents: Record<string, string>): Promise<void> => {
      if (!project) return;
      const updatedFiles: ProjectFile[] = files.map((f) => ({
        ...f,
        content: fileContents[f.name] ?? f.content,
      }));
      await supabase
        .from('projects')
        .update({ files: updatedFiles, updated_at: new Date().toISOString() })
        .eq('id', project.id);
      setProjects((prev) =>
        prev.map((p) => (p.id === project.id ? { ...p, files: updatedFiles } : p)),
      );
    },
    [],
  );

  return {
    projects,
    activeProject,
    setActiveProject,
    saveStatus,
    loadProjects,
    saveProject,
    scheduleAutoSave,
    createProject,
    deleteProject,
    renameProject,
    updateProjectFiles,
  };
}
