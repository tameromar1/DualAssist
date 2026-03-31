import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabase'
import { useChatStore } from '../store/chatStore'
import FlashcardRenderer from './FlashcardRenderer'
import QuizRenderer from './QuizRenderer'
import type { FlashcardData, QuizData } from '../types'
import type { ChatSession } from '../types'

type LibraryView = 'list' | 'flashcard' | 'quiz'

function getSubjectTag(title: string): string {
  const l = title.toLowerCase()
  if (l.includes('bio')) return 'BIOLOGY'
  if (l.includes('chem')) return 'CHEMISTRY'
  if (l.includes('phys')) return 'PHYSICS'
  if (l.includes('math')) return 'MATHEMATICS'
  if (l.includes('hist')) return 'HISTORY'
  if (l.includes('comp') || l.includes('code'))
    return 'CS'
  return 'GENERAL'
}

function cleanSessionTitle(title: string): string {
  const cleaned = title
    .replace(/^[#\-*`]+\s*/gm, '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/`[^`]*`/g, '')
    .replace(/---+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
}

function extractSubjectFromPrompt(text: string): string {
  // Try to find subject after keywords like "about", "on", "quiz me on"
  const m = text.match(/(?:about|on|for|regarding)\s+([a-zA-Z][a-zA-Z\s]{2,30}?)(?:\s*[?.!]|$)/i)
  if (m?.[1]) {
    const s = m[1].trim()
    return s.charAt(0).toUpperCase() + s.slice(1)
  }
  // Fall back to first 6 words stripped of question words
  const words = text.replace(/[^\w\s]/g, ' ').trim().split(/\s+/)
    .filter(w => !['give', 'me', 'a', 'an', 'the', 'create', 'make', 'generate', 'quiz', 'test', 'flashcard'].includes(w.toLowerCase()))
    .slice(0, 5).join(' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

async function loadSessionData(sessionId: string) {
  const { data } = await supabase
    .from('messages')
    .select('role, content')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: false })
    .limit(10)
  return data ?? []
}

function parseFlashcardData(
  messages: {role: string, content: string}[],
  fallbackTitle: string
): FlashcardData | null {
  for (const msg of messages) {
    if (msg.role !== 'assistant') continue
    try {
      const jsonMatch = msg.content.match(
        /\{[\s\S]*?"cards"[\s\S]*?\}/
      )
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])
        if (parsed.cards?.length) {
          return {
            ...parsed,
            topic: parsed.topic || fallbackTitle
          }
        }
      }
    } catch {}
    try {
      const arrMatch = msg.content.match(
        /\[[\s\S]*?"front"[\s\S]*?\]/
      )
      if (arrMatch) {
        const cards = JSON.parse(arrMatch[0])
        if (cards?.length) {
          return { type: 'flashcards', topic: fallbackTitle, cards }
        }
      }
    } catch {}
  }
  return null
}

function parseQuizData(
  messages: { role: string; content: string }[]
): QuizData | null {
  for (const msg of messages) {
    if (msg.role !== 'assistant') continue
    try {
      const jsonMatch = msg.content.match(
        /\{[\s\S]*"questions"[\s\S]*\}/
      )
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])
        if (parsed.questions?.length)
          return {
            type: 'quiz',
            topic: (parsed.topic as string) ?? '',
            questions: parsed.questions,
          }
      }
    } catch { /* continue */ }
  }
  return null
}

