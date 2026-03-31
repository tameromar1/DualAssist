// Supabase Edge Function — RAG Search
// Accepts a query string, generates a Voyage AI embedding (1024-dim),
// and returns the top matching syllabus chunks from the database.
//
// Required Supabase secrets:
//   VOYAGE_API_KEY         — from dash.voyageai.com
//   SUPABASE_SERVICE_ROLE_KEY — auto-injected by Supabase runtime
//   SUPABASE_URL              — auto-injected by Supabase runtime

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface RAGSearchRequest {
  query: string;
  subject?: string;
  matchCount?: number;
}

interface SyllabusChunk {
  id: string;
  subject: string;
  board: string;
  chapter: string | null;
  content: string;
  similarity: number;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // ── API key validation ────────────────────────────────────────────────────

    const voyageKey = Deno.env.get('VOYAGE_API_KEY');
    if (!voyageKey) {
      return new Response(
        JSON.stringify({ error: 'VOYAGE_API_KEY not set in Supabase secrets' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !supabaseServiceKey) {
      return new Response(
        JSON.stringify({ error: 'Supabase environment variables not available' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // ── Parse request ─────────────────────────────────────────────────────────

    const { query, subject, matchCount = 3 } = await req.json() as RAGSearchRequest;

    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: 'query is required and must be a non-empty string' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // ── Generate Voyage AI embedding ──────────────────────────────────────────

    const embeddingResponse = await fetch('https://api.voyageai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${voyageKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'voyage-2',
        input: query.trim(),
      }),
    });

    if (!embeddingResponse.ok) {
      const errText = await embeddingResponse.text();
      return new Response(
        JSON.stringify({ error: `Voyage AI error: ${errText}` }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const embeddingData = await embeddingResponse.json() as {
      data: Array<{ embedding: number[] }>;
    };
    const embedding = embeddingData.data[0].embedding;

    // ── Vector search via Supabase RPC ────────────────────────────────────────

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: chunks, error: dbError } = await supabase.rpc('search_syllabus', {
      query_embedding: embedding,
      subject_filter: subject ?? null,
      match_count: Math.min(matchCount, 10),
    });

    if (dbError) {
      return new Response(
        JSON.stringify({ error: `Database error: ${dbError.message}` }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const results = (chunks as SyllabusChunk[]) ?? [];

    return new Response(JSON.stringify({ results }), {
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
