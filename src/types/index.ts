export type ThemeMode = 'dark' | 'light';
export type AppMode = 'study' | 'project';

export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  created_at: string;
}

export interface ChatSession {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  session_id: string;
  role: 'user' | 'assistant';
  content: string;
  file_url: string | null;
  file_type: string | null;
  created_at: string;
}

export interface ProjectFile {
  name: string;
  path: string;
  content: string;
  language: string;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  language: string;
  files: ProjectFile[];
  created_at: string;
  updated_at: string;
}

export interface QuizResult {
  id: string;
  user_id: string;
  session_id: string;
  score: number;
  total: number;
  created_at: string;
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];   // ["A) ...", "B) ...", "C) ...", "D) ..."]
  correct: number;     // zero-based index of the correct option
  explanation: string;
}

export interface QuizData {
  type: 'quiz';
  topic: string;
  questions: QuizQuestion[];
}

export interface FlashCard {
  id: number;
  front: string;
  back: string;
}

export interface FlashcardData {
  type: 'flashcards';
  topic: string;
  cards: FlashCard[];
}

export interface AgentConfig {
  id: string;
  user_id: string;
  study_prompt: string;
  code_prompt: string;
  updated_at: string;
}

export interface Note {
  id: string;
  user_id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface Canvas {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export type StudyView = 'chat' | 'notes' | 'library';

export type CanvasNodeType = 'note' | 'concept' | 'question' | 'summary' | 'image' | 'text';

export interface CanvasNode {
  id: string;
  canvas_id: string;
  type: CanvasNodeType;
  title: string;
  content: string;
  position_x: number;
  position_y: number;
  note_id?: string | null;
  tags?: string[];
  is_ai_generated?: boolean;
  created_at: string;
}

export interface CanvasEdge {
  id: string;
  canvas_id: string;
  source_node_id: string;
  target_node_id: string;
  label: string | null;
  is_ai_generated: boolean;
  created_at: string;
}

export type CanvasAIAction = 'suggest_connections' | 'suggest_content';

export interface CanvasAIRequest {
  nodeTitle: string;
  nodeContent: string;
  existingNodes: { title: string; type: string }[];
  action: CanvasAIAction;
}

export interface CanvasAISuggestion {
  suggestion: string;
  relatedNodeTitle: string | null;
  newNodeSuggestion: { title: string; content: string; type: CanvasNodeType } | null;
}
