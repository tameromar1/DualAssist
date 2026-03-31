import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Canvas, CanvasNode, CanvasEdge, CanvasNodeType, CanvasAISuggestion, Note } from '../types';

// Debounced position save
let positionTimer: ReturnType<typeof setTimeout> | null = null;
const pendingPositions = new Map<string, { x: number; y: number }>();

export function flushPositions() {
  const batch = Array.from(pendingPositions.entries());
  pendingPositions.clear();
  for (const [id, pos] of batch) {
    void supabase
      .from('canvas_nodes')
      .update({ position_x: pos.x, position_y: pos.y })
      .eq('id', id);
  }
}

interface PendingNoteNode {
  note: Note;
  canvasId: string;
}

interface CanvasState {
  canvases: Canvas[];
  activeCanvasId: string | null;
  isLoading: boolean;
  isSaving: boolean;

  // Pending note nodes queue (NotesSidebar → CanvasView)
  pendingNoteNodes: PendingNoteNode[];
  addPendingNoteNode: (note: Note, canvasId: string) => void;
  clearPendingNoteNodes: () => void;

  // AI
  aiSuggestion: CanvasAISuggestion | null;
  isAILoading: boolean;

  fetchCanvases: () => Promise<void>;
  createCanvas: (name?: string) => Promise<Canvas | null>;
  setActiveCanvas: (id: string) => void;

  // Persistence — React Flow owns the live state, store handles DB
  loadNodes: (canvasId: string) => Promise<CanvasNode[]>;
  loadEdges: (canvasId: string) => Promise<CanvasEdge[]>;

  saveNode: (canvasId: string, type: CanvasNodeType, title: string, content: string, position: { x: number; y: number }, noteId?: string, tags?: string[]) => Promise<CanvasNode | null>;
  updateNode: (id: string, updates: Partial<Pick<CanvasNode, 'title' | 'content' | 'type'>>) => Promise<void>;
  saveNodePosition: (id: string, position: { x: number; y: number }) => void;
  deleteNode: (id: string) => Promise<void>;

  saveEdge: (canvasId: string, sourceId: string, targetId: string, label?: string, isAI?: boolean) => Promise<CanvasEdge | null>;
  deleteEdge: (id: string) => Promise<void>;
  deleteCanvas: (id: string) => Promise<void>;

  // AI
  fetchAISuggestion: (nodeTitle: string, nodeContent: string, existingNodes: { title: string; type: string }[]) => Promise<void>;
  clearAISuggestion: () => void;
}

export const useCanvasStore = create<CanvasState>((set) => ({
  canvases: [],
  activeCanvasId: null,
  isLoading: false,
  isSaving: false,
  pendingNoteNodes: [],
  addPendingNoteNode: (note, canvasId) => set((s) => ({
    pendingNoteNodes: [...s.pendingNoteNodes, { note, canvasId }],
  })),
  clearPendingNoteNodes: () => set({ pendingNoteNodes: [] }),
  aiSuggestion: null,
  isAILoading: false,

  fetchCanvases: async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.id) return;

    set({ isLoading: true });
    const { data, error } = await supabase
      .from('canvases')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false });

    if (!error && data) {
      set({ canvases: data as Canvas[] });
    }
    set({ isLoading: false });
  },

  createCanvas: async (name) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.id) return null;

    const { data, error } = await supabase
      .from('canvases')
      .insert({ user_id: session.user.id, name: name ?? 'My Canvas' })
      .select()
      .single();

    if (error || !data) return null;
    const canvas = data as Canvas;
    set((s) => ({ canvases: [canvas, ...s.canvases], activeCanvasId: canvas.id }));
    return canvas;
  },

  setActiveCanvas: (id) => set({ activeCanvasId: id }),

  loadNodes: async (canvasId) => {
    const { data } = await supabase
      .from('canvas_nodes')
      .select('*')
      .eq('canvas_id', canvasId);
    return (data as CanvasNode[] | null) ?? [];
  },

  loadEdges: async (canvasId) => {
    const { data } = await supabase
      .from('canvas_edges')
      .select('*')
      .eq('canvas_id', canvasId);
    return (data as CanvasEdge[] | null) ?? [];
  },

  saveNode: async (canvasId, type, title, content, position, noteId, tags) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.id) return null;

    const nodeData: Record<string, unknown> = {
      canvas_id: canvasId,
      type,
      title,
      content,
      position_x: position.x,
      position_y: position.y,
      user_id: session.user.id,
    };
    if (noteId) nodeData.note_id = noteId;
    if (tags) nodeData.tags = tags;

    const { data, error } = await supabase
      .from('canvas_nodes')
      .insert(nodeData)
      .select()
      .single();

    if (error) {
      console.error('saveNode failed:', error.message, error.details, nodeData)
      return null
    }
    if (!data) return null
    return data as CanvasNode;
  },

  updateNode: async (id, updates) => {
    const cleanUpdates: Record<string, unknown> = {}
    if (updates.title !== undefined)
      cleanUpdates.title = updates.title
    if (updates.content !== undefined)
      cleanUpdates.content = updates.content
    if (Object.keys(cleanUpdates).length === 0) return
    await supabase
      .from('canvas_nodes')
      .update(cleanUpdates)
      .eq('id', id)
  },

  saveNodePosition: (id, position) => {
    pendingPositions.set(id, position);
    if (positionTimer) clearTimeout(positionTimer);
    positionTimer = setTimeout(flushPositions, 500);
    set({ isSaving: true });
    setTimeout(() => set({ isSaving: false }), 600);
  },

  deleteNode: async (id) => {
    // Delete connected edges first
    await supabase.from('canvas_edges').delete().or(`source_node_id.eq.${id},target_node_id.eq.${id}`);
    await supabase.from('canvas_nodes').delete().eq('id', id);
  },

  saveEdge: async (canvasId, sourceId, targetId, label, isAI) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.id) return null;

    const { data, error } = await supabase
      .from('canvas_edges')
      .insert({
        canvas_id: canvasId,
        source_node_id: sourceId,
        target_node_id: targetId,
        label: label ?? null,
        is_ai_generated: isAI ?? false,
        user_id: session.user.id,
      })
      .select()
      .single();

    if (error) {
      console.error('saveEdge failed:', error.message, error.details)
      return null
    }
    if (!data) return null
    return data as CanvasEdge;
  },

  deleteEdge: async (id) => {
    await supabase.from('canvas_edges').delete().eq('id', id);
  },

  fetchAISuggestion: async (nodeTitle, nodeContent, existingNodes) => {
    set({ isAILoading: true, aiSuggestion: null });
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/canvas-ai`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({
            nodeTitle,
            nodeContent,
            existingNodes,
            action: 'suggest_connections',
          }),
        }
      );

      if (!res.ok) throw new Error('AI request failed');
      const result = await res.json() as CanvasAISuggestion;
      set({ aiSuggestion: result, isAILoading: false });
    } catch {
      set({ isAILoading: false, aiSuggestion: null });
    }
  },

  clearAISuggestion: () => set({ aiSuggestion: null }),

  deleteCanvas: async (id) => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.user?.id) return
    await supabase.from('canvas_edges').delete().eq('canvas_id', id)
    await supabase.from('canvas_nodes').delete().eq('canvas_id', id)
    await supabase.from('canvases').delete().eq('id', id)
    set(s => {
      const remaining = s.canvases.filter(c => c.id !== id)
      return {
        canvases: remaining,
        activeCanvasId: s.activeCanvasId === id
          ? (remaining[0]?.id ?? null)
          : s.activeCanvasId,
      }
    })
  },
}));
