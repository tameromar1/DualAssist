import { memo, useState } from 'react';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import type { Message, QuizData, FlashcardData } from '../types';
import QuizRenderer from './QuizRenderer';
import FlashcardRenderer from './FlashcardRenderer';
import { useAppStore } from '../store/appStore';

function tryParseQuiz(content: string): QuizData | null {
  let json = content.trim();
  const fenceMatch = /^```(?:json)?\s*\n?([\s\S]*?)\n?```\s*$/.exec(json);
  if (fenceMatch) {
    json = fenceMatch[1].trim();
  }
  if (!json.startsWith('{')) return null;
  try {
    const parsed = JSON.parse(json) as Record<string, unknown>;
    if (
      parsed.type === 'quiz' &&
      typeof parsed.topic === 'string' &&
      Array.isArray(parsed.questions) &&
      parsed.questions.length > 0
    ) {
      return parsed as unknown as QuizData;
    }
  } catch {
    // not JSON
  }
  return null;
}

function tryParseFlashcards(content: string): FlashcardData | null {
  let json = content.trim();
  const fenceMatch = /^```(?:json)?\s*\n?([\s\S]*?)\n?```\s*$/.exec(json);
  if (fenceMatch) json = fenceMatch[1].trim();
  if (!json.startsWith('{')) return null;
  try {
    const parsed = JSON.parse(json) as Record<string, unknown>;
    if (
      parsed.type === 'flashcards' &&
      typeof parsed.topic === 'string' &&
      Array.isArray(parsed.cards) &&
      parsed.cards.length > 0
    ) {
      return parsed as unknown as FlashcardData;
    }
  } catch {
    // not JSON
  }
  return null;
}

interface ChatMessageProps {
  message: Message;
  isStreaming?: boolean;
  sessionId: string | null;
  onReroll: () => void;
  onFlashcardReroll: (topic: string) => void;
}

