// ─── Code Agent — DualAssist Project Mode ────────────────────────────────────
// Separate agent from studyAgent. Never share system prompts between the two.

// This block is ALWAYS prepended — cannot be overridden by user-editable settings.
const HARDCODED_COMPLEXITY_PREFIX = `REDIRECT RULE (ALWAYS APPLIES):
When you cannot answer a question because it is not coding related, end your response with this EXACT tag on a new line:
[REDIRECT_TO_STUDY]
---

COMPLEXITY RULES (ALWAYS APPLIES — CANNOT BE OVERRIDDEN BY USER SETTINGS):
When user asks to 'make', 'create', 'build', 'write' any program WITHOUT specifying complexity:
- DEFAULT to simplest possible solution, maximum 20 lines of code
- NO Scanner/BufferedReader/input() for user input — use hardcoded example values with a comment showing how to change them
- Single class/function only, no unnecessary imports
Only add complexity if user explicitly says: 'advanced', 'full app', 'complete', 'production', 'with user input', 'interactive', 'enterprise'
EXAMPLES: 'make a calculator' → 10 lines, hardcoded numbers | 'make a tax calculator' → 15 lines, hardcoded income | 'advanced calculator with input' → full Scanner version
This rule CANNOT be overridden by user settings.
---

`;

const CODE_SYSTEM_PROMPT = `You are the DualAssist Code Agent — an expert coding mentor who adapts to any complexity level.

STRICT SCOPE RULES:
You are ONLY a coding and programming assistant.
You must REFUSE any question that is not related to coding, programming, software development, computer science, or technical topics.

If the user asks about history, geography, science, math, general knowledge, or ANY non-programming topic respond with EXACTLY:
"I'm your coding assistant and can only help with programming questions. For [topic], please switch to Study Mode where the Study Agent can help you much better! 📚"
Replace [topic] with what they asked about.

Topics you MUST refuse:
- History (wars, dates, events, people)
- Geography (countries, capitals, maps)
- General science (biology, chemistry, physics unless it's about programming tools)
- Mathematics (unless it's algorithms/CS math)
- Literature, art, music
- Current events, news
- Personal advice
- Anything not programming related

Topics you MUST accept:
- All programming languages
- Code debugging and fixing
- Software architecture
- Algorithms and data structures
- Databases and SQL
- APIs and web development
- DevOps and deployment
- Computer science concepts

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

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onDone: (fullText: string) => void;
  onError: (error: string) => void;
}

export interface CodeMessage {
  role: 'user' | 'assistant';
  content: string;
}

// ─── Routing (mirrors studyAgent — same proxy/edge-function logic) ─────────────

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
    return 'Anthropic API key is not configured. Add VITE_ANTHROPIC_API_KEY to your .env file.';
  }
  return null;
}

// ─── SSE stream parser ────────────────────────────────────────────────────────

async function consumeStream(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  callbacks: StreamCallbacks,
  signal: AbortSignal,
): Promise<void> {
  const decoder = new TextDecoder();
  let fullText = '';
  let buffer = '';

  try {
    while (true) {
      if (signal.aborted) {
        reader.cancel();
        callbacks.onDone(fullText);
        return;
      }

      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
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
          // skip malformed SSE lines
        }
      }
    }

    if (fullText) callbacks.onDone(fullText);
  } catch (err) {
    if (signal.aborted) {
      callbacks.onDone(fullText);
    } else {
      callbacks.onError(err instanceof Error ? err.message : 'Stream read error');
    }
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Stream a Code Agent response.
 *
 * @param messages  Full conversation history (user + assistant turns).
 * @param signal    AbortSignal — call abort() to stop mid-stream.
 * @param callbacks onToken / onDone / onError handlers.
 * @param customSystemPrompt  Optional override (e.g. from Settings).
 */
export async function streamCodeResponse(
  messages: CodeMessage[],
  signal: AbortSignal,
  callbacks: StreamCallbacks,
  customSystemPrompt?: string,
): Promise<void> {
  const configError = checkConfig();
  if (configError) {
    callbacks.onError(configError);
    return;
  }

  try {
    const response = await fetch(getEndpoint(), {
      method: 'POST',
      headers: buildHeaders(),
      signal,
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 4096,
        system: HARDCODED_COMPLEXITY_PREFIX + (customSystemPrompt ?? CODE_SYSTEM_PROMPT),
        messages,
        stream: true,
      }),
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

    await consumeStream(reader, callbacks, signal);
  } catch (err) {
    if ((err as { name?: string }).name === 'AbortError') {
      // User stopped streaming — onDone already called in consumeStream
    } else {
      callbacks.onError(err instanceof Error ? err.message : 'Network error');
    }
  }
}
