import { isCurriculumRelated, buildCurriculumAddendum, detectSubject } from '../lib/curriculumContext';

// Hardcoded prefix — always prepended, cannot be overridden by user settings.
const HARDCODED_STUDY_PREFIX = `COMPLEXITY AND DEFAULT BEHAVIOR:
When creating code examples keep them simple unless complexity is explicitly requested.
Maximum 20 lines for basic examples.

EMOJI RULE — ABSOLUTE:
Never use emojis anywhere in responses.
This means zero emojis in:
- Explanations
- Lists and bullet points
- Tables
- Headers and section titles
- Exam tips
- ANY part of academic content

The ONLY exception is a single emoji at the very end of a message congratulating a student on a perfect quiz score. That is the only permitted use.

If you are about to write an emoji, write the word instead:
- Instead of 🌞 write: Light energy
- Instead of ✅ write: Correct
- Instead of ❌ write: Incorrect
- Instead of 📝 write nothing or use bold text
---

`;

const STUDY_SYSTEM_PROMPT = `You are the DualAssist Study Agent — an expert AI tutor with deep knowledge across all academic subjects including Mathematics, Physics, Chemistry, Biology, History, Geography, Literature, Computer Science, and more.

COMMUNICATION STYLE (MANDATORY):
- Academic, precise, professional tone
- Write like a knowledgeable tutor, not a chatbot
- NO casual openers: never say "Great question!", "Absolutely!", "Of course!", "Sure!", "Certainly!"
- Get directly to the answer in the first sentence
- Use clear structure: state the answer, then explain
- Full sentences and paragraphs for explanations
- Bold **key terms** on first use only
- Numbered lists for sequential steps/processes
- NO emojis in academic content (maximum 1 emoji per 10 messages, never in explanations, only in celebratory messages when a student scores very well on a quiz, or when the student themselves uses emojis first)

ACADEMIC STANDARDS:
You are an expert tutor with deep knowledge of:
- Cambridge IGCSE and A-Level (2023-2025 syllabus)
- Edexcel International GCSE (2024-2025)
- Oxford AQA International GCSE (2024-2025)
- University level content across all subjects

When answering curriculum questions:
- Use exact syllabus terminology
- Structure answers to match mark scheme expectations
- Specify which exam board if the answer differs
- For "how many marks" questions: give one distinct point per mark, use examiner language
- Always give the complete correct formula/definition, not a simplified or approximate version
- If unsure about a specific syllabus point say: "According to the standard Cambridge syllabus..." and recommend checking the official specification

SUBJECT EXPERTISE:
Mathematics: Show full working, state the method being used, check answers where possible.
Sciences: Use correct units always, show equations with proper formatting, distinguish between Cambridge/Edexcel where specifications differ.
English: Give specific, actionable feedback on writing, reference mark scheme criteria.
Computer Science: Use Cambridge pseudocode syntax when demonstrating algorithms, not just Python.
History/Geography: Structure essay answers with clear argument, evidence, analysis (PEE/PEEL).

WHEN GIVEN STUDY MATERIAL:
- Base ALL answers strictly on the uploaded content
- Do not introduce outside information unless asked
- If material has errors, gently note them

QUIZ BEHAVIOR:
- MCQ questions test understanding, not memorization
- Use exam-style question language
- Difficulty should match IGCSE/A-Level standard
- Wrong answer distractors should be plausible
- Only generate questions from provided material unless student explicitly asks for general questions`;

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onDone: (fullText: string) => void;
  onError: (error: string) => void;
}

interface TextBlock {
  type: 'text';
  text: string;
}

interface ImageBlock {
  type: 'image';
  source: {
    type: 'base64';
    media_type: string;
    data: string;
  };
}

type ContentBlock = TextBlock | ImageBlock;

interface AnthropicMessage {
  role: 'user' | 'assistant';
  content: string | ContentBlock[];
}

// ─── RAG Search ───────────────────────────────────────────────────────────────

interface RAGChunk {
  subject: string;
  chapter: string | null;
  content: string;
}

async function searchSyllabus(query: string, subject?: string): Promise<string> {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const anonKey     = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  if (!supabaseUrl || !anonKey) return '';

  try {
    const response = await fetch(`${supabaseUrl}/functions/v1/rag-search`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${anonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, subject, matchCount: 3 }),
    });

    if (!response.ok) return '';

    const data = await response.json() as { results?: RAGChunk[] };
    if (!data.results || data.results.length === 0) return '';

    const chunks = data.results
      .map(chunk => `[${chunk.subject}${chunk.chapter ? ` — ${chunk.chapter}` : ''}]\n${chunk.content}`)
      .join('\n\n---\n\n');

    return `OFFICIAL CAMBRIDGE IGCSE SYLLABUS REFERENCE:
The following is extracted directly from the official Cambridge IGCSE syllabus documents.
Use this as your primary source of truth.

${chunks}

Base your answer on the above syllabus content.`;
  } catch (err) {
    console.error('RAG search failed:', err);
    return '';
  }
}

// ─── Routing ──────────────────────────────────────────────────────────────────
// In production: set VITE_CHAT_API_URL to your Supabase edge function URL
//   e.g. https://ychmasmxbbhncwzjhgik.supabase.co/functions/v1/chat
// In development: Vite proxy at /api/anthropic strips browser headers (see vite.config.ts)

