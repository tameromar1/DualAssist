import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Note } from '../types';

interface NotesState {
  notes: Note[];
  activeNoteId: string | null;
  searchQuery: string;
  isLoading: boolean;
  isSaving: boolean;

  fetchNotes: () => Promise<void>;
  createNote: (title?: string, content?: string) => Promise<Note | null>;
  updateNote: (id: string, updates: Partial<Pick<Note, 'title' | 'content'>>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  setActiveNote: (id: string | null) => void;
  setSearchQuery: (q: string) => void;
  setIsSaving: (v: boolean) => void;
}

export const useNotesStore = create<NotesState>((set, get) => ({
  notes: [],
  activeNoteId: null,
  searchQuery: '',
  isLoading: false,
  isSaving: false,

  fetchNotes: async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.id) return;

    set({ isLoading: true });
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', session.user.id)
      .order('updated_at', { ascending: false });

    if (!error && data) {
      set({ notes: data as Note[] });
    }
    set({ isLoading: false });
  },

  createNote: async (title?: string, content?: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.id) return null;

    const { data, error } = await supabase
      .from('notes')
      .insert({
        user_id: session.user.id,
        title: title ?? 'Untitled Note',
        content: content ?? '',
      })
      .select()
      .single();

    if (error || !data) return null;

    const note = data as Note;
    set((s) => ({ notes: [note, ...s.notes], activeNoteId: note.id }));
    return note;
  },

  updateNote: async (id, updates) => {
    set({ isSaving: true });

    // Optimistic local update
    set((s) => ({
      notes: s.notes.map((n) =>
        n.id === id ? { ...n, ...updates, updated_at: new Date().toISOString() } : n
      ),
    }));

    await supabase
      .from('notes')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id);

    set({ isSaving: false });
  },

  deleteNote: async (id) => {
    const { activeNoteId } = get();
    await supabase.from('notes').delete().eq('id', id);
    set((s) => ({
      notes: s.notes.filter((n) => n.id !== id),
      activeNoteId: activeNoteId === id ? null : activeNoteId,
    }));
  },

  setActiveNote: (id) => set({ activeNoteId: id }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  setIsSaving: (v) => set({ isSaving: v }),
}));