export default function NotesFlashcardsView() {
  const { sessions } = useChatStore()
  const [view, setView] = useState<LibraryView>('list')
  const [activeSession, setActiveSession] =
    useState<ChatSession | null>(null)
  const [flashcardData, setFlashcardData] =
    useState<FlashcardData | null>(null)
  const [quizData, setQuizData] =
    useState<QuizData | null>(null)
  const [flashcardTitle, setFlashcardTitle] = useState('')
  const [quizTitle, setQuizTitle] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sessionTopics, setSessionTopics] = useState<Map<string, string>>(new Map())

  const flashcardSessions = sessions.filter(s =>
    s.title.toLowerCase().includes('flashcard') ||
    s.title.toLowerCase().includes('card')
  )
  const quizSessions = sessions.filter(s =>
    s.title.toLowerCase().includes('quiz') ||
    s.title.toLowerCase().includes('test')
  )

  // Batch-preload session topics from JSON in assistant messages
  useEffect(() => {
    const allSessions = [...flashcardSessions, ...quizSessions]
    if (allSessions.length === 0) return
    let cancelled = false

    async function preload() {
      const ids = allSessions.map(s => s.id)
      const { data } = await supabase
        .from('messages')
        .select('session_id, role, content')
        .in('session_id', ids)
        .order('created_at', { ascending: false })
      if (cancelled) return

      // Group by session (keep max 10 per session)
      const bySession = new Map<string, { role: string; content: string }[]>()
      for (const msg of (data ?? []) as { session_id: string; role: string; content: string }[]) {
        const arr = bySession.get(msg.session_id) ?? []
        if (arr.length < 10) { arr.push({ role: msg.role, content: msg.content }); bySession.set(msg.session_id, arr) }
      }

      const topicMap = new Map<string, string>()
      for (const s of flashcardSessions) {
        const msgs = bySession.get(s.id) ?? []
        const parsed = parseFlashcardData(msgs, '')
        if (parsed?.topic) { topicMap.set(s.id, parsed.topic); continue }
        const userMsg = msgs.find(m => m.role === 'user')
        if (userMsg) { const sub = extractSubjectFromPrompt(userMsg.content); if (sub) topicMap.set(s.id, sub) }
      }
      for (const s of quizSessions) {
        const msgs = bySession.get(s.id) ?? []
        const parsed = parseQuizData(msgs)
        if (parsed?.topic) { topicMap.set(s.id, parsed.topic); continue }
        const userMsg = msgs.find(m => m.role === 'user')
        if (userMsg) { const sub = extractSubjectFromPrompt(userMsg.content); if (sub) topicMap.set(s.id, sub) }
      }
      setSessionTopics(topicMap)
    }

    void preload()
    return () => { cancelled = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flashcardSessions.length, quizSessions.length])

  async function openFlashcards(session: ChatSession) {
    setLoading(true)
    setError(null)
    setActiveSession(session)
    const messages = await loadSessionData(session.id)
    const data = parseFlashcardData(
      messages, cleanSessionTitle(session.title)
    )
    if (data) {
      setFlashcardData(data)
      setFlashcardTitle(data.topic || sessionTopics.get(session.id) || cleanSessionTitle(session.title))
      setView('flashcard')
    } else {
      setError(
        'Could not find flashcard data in this session.'
      )
    }
    setLoading(false)
  }

  async function openQuiz(session: ChatSession) {
    setLoading(true)
    setError(null)
    setActiveSession(session)
    const messages = await loadSessionData(session.id)
    const data = parseQuizData(messages)
    if (data) {
      setQuizData(data)
      setQuizTitle(data.topic || sessionTopics.get(session.id) || cleanSessionTitle(session.title))
      setView('quiz')
    } else {
      setError(
        'Could not find quiz data in this session.'
      )
    }
    setLoading(false)
  }

  function goBack() {
    setView('list')
    setActiveSession(null)
    setFlashcardData(null)
    setQuizData(null)
    setError(null)
  }

  const subjectTagStyle: React.CSSProperties = {
    background: 'rgba(250,185,131,0.1)',
    color: '#fab983',
    fontSize: '10px',
    padding: '3px 8px',
    borderRadius: '4px',
    fontFamily: "'Space Grotesk', sans-serif",
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    display: 'inline-block',
    marginBottom: '10px',
  }

  const cardStyle: React.CSSProperties = {
    padding: '20px',
    background: 'var(--surface-container-low)',
    border: '1px solid var(--outline-variant)',
    borderRadius: '12px',
    marginBottom: '8px',
    transition: 'border-color 200ms',
  }

  const flipBtnStyle: React.CSSProperties = {
    width: '100%',
    padding: '11px',
    background: 'linear-gradient(135deg, rgba(250,185,131,0.9), rgba(198,139,89,0.9))',
    color: '#1a1208',
    fontWeight: 700,
    borderRadius: '8px',
    border: 'none',
    cursor: 'pointer',
    fontFamily: 'Manrope, sans-serif',
    fontSize: '13px',
    boxShadow: '0 2px 12px rgba(250,185,131,0.25)',
    marginTop: '12px',
    transition: 'all 200ms',
  }

  const quizBtnStyle: React.CSSProperties = {
    width: '100%',
    padding: '11px',
    background: 'linear-gradient(135deg, rgba(250,185,131,0.9), rgba(198,139,89,0.9))',
    color: '#1a1208',
    fontWeight: 700,
    borderRadius: '8px',
    border: 'none',
    cursor: 'pointer',
    fontFamily: 'Manrope, sans-serif',
    fontSize: '13px',
    boxShadow: '0 2px 12px rgba(250,185,131,0.25)',
    marginTop: '12px',
    transition: 'all 200ms',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
  }

  // FLASHCARD VIEW
  if (view === 'flashcard' && flashcardData) {
    return (
      <div style={{
        flex: 1,
        minHeight: 0,
        height: '100%',
        overflowY: 'auto',
        padding: '32px 48px',
        background: 'var(--background)',
        boxSizing: 'border-box',
        paddingBottom: '40px',
        scrollbarWidth: 'thin',
        scrollbarColor: 'var(--outline-variant) transparent',
      }}>
        <div style={{ marginBottom: '32px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button
            onClick={goBack}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              fontFamily: 'Manrope, sans-serif', fontSize: '13px',
              color: 'var(--outline)', display: 'flex', alignItems: 'center',
              gap: '6px', padding: 0, flexShrink: 0,
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--primary)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--outline)' }}
          >← Back to Library</button>
          <span style={{ fontFamily: 'Newsreader, serif', fontSize: '20px', color: 'var(--on-surface)', fontStyle: 'italic' }}>
            {flashcardTitle}
          </span>
        </div>
        <FlashcardRenderer
          data={flashcardData}
          onReroll={() => goBack()}
        />
      </div>
    )
  }

  // QUIZ VIEW
  if (view === 'quiz' && quizData) {
    return (
      <div style={{
        flex: 1,
        minHeight: 0,
        height: '100%',
        overflowY: 'auto',
        padding: '32px 48px',
        background: 'var(--background)',
        boxSizing: 'border-box',
        paddingBottom: '40px',
        scrollbarWidth: 'thin',
        scrollbarColor: 'var(--outline-variant) transparent',
      }}>
        <div style={{ marginBottom: '32px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button
            onClick={goBack}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              fontFamily: 'Manrope, sans-serif', fontSize: '13px',
              color: 'var(--outline)', display: 'flex', alignItems: 'center',
              gap: '6px', padding: 0, flexShrink: 0,
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--primary)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--outline)' }}
          >← Back to Library</button>
          <span style={{ fontFamily: 'Newsreader, serif', fontSize: '20px', color: 'var(--on-surface)', fontStyle: 'italic' }}>
            {quizTitle}
          </span>
        </div>
        <QuizRenderer
          data={quizData}
          sessionId={activeSession?.id ?? null}
          onReroll={() => goBack()}
        />
      </div>
    )
  }

  // LIST VIEW
  return (
    <div style={{
      flex: 1,
      minHeight: 0,
      height: '100%',
      overflowY: 'auto',
      padding: '48px',
      background: 'var(--background)',
      boxSizing: 'border-box',
      paddingBottom: '40px',
      scrollbarWidth: 'thin',
      scrollbarColor: 'var(--outline-variant) transparent',
    }}>
      {/* Header */}
      <div style={{ marginBottom: '48px' }}>
        <h1 style={{
          fontFamily: 'Newsreader, serif',
          fontSize: '48px',
          fontWeight: 400,
          color: 'var(--on-surface)',
          lineHeight: 1.1,
          marginBottom: '12px',
        }}>
          My Library.
        </h1>
        <p style={{
          fontFamily: 'Manrope, sans-serif',
          fontSize: '14px',
          color: 'var(--outline)',
          lineHeight: 1.6,
        }}>
          Your flashcards and quizzes — ready when you are.
        </p>
      </div>

      {error && (
        <div style={{
          background: 'rgba(255,100,100,0.1)',
          border: '1px solid rgba(255,100,100,0.2)',
          borderRadius: '8px',
          padding: '12px 16px',
          marginBottom: '24px',
          fontFamily: 'Manrope, sans-serif',
          fontSize: '13px',
          color: '#ff8080',
        }}>
          {error}
        </div>
      )}

      {loading && (
        <div style={{
          textAlign: 'center',
          padding: '48px',
          fontFamily: 'Manrope, sans-serif',
          fontSize: '13px',
          color: 'var(--outline)',
        }}>
          Loading...
        </div>
      )}

      {!loading && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '48px',
          alignItems: 'start',
        }}>
          {/* LEFT — Flashcards */}
          <div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              marginBottom: '20px',
            }}>
              <h2 style={{
                fontFamily: 'Newsreader, serif',
                fontSize: '22px',
                fontWeight: 400,
                color: 'var(--on-surface)',
                margin: 0,
              }}>Flashcards</h2>
              <span style={{
                fontFamily: 'Space Grotesk, sans-serif',
                fontSize: '10px',
                color: 'var(--outline)',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
              }}>
                {flashcardSessions.length} DECKS
              </span>
            </div>

            {flashcardSessions.length === 0 ? (
              <p style={{
                fontFamily: 'Manrope, sans-serif',
                fontSize: '13px',
                color: 'var(--outline)',
                fontStyle: 'italic',
              }}>
                No flashcard sessions yet.
              </p>
            ) : (
              flashcardSessions.map(s => {
                const displayTitle = sessionTopics.get(s.id) ?? cleanSessionTitle(s.title)
                return (
                <div
                  key={s.id}
                  style={cardStyle}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement)
                      .style.borderColor =
                      'rgba(250,185,131,0.2)'
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement)
                      .style.borderColor =
                      'rgba(250,185,131,0.06)'
                  }}
                >
                  <div style={subjectTagStyle}>
                    {getSubjectTag(displayTitle)}
                  </div>
                  <p style={{
                    fontFamily: 'Newsreader, serif',
                    fontSize: '17px',
                    fontWeight: 400,
                    color: 'var(--on-surface)',
                    margin: '0 0 4px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {displayTitle}
                  </p>
                  <p style={{
                    fontFamily: 'Manrope, sans-serif',
                    fontSize: '11px',
                    color: 'var(--outline)',
                    margin: '0 0 12px',
                  }}>
                    {new Date(s.updated_at)
                      .toLocaleDateString()}
                    {' · Flashcard set'}
                  </p>
                  <button
                    style={flipBtnStyle}
                    onClick={() => openFlashcards(s)}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLElement)
                        .style.boxShadow =
                        '0 4px 20px rgba(250,185,131,0.4)'
                      ;(e.currentTarget as HTMLElement)
                        .style.transform =
                        'translateY(-1px)'
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLElement)
                        .style.boxShadow =
                        '0 2px 12px rgba(250,185,131,0.25)'
                      ;(e.currentTarget as HTMLElement)
                        .style.transform =
                        'translateY(0)'
                    }}
                  >
                    Flip Cards
                  </button>
                </div>
                )
              })
            )}
          </div>

          {/* RIGHT — Quizzes */}
          <div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              marginBottom: '20px',
            }}>
              <h2 style={{
                fontFamily: 'Newsreader, serif',
                fontSize: '22px',
                fontWeight: 400,
                color: 'var(--on-surface)',
                margin: 0,
              }}>Quizzes</h2>
              <span style={{
                fontFamily: 'Space Grotesk, sans-serif',
                fontSize: '10px',
                color: 'var(--outline)',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
              }}>
                {quizSessions.length} TOTAL
              </span>
            </div>

            {quizSessions.length === 0 ? (
              <p style={{
                fontFamily: 'Manrope, sans-serif',
                fontSize: '13px',
                color: 'var(--outline)',
                fontStyle: 'italic',
              }}>
                No quiz sessions yet.
              </p>
            ) : (
              quizSessions.map(s => {
                const displayTitle = sessionTopics.get(s.id) ?? cleanSessionTitle(s.title)
                return (
                <div
                  key={s.id}
                  style={cardStyle}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement)
                      .style.borderColor =
                      'rgba(250,185,131,0.2)'
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement)
                      .style.borderColor =
                      'rgba(250,185,131,0.06)'
                  }}
                >
                  <div style={subjectTagStyle}>
                    {getSubjectTag(displayTitle)}
                  </div>
                  <p style={{
                    fontFamily: 'Newsreader, serif',
                    fontSize: '17px',
                    fontWeight: 400,
                    color: 'var(--on-surface)',
                    margin: '0 0 4px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {displayTitle}
                  </p>
                  <p style={{
                    fontFamily: 'Manrope, sans-serif',
                    fontSize: '11px',
                    color: 'var(--outline)',
                    margin: '0 0 12px',
                  }}>
                    {new Date(s.updated_at)
                      .toLocaleDateString()}
                  </p>
                  <button
                    style={quizBtnStyle}
                    onClick={() => openQuiz(s)}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLElement).style.boxShadow =
                        '0 4px 20px rgba(250,185,131,0.4)'
                      ;(e.currentTarget as HTMLElement).style.transform =
                        'translateY(-1px)'
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLElement).style.boxShadow =
                        '0 2px 12px rgba(250,185,131,0.25)'
                      ;(e.currentTarget as HTMLElement).style.transform =
                        'translateY(0)'
                    }}
                  >
                    Start Quiz
                    <span
                      className="material-symbols-outlined"
                      style={{ fontSize: '16px' }}
                    >
                      arrow_forward
                    </span>
                  </button>
                </div>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
