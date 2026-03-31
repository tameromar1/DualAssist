// Supabase Edge Function — Judge0 Code Execution Proxy
// Stores JUDGE0_API_KEY and JUDGE0_HOST as Supabase secrets, never exposed to clients.
// Set secrets via: supabase secrets set JUDGE0_API_KEY=xxx JUDGE0_HOST=judge0-ce.p.rapidapi.com

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface SubmitRequest {
  language_id: number;
  source_code: string;
  stdin?: string;
}

interface Judge0Status {
  id: number;
  description: string;
}

interface Judge0Result {
  stdout?: string;
  stderr?: string;
  compile_output?: string;
  time?: string;
  memory?: number;
  status?: Judge0Status;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('JUDGE0_API_KEY');
    const host = Deno.env.get('JUDGE0_HOST') ?? 'judge0-ce.p.rapidapi.com';

    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'JUDGE0_API_KEY secret not configured in Supabase' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const { language_id, source_code, stdin } = await req.json() as SubmitRequest;

    if (!language_id || !source_code) {
      return new Response(
        JSON.stringify({ error: 'language_id and source_code are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const rapidHeaders = {
      'Content-Type': 'application/json',
      'X-RapidAPI-Key': apiKey,
      'X-RapidAPI-Host': host,
    };

    // Submit submission
    const submitRes = await fetch(
      `https://${host}/submissions?base64_encoded=false&wait=false`,
      {
        method: 'POST',
        headers: rapidHeaders,
        body: JSON.stringify({ language_id, source_code, stdin: stdin ?? '' }),
      },
    );

    if (!submitRes.ok) {
      const errText = await submitRes.text();
      return new Response(
        JSON.stringify({ error: `Judge0 submit failed: ${errText}` }),
        { status: submitRes.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const { token } = await submitRes.json() as { token: string };

    // Poll for result (max 15s)
    let result: Judge0Result | null = null;
    for (let i = 0; i < 15; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      try {
        const pollRes = await fetch(
          `https://${host}/submissions/${token}?base64_encoded=false`,
          { headers: rapidHeaders },
        );
        const data = await pollRes.json() as Judge0Result;
        result = data;
        // Status id > 2 means finished (3 = Accepted, 4+ = various errors)
        if (data.status && data.status.id > 2) break;
      } catch {
        // Network blip — keep polling
      }
    }

    if (!result) {
      return new Response(
        JSON.stringify({ error: 'Execution timed out' }),
        { status: 408, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    return new Response(JSON.stringify(result), {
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
