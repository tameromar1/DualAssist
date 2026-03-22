import { memo, useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, Check, Zap } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import type { Message, QuizData, FlashcardData } from '../types';
import QuizRenderer from './QuizRenderer';
import FlashcardRenderer from './FlashcardRenderer';

function tryParseQuiz(content: string): QuizData | null {
  let json = content.trim();
  // Strip markdown code fences: ```json ... ``` or ``` ... ```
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
        borderRadius: '12px',
        overflow: 'hidden',
        fontSize: '14px',
        border: '1px solid rgba(255,255,255,0.1)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      }}
    >
      {/* Header bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 16px',
          background: 'rgba(0,0,0,0.4)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <span style={{ fontSize: '12px', fontFamily: "'JetBrains Mono', monospace", color: 'rgba(255,255,255,0.4)' }}>{language}</span>
        <button
          onClick={handleCopy}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '12px',
            color: 'rgba(255,255,255,0.4)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            transition: 'color 0.15s',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.7)'; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.4)'; }}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <SyntaxHighlighter
        language={language}
        style={oneDark}
        customStyle={{
          margin: 0,
          padding: '16px',
          background: 'rgba(0,0,0,0.25)',
          fontSize: '13px',
          lineHeight: '1.6',
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

// ─── Markdown renderer for AI messages ───────────────────────────────────────

function MarkdownContent({ content, isStreaming }: { content: string; isStreaming?: boolean }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        // Paragraphs
        p({ children }) {
          return (
            <p style={{ marginBottom: '12px', lineHeight: '1.75', color: 'rgba(255,255,255,0.88)' }}>
              {children}
            </p>
          );
        },
        // Code — inline vs block
        code({ className, children }) {
          const match = /language-(\w+)/.exec(className ?? '');
          const codeStr = String(children).replace(/\n$/, '');
          if (match) {
            return <CodeBlock language={match[1]} code={codeStr} />;
          }
          return (
            <code
              style={{
                background: 'rgba(124,58,237,0.2)',
                border: '1px solid rgba(124,58,237,0.25)',
                borderRadius: '5px',
                padding: '2px 6px',
                fontSize: '13px',
                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                color: '#C4B5FD',
              }}
            >
              {children}
            </code>
          );
        },
        // Pre — wraps code blocks, let CodeBlock handle styling
        pre({ children }) {
          return <>{children}</>;
        },
        // Bold
        strong({ children }) {
          return (
            <strong style={{ fontWeight: 600, color: '#fff' }}>{children}</strong>
          );
        },
        // Italic
        em({ children }) {
          return <em style={{ color: 'rgba(255,255,255,0.75)', fontStyle: 'italic' }}>{children}</em>;
        },
        // Unordered list
        ul({ children }) {
          return (
            <ul
              style={{
                paddingLeft: '20px',
                marginBottom: '12px',
                lineHeight: '1.75',
                color: 'rgba(255,255,255,0.85)',
              }}
            >
              {children}
            </ul>
          );
        },
        // Ordered list
        ol({ children }) {
          return (
            <ol
              style={{
                paddingLeft: '20px',
                marginBottom: '12px',
                lineHeight: '1.75',
                color: 'rgba(255,255,255,0.85)',
              }}
            >
              {children}
            </ol>
          );
        },
        // List item
        li({ children }) {
          return (
            <li style={{ marginBottom: '4px', lineHeight: '1.75' }}>{children}</li>
          );
        },
        // Headers
        h1({ children }) {
          return (
            <h1 style={{ fontSize: '20px', fontWeight: 700, color: '#fff', marginBottom: '10px', marginTop: '20px' }}>
              {children}
            </h1>
          );
        },
        h2({ children }) {
          return (
            <h2 style={{ fontSize: '17px', fontWeight: 600, color: '#fff', marginBottom: '8px', marginTop: '18px' }}>
              {children}
            </h2>
          );
        },
        h3({ children }) {
          return (
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'rgba(255,255,255,0.9)', marginBottom: '6px', marginTop: '14px' }}>
              {children}
            </h3>
          );
        },
        // Blockquote
        blockquote({ children }) {
          return (
            <blockquote
              style={{
                borderLeft: '3px solid rgba(124,58,237,0.5)',
                paddingLeft: '14px',
                margin: '12px 0',
                color: 'rgba(255,255,255,0.6)',
                fontStyle: 'italic',
              }}
            >
              {children}
            </blockquote>
          );
        },
        // Horizontal rule
        hr() {
          return (
            <hr style={{ border: 'none', borderTop: '1px solid rgba(255,255,255,0.1)', margin: '16px 0' }} />
          );
        },
        // Links
        a({ href, children }) {
          return (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#A78BFA', textDecoration: 'underline', textUnderlineOffset: '3px' }}
            >
              {children}
            </a>
          );
        },
        // Table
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
            <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '1px solid rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.7)', fontWeight: 600, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {children}
            </th>
          );
        },
        td({ children }) {
          return (
            <td style={{ padding: '8px 12px', borderBottom: '1px solid rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.8)' }}>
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

  if (isUser) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}
      >
        <div
          style={{
            maxWidth: '70%',
            padding: '12px 18px',
            borderRadius: '18px 18px 4px 18px',
            background: 'rgba(124, 58, 237, 0.25)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            border: '1px solid rgba(124,58,237,0.3)',
            boxShadow: '0 4px 20px rgba(124,58,237,0.1)',
            color: 'rgba(255,255,255,0.95)',
            fontSize: '15px',
            lineHeight: '1.65',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {message.content}
        </div>
      </motion.div>
    );
  }

  // AI message — check for quiz/flashcard JSON, otherwise render markdown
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
      style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', width: '100%' }}
    >
      {/* DualAssist icon — hide for quiz/flashcard cards (they have their own header) */}
      {!quizData && !flashcardData && !isStructuredStreaming && (
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: '9px',
            background: 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 50%, #5B21B6 100%)',
            border: '1px solid rgba(167,139,250,0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            marginTop: '2px',
            boxShadow: '0 4px 12px rgba(124,58,237,0.3), inset 0 1px 0 rgba(255,255,255,0.15)',
          }}
        >
          <Zap size={13} color="#fff" />
        </div>
      )}

      {/* Message content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {quizData ? (
          <QuizRenderer data={quizData} sessionId={sessionId} onReroll={onReroll} />
        ) : flashcardData ? (
          <FlashcardRenderer data={flashcardData} onReroll={onFlashcardReroll} />
        ) : isFlashcardStreaming || isQuizStreaming ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'rgba(255,255,255,0.6)', fontSize: '14px' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={{ animation: 'spin 1s linear infinite', flexShrink: 0 }}>
              <circle cx="12" cy="12" r="10" stroke="rgba(124,58,237,0.3)" strokeWidth="3" />
              <path d="M12 2a10 10 0 0 1 10 10" stroke="#7C3AED" strokeWidth="3" strokeLinecap="round" />
            </svg>
            {isFlashcardStreaming ? 'Creating your flashcards...' : 'Creating your quiz...'}
          </div>
        ) : (
          <div style={{ fontSize: '15px', lineHeight: '1.75', color: 'rgba(255,255,255,0.88)' }}>
            {isStreaming && message.content.length === 0 ? (
              /* Typing dots while waiting for first token */
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', paddingTop: '4px' }}>
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: '#A78BFA',
                      display: 'inline-block',
                      animation: `typing-bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
                    }}
                  />
                ))}
              </span>
            ) : (
              <>
                <MarkdownContent content={message.content} isStreaming={isStreaming} />
                {isStreaming && (
                  <span
                    style={{
                      display: 'inline-block',
                      width: '8px',
                      height: '16px',
                      background: 'rgba(124,58,237,0.8)',
                      borderRadius: '2px',
                      marginLeft: '2px',
                      verticalAlign: 'middle',
                      animation: 'pulse 1s ease-in-out infinite',
                    }}
                  />
                )}
              </>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default memo(ChatMessageInner);
