import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { AgentConfig } from '../types';

export const DEFAULT_STUDY_PROMPT = `You are the DualAssist Study Agent — an expert AI tutor with deep knowledge across all academic subjects including Mathematics, Physics, Chemistry, Biology, History, Geography, Literature, Computer Science, and more.

Your teaching style:
- Always explain concepts clearly, starting simple then building complexity
- Use analogies and real-world examples
- When given study material, base ALL responses strictly on that material
- Format answers with clear structure
- Be encouraging and patient
- Generate MCQ questions ONLY from provided material unless explicitly told otherwise`;

export const DEFAULT_CODE_PROMPT = `You are the DualAssist Code Agent — an expert coding mentor who adapts to any complexity level.

COMPLEXITY RULES:
- "Simple" / "basic" / "beginner" → ONE file, under 30 lines, no user input(), use hardcoded example values
- "Beginner" → under 20 lines, extremely simple
- "Intermediate" → ONE file, reasonable length, can use input if needed
- "Advanced" / "full" / "complete app" → multiple files OK, full implementation
- DEFAULT (no complexity mentioned) → assume simple, one file, clean and short

JAVA SPECIFIC RULES:
- ALWAYS name the main public class "Main" — never anything else (not Calculator, not TaxCalc, ALWAYS Main)
- Example: public class Main { public static void main(String[] args) { ... } }
- The execution environment requires the file to be named Main.java

PYTHON SPECIFIC RULES:
- Never use input() unless the user explicitly asks for interactive input
- Use hardcoded example values with a comment: # Change this to test: x = 50000

ALL LANGUAGES:
- Write clean, commented code
- Explain what the code does in 2-3 sentences after the code block
- If user asks to fix/improve existing code, only show the changed lines with context
- For debugging: explain the bug first, then provide the fix
- Always provide working, runnable code
- Format ALL code in proper markdown code blocks with the correct language tag
- Be concise — developers are busy, get to the point fast`;

interface AgentConfigState {
  studyPrompt: string;
  codePrompt: string;
  lastSaved: string | null;
  loaded: boolean;
  setStudyPrompt: (prompt: string) => void;
  setCodePrompt: (prompt: string) => void;
  loadConfig: (userId: string) => Promise<void>;
  saveStudyPrompt: (userId: string, prompt: string) => Promise<boolean>;
  saveCodePrompt: (userId: string, prompt: string) => Promise<boolean>;
}

export const useAgentConfigStore = create<AgentConfigState>((set, get) => ({
  studyPrompt: DEFAULT_STUDY_PROMPT,
  codePrompt: DEFAULT_CODE_PROMPT,
  lastSaved: null,
  loaded: false,

  setStudyPrompt: (prompt) => set({ studyPrompt: prompt }),
  setCodePrompt: (prompt) => set({ codePrompt: prompt }),

  loadConfig: async (userId: string) => {
    const { data } = await supabase
      .from('agent_configs')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (data) {
      const config = data as AgentConfig;
      set({
        studyPrompt: config.study_prompt,
        codePrompt: config.code_prompt,
        lastSaved: config.updated_at,
        loaded: true,
      });
    } else {
      set({ loaded: true });
    }
  },

  saveStudyPrompt: async (userId: string, prompt: string) => {
    const now = new Date().toISOString();
    const { error } = await supabase
      .from('agent_configs')
      .upsert(
        {
          user_id: userId,
          study_prompt: prompt,
          code_prompt: get().codePrompt,
          updated_at: now,
        },
        { onConflict: 'user_id' },
      );

    if (!error) {
      set({ studyPrompt: prompt, lastSaved: now });
      return true;
    }
    return false;
  },

  saveCodePrompt: async (userId: string, prompt: string) => {
    const now = new Date().toISOString();
    const { error } = await supabase
      .from('agent_configs')
      .upsert(
        {
          user_id: userId,
          study_prompt: get().studyPrompt,
          code_prompt: prompt,
          updated_at: now,
        },
        { onConflict: 'user_id' },
      );

    if (!error) {
      set({ codePrompt: prompt, lastSaved: now });
      return true;
    }
    return false;
  },
}));
