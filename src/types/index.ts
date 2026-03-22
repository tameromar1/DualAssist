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
