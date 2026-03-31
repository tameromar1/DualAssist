-- ============================================================
-- DualAssist RAG System — Database Setup
-- Run this in Supabase SQL Editor before processing syllabi.
-- ============================================================


-- 1. Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;


-- 2. Drop existing table for clean setup
DROP TABLE IF EXISTS syllabus_chunks CASCADE;


-- 3. Create syllabus_chunks table
CREATE TABLE syllabus_chunks (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  subject     TEXT        NOT NULL,
  board       TEXT        NOT NULL,
  level       TEXT        NOT NULL DEFAULT 'IGCSE',
  source_file TEXT        NOT NULL,
  chapter     TEXT,
  content     TEXT        NOT NULL,
  type        TEXT        DEFAULT 'syllabus',
  embedding   vector(1024),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);


-- 4. ivfflat index for fast cosine similarity search
CREATE INDEX ON syllabus_chunks
  USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);


-- 5. Enable Row Level Security
ALTER TABLE syllabus_chunks ENABLE ROW LEVEL SECURITY;


-- 6. Policy: authenticated users can read all rows
CREATE POLICY "Anyone can read syllabus chunks"
  ON syllabus_chunks
  FOR SELECT
  TO authenticated
  USING (true);


-- 7. search_syllabus function
CREATE OR REPLACE FUNCTION search_syllabus(
  query_embedding vector(1024),
  subject_filter  TEXT DEFAULT NULL,
  match_count     INT  DEFAULT 3
)
RETURNS TABLE (
  id         UUID,
  subject    TEXT,
  board      TEXT,
  chapter    TEXT,
  content    TEXT,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    sc.id,
    sc.subject,
    sc.board,
    sc.chapter,
    sc.content,
    1 - (sc.embedding <=> query_embedding) AS similarity
  FROM syllabus_chunks sc
  WHERE
    subject_filter IS NULL
    OR sc.subject ILIKE '%' || subject_filter || '%'
  ORDER BY sc.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