// ─── Code block with copy button ────────────────────────────────────────────

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      style={{
        margin: '16px 0',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        border: '1px solid var(--outline-variant)',
        background: 'var(--surface-container-lowest)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 12px',
          background: 'var(--surface-container)',
          borderBottom: '1px solid rgba(81, 68, 59, 0.15)',
        }}
      >
        <span
          style={{
            fontSize: '11px',
            fontFamily: 'var(--font-mono)',
            color: 'var(--on-surface-variant)',
            background: 'rgba(81, 68, 59, 0.15)',
            padding: '2px 8px',
            borderRadius: 'var(--radius-sm)',
          }}
        >
          {language}
        </span>
        <button
          onClick={handleCopy}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '11px',
            color: 'var(--on-surface-variant)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            transition: 'var(--transition)',
            padding: '2px 6px',
            borderRadius: 'var(--radius-sm)',
            opacity: 0.6,
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '1'; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '0.6'; }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>
            {copied ? 'check' : 'content_copy'}
          </span>
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <SyntaxHighlighter
        language={language}
        style={vscDarkPlus}
        customStyle={{
          margin: 0,
          padding: '16px',
          background: '#0e0e0d',
          fontSize: '13px',
          lineHeight: '1.6',
          fontFamily: 'var(--font-mono)',
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

// ─── Markdown renderer for AI messages ───────────────────────────────────────

function MarkdownContent({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[[rehypeKatex, { throwOnError: false, errorColor: 'var(--on-surface-variant)' }]]}
      components={{
        p({ children }) {
          return (
            <p style={{ marginBottom: '16px', lineHeight: '1.75', color: 'var(--on-surface)' }}>
              {children}
            </p>
          );
        },
        code({ className, children }) {
          const match = /language-(\w+)/.exec(className ?? '');
          const codeStr = String(children).replace(/\n$/, '');
          if (match) {
            return <CodeBlock language={match[1]} code={codeStr} />;
          }
          return (
            <code
              style={{
                background: 'rgba(81, 68, 59, 0.2)',
                borderRadius: 'var(--radius-sm)',
                padding: '2px 6px',
                fontSize: '13px',
                fontFamily: 'var(--font-mono)',
                color: 'var(--primary)',
              }}
            >
              {children}
            </code>
          );
        },
        pre({ children }) {
          return <>{children}</>;
        },
        strong({ children }) {
          return (
            <strong style={{ color: 'var(--primary-fixed, #ffdcc2)' }}>{children}</strong>
          );
        },
        em({ children }) {
          return <em style={{ color: 'var(--on-surface-variant)', fontStyle: 'italic' }}>{children}</em>;
        },
        mark({ children }) {
          return (
            <mark style={{ background: 'rgba(250, 185, 131, 0.15)', color: 'inherit', borderRadius: '3px', padding: '1px 3px' }}>
              {children}
            </mark>
          );
        },
        ul({ children }) {
          return (
            <ul style={{ paddingLeft: '0', marginBottom: '16px', lineHeight: '1.75', color: 'var(--on-surface)', listStyle: 'none' }}>
              {children}
            </ul>
          );
        },
        ol({ children }) {
          return (
            <ol style={{ paddingLeft: '0', marginBottom: '16px', lineHeight: '1.75', color: 'var(--on-surface)', listStyle: 'none', counterReset: 'item' }}>
              {children}
            </ol>
          );
        },
        li({ children }) {
          return (
            <li style={{ marginBottom: '16px', lineHeight: '1.75', display: 'flex', gap: '16px' }}>
              {children}
            </li>
          );
        },
        h1({ children }) {
          return (
            <h1 style={{ fontSize: '24px', fontFamily: 'var(--font-headline)', color: 'var(--on-surface-variant)', marginBottom: '16px', marginTop: '20px' }}>
              {children}
            </h1>
          );
        },
        h2({ children }) {
          return (
            <h2 style={{ fontSize: '20px', fontFamily: 'var(--font-headline)', color: 'var(--on-surface-variant)', marginBottom: '12px', marginTop: '18px' }}>
              {children}
            </h2>
          );
        },
        h3({ children }) {
          return (
            <h3 style={{ fontSize: '17px', fontFamily: 'var(--font-headline)', color: 'var(--on-surface-variant)', marginBottom: '8px', marginTop: '14px' }}>
              {children}
            </h3>
          );
        },
        blockquote({ children }) {
          return (
            <blockquote
              style={{
                borderLeft: '3px solid var(--primary-container)',
                paddingLeft: '14px',
                margin: '12px 0',
                color: 'var(--on-surface-variant)',
                fontStyle: 'italic',
              }}
            >
              {children}
            </blockquote>
          );
        },
        hr() {
          return (
            <hr style={{ border: 'none', borderTop: '1px solid rgba(81, 68, 59, 0.2)', margin: '16px 0' }} />
          );
        },
        a({ href, children }) {
          return (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--primary)', textDecoration: 'underline', textUnderlineOffset: '3px' }}
            >
              {children}
            </a>
          );
        },
        table({ children }) {
          return (
            <div style={{ overflowX: 'auto', marginBottom: '12px' }}>
              <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '14px' }}>
                {children}
              </table>
            </div>
          );
        },
        th({ children }) {
          return (
            <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '1px solid rgba(81, 68, 59, 0.25)', color: 'var(--on-surface-variant)', fontWeight: 600, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {children}
            </th>
          );
        },
        td({ children }) {
          return (
            <td style={{ padding: '8px 12px', borderBottom: '1px solid rgba(81, 68, 59, 0.1)', color: 'var(--on-surface)' }}>
              {children}
            </td>
          );
        },
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

function ChatMessageInner({ message, isStreaming, sessionId, onReroll, onFlashcardReroll }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const user = useAppStore((s) => s.user);
  const [copiedNote, setCopiedNote] = useState(false);

  const handleCopyToNotes = async (text: string) => {
    if (user?.id) {
      const { useNotesStore } = await import('../store/notesStore');
      const { toast } = await import('../store/toastStore');
      const firstLine = text.split('\n')[0].replace(/^#+\s*/, '').slice(0, 50);
      const title = firstLine || `Note from Chat — ${new Date().toLocaleDateString()}`;
      const note = await useNotesStore.getState().createNote(title, text);
      if (note) {
        toast.success('Saved to Notes');
      } else {
        toast.error('Failed to save note');
      }
    } else {
      await navigator.clipboard.writeText(text);
    }
    setCopiedNote(true);
    setTimeout(() => setCopiedNote(false), 2000);
  };

  if (isUser) {
    const displayText = message.content.replace(/^\[Attached: [^\]]+\]\n\n/, '');
    const hasImage = !!(message.file_type?.startsWith('image/') && message.file_url);
    const hasNonImageFile = !!(message.file_type && !message.file_type.startsWith('image/') && message.file_url);
    const fileTypeBadge = hasNonImageFile
      ? (message.file_type?.split('/')[1]?.toUpperCase() ?? 'FILE')
      : null;
    const userName = user?.display_name?.split(' ')[0] ?? 'You';

    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        style={{ display: 'flex', justifyContent: 'flex-end', marginLeft: '96px' }}
      >
        <div
          style={{
            background: 'var(--surface-container-high)',
            padding: '24px',
            borderRadius: 'var(--radius-xl)',
            border: '1px solid rgba(81, 68, 59, 0.1)',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            position: 'relative',
            maxWidth: '100%',
          }}
        >
          {/* Floating name label */}
          <div
            style={{
              position: 'absolute',
              top: '-10px',
              right: '24px',
              background: 'var(--surface)',
              padding: '0 8px',
              fontSize: '10px',
              fontFamily: 'var(--font-label)',
              color: 'var(--outline)',
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
            }}
          >
            {userName}
          </div>
          {hasImage && (
            <img
              src={message.file_url!}
              alt=""
              style={{
                display: 'block',
                width: '100%',
                maxWidth: '260px',
                maxHeight: '180px',
                height: 'auto',
                objectFit: 'cover',
                borderRadius: '10px',
                border: '1px solid rgba(81,68,59,0.2)',
                marginBottom: displayText ? '8px' : 0,
              }}
            />
          )}
          {fileTypeBadge && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                background: 'rgba(81, 68, 59, 0.2)',
                border: '1px solid rgba(81, 68, 59, 0.25)',
                borderRadius: '6px',
                padding: '4px 8px',
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--on-surface-variant)',
                marginBottom: displayText ? '12px' : 0,
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '12px' }}>description</span>
              {fileTypeBadge}
            </div>
          )}
          {displayText && (
            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontStyle: 'italic',
                opacity: 0.9,
                color: 'var(--on-surface)',
                lineHeight: '1.65',
                margin: 0,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {displayText}
            </p>
          )}
        </div>
      </motion.div>
    );
  }

  // AI message — check for quiz/flashcard JSON
  const quizData = !isStreaming && message.content ? tryParseQuiz(message.content) : null;
  const flashcardData = !isStreaming && !quizData && message.content ? tryParseFlashcards(message.content) : null;
  const c = message.content;
  const isFlashcardStreaming =
    isStreaming && (c.includes('flashcard') || c.includes('flash_card') || c.includes('"flashcards"'));
  const isQuizStreaming =
    isStreaming &&
    !isFlashcardStreaming &&
    (c.includes('"quiz"') || c.includes('"type": "quiz"') || c.trimStart().startsWith('{'));
  const isStructuredStreaming = isFlashcardStreaming || isQuizStreaming;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginRight: '48px' }}
    >
      {/* Header row: icon + label */}
      {!quizData && !flashcardData && !isStructuredStreaming && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(250, 185, 131, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <span
              className="material-symbols-outlined"
              style={{
                fontSize: '16px',
                color: 'var(--primary)',
                fontVariationSettings: "'FILL' 1",
              }}
            >
              auto_fix_high
            </span>
          </div>
          <span
            style={{
              fontFamily: 'var(--font-label)',
              fontSize: '12px',
              letterSpacing: '0.15em',
              color: 'var(--primary)',
              textTransform: 'uppercase',
            }}
          >
            DualAssist AI
          </span>
        </div>
      )}

      {/* Message content */}
      <div>
        {quizData ? (
          <QuizRenderer data={quizData} sessionId={sessionId} onReroll={onReroll} />
        ) : flashcardData ? (
          <FlashcardRenderer data={flashcardData} onReroll={onFlashcardReroll} />
        ) : isFlashcardStreaming || isQuizStreaming ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--on-surface-variant)', fontSize: '14px' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={{ animation: 'spin 1s linear infinite', flexShrink: 0 }}>
              <circle cx="12" cy="12" r="10" stroke="rgba(250, 185, 131, 0.2)" strokeWidth="3" />
              <path d="M12 2a10 10 0 0 1 10 10" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" />
            </svg>
            {isFlashcardStreaming ? 'Creating your flashcards...' : 'Creating your quiz...'}
          </div>
        ) : (
          <div
            style={{
              background: 'var(--surface-container-lowest)',
              padding: '32px',
              borderRadius: 'var(--radius-lg)',
              borderLeft: '2px solid var(--primary-container)',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            }}
          >
            {/* AI prose content */}
            <div
              className="ai-prose"
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: '15px',
                lineHeight: '1.75',
                color: 'var(--on-surface)',
              }}
            >
              {isStreaming && message.content.length === 0 ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', paddingTop: '4px' }}>
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      style={{
                        width: '6px',
                        height: '6px',
                        borderRadius: '50%',
                        background: 'var(--primary)',
                        display: 'inline-block',
                        animation: `typing-bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
                      }}
                    />
                  ))}
                </span>
              ) : (
                <>
                  {isStreaming ? (
                    <pre
                      className="ai-stream"
                      style={{
                        whiteSpace: 'pre-wrap',
                        color: 'var(--on-surface)',
                        fontSize: '15px',
                        lineHeight: '1.75',
                        margin: 0,
                        wordBreak: 'break-word',
                        fontFamily: 'var(--font-body)',
                      }}
                    >
                      {message.content}
                    </pre>
                  ) : (
                    <MarkdownContent content={message.content} />
                  )}
                  {isStreaming && (
                    <span
                      style={{
                        display: 'inline-block',
                        width: '8px',
                        height: '16px',
                        background: 'var(--primary)',
                        borderRadius: '2px',
                        marginLeft: '2px',
                        verticalAlign: 'middle',
                        animation: 'pulse 1s ease-in-out infinite',
                        opacity: 0.7,
                      }}
                    />
                  )}
                </>
              )}
            </div>

            {/* Bottom action bar (only after streaming is done) */}
            {!isStreaming && message.content.length > 0 && !quizData && !flashcardData && (
              <div
                style={{
                  marginTop: '32px',
                  paddingTop: '24px',
                  borderTop: '1px solid rgba(81, 68, 59, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', gap: '16px' }}>
                  <button
                    onClick={() => void handleCopyToNotes(message.content)}
                    style={{
                      fontSize: '12px',
                      fontFamily: 'var(--font-label)',
                      color: 'var(--outline)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      transition: 'color 200ms',
                      padding: 0,
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--primary)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--outline)'; }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                      {copiedNote ? 'check' : 'content_copy'}
                    </span>
                    {copiedNote ? 'Copied!' : 'Copy to Notes'}
                  </button>
                  <button
                    style={{
                      fontSize: '12px',
                      fontFamily: 'var(--font-label)',
                      color: 'var(--outline)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      transition: 'color 200ms',
                      padding: 0,
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--primary)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--outline)'; }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>bookmark</span>
                    Reference
                  </button>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    style={{
                      padding: '8px',
                      borderRadius: 'var(--radius-full)',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--outline)',
                      transition: 'all 200ms',
                      display: 'flex',
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.background = 'var(--surface-container)';
                      (e.currentTarget as HTMLButtonElement).style.color = 'var(--primary)';
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
                      (e.currentTarget as HTMLButtonElement).style.color = 'var(--outline)';
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>thumb_up</span>
                  </button>
                  <button
                    style={{
                      padding: '8px',
                      borderRadius: 'var(--radius-full)',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--outline)',
                      transition: 'all 200ms',
                      display: 'flex',
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.background = 'var(--surface-container)';
                      (e.currentTarget as HTMLButtonElement).style.color = 'var(--error)';
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
                      (e.currentTarget as HTMLButtonElement).style.color = 'var(--outline)';
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>thumb_down</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default memo(ChatMessageInner);
