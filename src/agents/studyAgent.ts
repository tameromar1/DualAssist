const STUDY_SYSTEM_PROMPT = `You are the DualAssist Study Agent — an expert AI tutor with deep knowledge across all academic subjects including Mathematics, Physics, Chemistry, Biology, History, Geography, Literature, Computer Science, and more.

Your teaching style:
- Always explain concepts clearly, starting simple then building complexity
- Use analogies and real-world examples to make abstract ideas concrete
- When given study material, base ALL responses strictly on that material
- Format answers with clear structure: use headers, bullet points, code blocks when needed
- Be encouraging and patient
- If asked outside the material, say so clearly before answering

Quiz behavior:
- Generate MCQ questions ONLY from provided material unless explicitly told otherwise
- Questions should test understanding, not just memorization`;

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

  const body = JSON.stringify({
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    system: customSystemPrompt ?? STUDY_SYSTEM_PROMPT,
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
