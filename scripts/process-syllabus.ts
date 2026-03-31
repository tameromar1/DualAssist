/**
 * scripts/process-syllabus.ts
 *
 * Reads PDF files from scripts/syllabi/, processes them page-by-page
 * in batches of 10 to avoid heap exhaustion, generates Voyage AI
 * embeddings (1024-dim), and inserts into syllabus_chunks in Supabase.
 *
 * Usage:
 *   npm run process-syllabus
 *
 * Required env vars (in .env at project root):
 *   VITE_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY   ← service-role key (bypasses RLS)
 *   VOYAGE_API_KEY
 *
 * PDF file naming convention (hyphens or underscores both work):
 *   cambridge-igcse-biology-0610.pdf
 *   cambridge-igcse-physics-0625.pdf
 *   edexcel-mathematics-igcse.pdf
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

// pdf-parse is CommonJS — must use createRequire in an ESM project
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse') as (
  buf: Buffer
) => Promise<{ text: string; numpages: number }>;

declare const global: { gc?: () => void };

// ─── Config ──────────────────────────────────────────────────────────────────

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load .env manually — no dotenv dependency needed
const envPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf-8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const value = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

const SUPABASE_URL       = process.env.VITE_SUPABASE_URL        ?? '';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
const VOYAGE_API_KEY     = process.env.VOYAGE_API_KEY            ?? '';
const SYLLABI_DIR        = path.resolve(__dirname, 'syllabi');

const CHUNK_SIZE    = 1600; // ~400 tokens @ 4 chars/token
const CHUNK_OVERLAP = 200;
const PAGE_BATCH    = 10;   // pages processed per batch to limit memory

// ─── Validation ───────────────────────────────────────────────────────────────

function validateConfig(): void {
  const missing: string[] = [];
  if (!SUPABASE_URL)         missing.push('VITE_SUPABASE_URL');
  if (!SUPABASE_SERVICE_KEY) missing.push('SUPABASE_SERVICE_ROLE_KEY');
  if (!VOYAGE_API_KEY)       missing.push('VOYAGE_API_KEY');
  if (missing.length > 0) {
    console.error(`\n❌ Missing environment variables: ${missing.join(', ')}`);
    console.error('   Add them to your .env file at the project root.\n');
    process.exit(1);
  }
}

// ─── Filename Parsing ─────────────────────────────────────────────────────────

interface SyllabusConfig {
  board: string;
  subject: string;
  level: string;
  file: string;
  type: 'syllabus' | 'formula_booklet';
}

const SUBJECT_MAP: Record<string, string> = {
  biology:          'Biology',
  chemistry:        'Chemistry',
  physics:          'Physics',
  mathematics:      'Mathematics',
  maths:            'Mathematics',
  'computer-science': 'Computer Science',
  'computer_science': 'Computer Science',
  english:          'English Language',
};

function parseFilename(filename: string): SyllabusConfig {
  const base = path.basename(filename, '.pdf').toLowerCase();

  // Detect formula booklets / data books
  const isFormula = base.includes('databook') || base.includes('formula');
  const type: 'syllabus' | 'formula_booklet' = isFormula ? 'formula_booklet' : 'syllabus';

  // Detect board
  let board = 'cambridge';
  if (base.includes('edexcel'))    board = 'edexcel';
  else if (base.includes('aqa'))   board = 'oxford_aqa';

  // Detect level
  let level = 'IGCSE';
  if (base.includes('alevel') || base.includes('a-level') || base.includes('a_level')) {
    level = 'A-Level';
  } else if (base.includes('as-level') || base.includes('as_level')) {
    level = 'AS-Level';
  }

  // Detect subject — check each known keyword against the filename
  let subject = 'General';
  for (const [keyword, label] of Object.entries(SUBJECT_MAP)) {
    if (base.includes(keyword)) {
      subject = label;
      break;
    }
  }

  return { board, subject, level, file: filename, type };
}

// ─── Text Chunking ────────────────────────────────────────────────────────────

function splitIntoChunks(text: string): string[] {
  const chunks: string[] = [];
  const normalized = text.replace(/\s+/g, ' ').trim();
  // Always advance by at least this much to guarantee forward progress
  const minAdvance = CHUNK_SIZE - CHUNK_OVERLAP; // 1400 chars

  let start = 0;
  while (start < normalized.length) {
    const end = start + CHUNK_SIZE;
    let chunk = normalized.slice(start, end);

    // Prefer breaking at a sentence boundary (only when not at the end)
    if (end < normalized.length) {
      const lastPeriod = chunk.lastIndexOf('. ');
      if (lastPeriod > CHUNK_SIZE * 0.6) {
        chunk = chunk.slice(0, lastPeriod + 1);
      }
    }

    if (chunk.trim().length > 50) {
      chunks.push(chunk.trim());
    }

    // Always advance by at least minAdvance to prevent infinite loops
    // when a sentence-break produces a chunk shorter than CHUNK_OVERLAP
    start += Math.max(chunk.length - CHUNK_OVERLAP, minAdvance);
    if (start >= normalized.length) break;
  }

  return chunks;
}

// ─── Voyage AI Embeddings ─────────────────────────────────────────────────────

async function generateEmbedding(text: string): Promise<number[]> {
  const response = await fetch('https://api.voyageai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${VOYAGE_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ model: 'voyage-2', input: text }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Voyage AI error ${response.status}: ${err}`);
  }

  const data = await response.json() as { data: Array<{ embedding: number[] }> };
  return data.data[0].embedding;
}

// ─── Embed + Insert (batched, 5 concurrent) ───────────────────────────────────

let totalInserted = 0;
let totalErrors   = 0;

async function embedAndInsertChunks(
  chunks: string[],
  config: SyllabusConfig,
  supabase: SupabaseClient,
): Promise<void> {
  for (let i = 0; i < chunks.length; i += 5) {
    const batch = chunks.slice(i, i + 5);

    await Promise.all(batch.map(async (chunk) => {
      try {
        const embedding = await generateEmbedding(chunk);
        const { error } = await supabase.from('syllabus_chunks').insert({
          subject:     config.subject,
          board:       config.board,
          level:       config.level,
          source_file: config.file,
          type:        config.type,
          content:     chunk,
          embedding,
        });

        if (error) {
          console.error(`\n    DB error: ${error.message}`);
          totalErrors++;
        } else {
          totalInserted++;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`\n    Embed error: ${msg}`);
        totalErrors++;
      }
    }));

    // Small pause between embed batches to respect rate limits
    await new Promise(r => setTimeout(r, 100));
  }
}

// ─── PDF Processing (page batches) ───────────────────────────────────────────

async function processFile(
  supabase: SupabaseClient,
  filePath: string,
): Promise<void> {
  const filename = path.basename(filePath);
  const config   = parseFilename(filename);

  console.log(`\n  Processing: ${filename}`);
  console.log(`    Board: ${config.board} | Subject: ${config.subject} | Level: ${config.level} | Type: ${config.type}`);

  const buffer = fs.readFileSync(filePath);
  const parsed = await pdfParse(buffer);
  const totalPages = parsed.numpages;

  console.log(`    ${totalPages} pages, ${parsed.text.length} characters extracted`);

  // Split full text into page-sized slices for batch processing
  // pdf-parse gives us all text at once; we chunk it into PAGE_BATCH-worth sections
  // to keep memory tidy between embed batches.
  const pageChunkSize = Math.ceil(parsed.text.length / totalPages) * PAGE_BATCH;
  const textSlices: string[] = [];
  for (let i = 0; i < parsed.text.length; i += pageChunkSize) {
    textSlices.push(parsed.text.slice(i, i + pageChunkSize));
  }

  // Release the full parsed text buffer immediately
  (parsed as { text: string }).text = '';
  if (global.gc) global.gc();

  for (let i = 0; i < textSlices.length; i++) {
    const chunks = splitIntoChunks(textSlices[i]);
    await embedAndInsertChunks(chunks, config, supabase);
    textSlices[i] = ''; // release slice
    if (global.gc) global.gc();
    console.log(`    Batch ${i + 1}/${textSlices.length} done  (inserted: ${totalInserted}, errors: ${totalErrors})`);
    await new Promise(r => setTimeout(r, 200));
  }
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  console.log('\n=== DualAssist Syllabus Processor (Voyage AI) ===\n');
  validateConfig();

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

  if (!fs.existsSync(SYLLABI_DIR)) {
    console.error(`❌ syllabi directory not found: ${SYLLABI_DIR}`);
    console.error('   Create scripts/syllabi/ and place your PDF files there.\n');
    process.exit(1);
  }

  const pdfFiles = fs
    .readdirSync(SYLLABI_DIR)
    .filter(f => f.toLowerCase().endsWith('.pdf'))
    .map(f => path.join(SYLLABI_DIR, f));

  if (pdfFiles.length === 0) {
    console.error('❌ No PDF files found in scripts/syllabi/');
    console.error('   Name them like: cambridge-igcse-biology-0610.pdf\n');
    process.exit(1);
  }

  console.log(`Found ${pdfFiles.length} PDF file(s):`);
  pdfFiles.forEach(f => console.log(`  • ${path.basename(f)}`));

  for (const file of pdfFiles) {
    totalInserted = 0;
    totalErrors   = 0;
    await processFile(supabase, file);
    console.log(`  ✓ File complete — ${totalInserted} chunks inserted, ${totalErrors} errors\n`);
  }

  console.log('✓ All files processed.\n');
}

main().catch(err => {
  console.error('\n❌ Fatal error:', err);
  process.exit(1);
});
