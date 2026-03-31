// Supabase Edge Function — Canvas AI Bubble (Haiku)
// Generates concept connections and suggestions for canvas nodes.
// Uses ANTHROPIC_API_KEY stored as a Supabase secret.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface CanvasAIRequest {
  nodeTitle: string;
  nodeContent: string;
  existingNodes: Array<{ title: string; type: string }>;
  action: 'suggest_connections' | 'suggest_content';
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'ANTHROPIC_API_KEY secret not configured in Supabase' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const { nodeTitle, nodeContent, existingNodes, action } = await req.json() as CanvasAIRequest;

    if (!nodeTitle) {
      return new Response(
        JSON.stringify({ error: 'nodeTitle is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const nodeList = existingNodes
      .map((n) => `- "${n.title}" (${n.type})`)
      .join('\n');

    const userPrompt = action === 'suggest_connections'
      ? `I have a study canvas with these nodes:\n${nodeList}\n\nI'm currently looking at: "${nodeTitle}"\nContent: ${nodeContent || '(no content yet)'}\n\nSuggest one meaningful connection to an existing node, or suggest a new related concept node that would enrich this study map.`
      : `I have a node titled "${nodeTitle}" with content: ${nodeContent || '(no content yet)'}\n\nSuggest expanded content or a new related concept that would deepen understanding of this topic.`;

    const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 512,
        system: `You are a study assistant that helps students build concept maps. Respond ONLY with valid JSON matching this schema:
{
  "suggestion": "1-2 sentence explanation of the connection or suggestion",
  "relatedNodeTitle": "title of an existing node to connect to, or null",
  "newNodeSuggestion": { "title": "string", "content": "string", "type": "concept" } or null
}
Always provide either relatedNodeTitle OR newNodeSuggestion (or both). Be concise and educational.`,
        messages: [
          {
            role: 'user',
            content: userPrompt,
          },
        ],
        stream: false,
      }),
    });

    if (!anthropicRes.ok) {
      const errText = await anthropicRes.text();
      return new Response(errText, {
        status: anthropicRes.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const data = await anthropicRes.json() as {
      content: Array<{ type: string; text: string }>;
    };

    const text = data.content[0]?.text ?? '';

    // Parse JSON from response
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      // If parsing fails, return a structured fallback
      parsed = {
        suggestion: text.slice(0, 200),
        relatedNodeTitle: null,
        newNodeSuggestion: null,
      };
    }

    return new Response(JSON.stringify(parsed), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