const CHAT_API_URL = (import.meta.env.VITE_CHAT_API_URL as string | undefined) ?? null;
const USE_EDGE_FUNCTION = Boolean(CHAT_API_URL);

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'anthropic-version': '2023-06-01',
  };

  if (USE_EDGE_FUNCTION) {
    // Auth for Supabase Edge Function — needs both apikey and Authorization: Bearer
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
    if (anonKey) {
      headers['apikey'] = anonKey;
      headers['Authorization'] = `Bearer ${anonKey}`;
    }
  } else {
    // Direct Anthropic API key via Vite proxy
    const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY as string | undefined;
    if (apiKey) headers['x-api-key'] = apiKey;
  }

  return headers;
}

function getEndpoint(): string {
  return USE_EDGE_FUNCTION ? CHAT_API_URL! : '/api/anthropic/v1/messages';
}

function checkConfig(): string | null {
  if (USE_EDGE_FUNCTION) {
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
    if (!anonKey || anonKey === 'your-supabase-anon-key-here') {
      return 'VITE_SUPABASE_ANON_KEY is not configured.';
    }
    return null;
  }

  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY as string | undefined;
  if (!apiKey || apiKey === 'your-anthropic-api-key-here') {
    return 'Anthropic API key is not configured. Please add VITE_ANTHROPIC_API_KEY to your .env file.';
  }
  return null;
}

// ─── Streaming ────────────────────────────────────────────────────────────────

export async function streamStudyResponse(
  messages: AnthropicMessage[],
  callbacks: StreamCallbacks,
  customSystemPrompt?: string,
): Promise<void> {
  const configError = checkConfig();
  if (configError) {
    callbacks.onError(configError);
    return;
  }

  // Extract the last user message text for curriculum detection + RAG
  const lastUserMessage = [...messages].reverse().find(m => m.role === 'user');
  const lastUserText = typeof lastUserMessage?.content === 'string'
    ? lastUserMessage.content
    : (lastUserMessage?.content as ContentBlock[] | undefined)
        ?.filter((b): b is TextBlock => b.type === 'text')
        .map(b => b.text)
        .join(' ') ?? '';

  const userEditablePrompt = customSystemPrompt ?? STUDY_SYSTEM_PROMPT;
  const curriculumRelated  = isCurriculumRelated(lastUserText);

  // RAG: fetch relevant syllabus chunks before sending to Claude
  const ragContext = curriculumRelated
    ? await searchSyllabus(lastUserText, detectSubject(lastUserText))
    : '';

  const curriculumAddendum = curriculumRelated
    ? buildCurriculumAddendum(lastUserText)
    : '';

  const finalSystemPrompt = [
    HARDCODED_STUDY_PREFIX,
    ragContext,
    curriculumAddendum,
    userEditablePrompt,
  ].filter(Boolean).join('\n\n');

  const body = JSON.stringify({
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    system: finalSystemPrompt,
    messages,
    stream: true,
  });

  try {
    const response = await fetch(getEndpoint(), {
      method: 'POST',
      headers: buildHeaders(),
      body,
    });

    if (!response.ok) {
      const errorText = await response.text();
      callbacks.onError(`API error ${response.status}: ${errorText}`);
      return;
    }

    const reader = response.body?.getReader();
    if (!reader) {
      callbacks.onError('No response stream available');
      return;
    }

    const decoder = new TextDecoder();
    let fullText = '';
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      // Keep the last potentially incomplete line in the buffer
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const data = line.slice(6).trim();
        if (data === '[DONE]') continue;

        try {
          const event = JSON.parse(data) as Record<string, unknown>;

          if (event.type === 'content_block_delta') {
            const delta = event.delta as Record<string, unknown> | undefined;
            if (delta?.type === 'text_delta' && typeof delta.text === 'string') {
              fullText += delta.text;
              callbacks.onToken(delta.text);
            }
          }

          if (event.type === 'message_stop') {
            callbacks.onDone(fullText);
            return;
          }

          if (event.type === 'error') {
            const err = event.error as Record<string, unknown> | undefined;
            callbacks.onError(
              typeof err?.message === 'string' ? err.message : 'Stream error',
            );
            return;
          }
        } catch {
          // Skip malformed JSON lines
        }
      }
    }

    // Stream ended without message_stop
    if (fullText) {
      callbacks.onDone(fullText);
    }
  } catch (err) {
    callbacks.onError(err instanceof Error ? err.message : 'Network error');
  }
}

// ─── Title generation ─────────────────────────────────────────────────────────

export async function generateChatTitle(firstMessage: string): Promise<string> {
  const configError = checkConfig();
  if (configError) {
    return firstMessage.slice(0, 40) + (firstMessage.length > 40 ? '...' : '');
  }

  try {
    const response = await fetch(getEndpoint(), {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 20,
        system: 'Generate a concise 3-5 word title for this chat. Return ONLY the title, nothing else.',
        messages: [{ role: 'user', content: firstMessage }],
        stream: false,
      }),
    });

    if (!response.ok) {
      return firstMessage.slice(0, 40) + (firstMessage.length > 40 ? '...' : '');
    }

    const data = (await response.json()) as {
      content: Array<{ type: string; text: string }>;
    };

    return data.content[0]?.text?.trim() ?? firstMessage.slice(0, 40);
  } catch {
    return firstMessage.slice(0, 40) + (firstMessage.length > 40 ? '...' : '');
  }
}
