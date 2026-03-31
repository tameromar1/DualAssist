import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../store/appStore';
import { useChat } from '../hooks/useChat';
import { processFile, getAcceptString, isFileAccepted } from '../lib/fileProcessor';
import type { ProcessedFile } from '../lib/fileProcessor';
import ChatMessage from './ChatMessage';
import FileChip from './FileChip';
import MaterialActions from './MaterialActions';
import NotesFlashcardsView from './NotesFlashcardsView';

// ── Bento card data ──────────────────────────────────────────────────────────

const BENTO_CARDS = [
  {
    id: 'quiz',
    title: 'Quiz Mode',
    description: 'Test your knowledge with AI-generated assessments tailored to your current curriculum.',
    icon: 'quiz',
    badge: 'New',
    span: 8,
    cta: 'Launch Assessment',
    ctaIcon: 'arrow_forward',
    decorativeIcon: 'lightbulb',
    prompt: 'Quiz me about',
  },
  {
    id: 'summarize',
    title: 'Summarize',
    description: 'Turn long lectures into concise, actionable notes and key takeaways.',
    icon: 'auto_awesome',
    span: 4,
    bottomIcon: 'add_circle',
    prompt: 'Summarize',
  },
  {
    id: 'explain',
    title: 'Explain',
    description: 'Get simplified breakdowns of complex concepts using first-principles thinking.',
    icon: 'psychology',
    span: 4,
    bottomIcon: 'forum',
    prompt: 'Explain',
  },
  {
    id: 'flashcards',
    title: 'Flashcards',
    description: 'Active recall practice for long-term retention via spaced repetition.',
    icon: 'style',
    span: 4,
    bottomIcon: 'history',
    prompt: 'Create flashcards about',
  },
  {
    id: 'notes',
    title: 'Notes',
    description: 'A visual canvas to connect ideas and build your second brain.',
    icon: 'edit_note',
    badge: 'New',
    span: 4,
    bottomIcon: 'draw',
    bottomLabel: 'Open Canvas',
  },
] as const;

export default function StudyMode() {
  const studyView = useAppStore((s) => s.studyView);
  const user = useAppStore((s) => s.user);
  const { messages, isStreaming, sendMessage, sendSilentMessage, stopStreaming, activeSessionId, setMaterial, sessions } = useChat();
  const [inputValue, setInputValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [processedFile, setProcessedFile] = useState<ProcessedFile | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showMaterialActions, setShowMaterialActions] = useState(false);

  const showWelcome = activeSessionId === null && messages.length === 0;

  // Get session title for the header
  const activeSession = sessions.find((s) => s.id === activeSessionId);
  const sessionTitle = activeSession?.title ?? 'New Conversation';

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  // ── Quiz / Flashcard format instructions ─────────────────────────────────────
  const QUIZ_FORMAT_INSTRUCTION = `\n\nIMPORTANT: You MUST respond with ONLY a valid JSON object — no text before, after, or around it. Do NOT wrap in markdown code fences. Do NOT write \`\`\`json. Just output the raw JSON object directly. Use this exact schema:
{
  "type": "quiz",
  "topic": "<topic name>",
  "questions": [
    {
      "id": 1,
      "question": "Full question text?",
      "options": ["A) first option", "B) second option", "C) third option", "D) fourth option"],
      "correct": 0,
      "explanation": "Brief explanation of why the correct answer is right."
    }
  ]
}
Generate exactly 5 questions. The "correct" field is the zero-based index (0–3) of the correct option.`;

  const FLASHCARD_FORMAT_INSTRUCTION = `\n\nIMPORTANT: You MUST respond with ONLY a valid JSON object — no text before, after, or around it. Do NOT wrap in markdown code fences. Do NOT write \`\`\`json. Just output the raw JSON object directly. Use this exact schema:
{
  "type": "flashcards",
  "topic": "<topic name>",
  "cards": [
    {
      "id": 1,
      "front": "Term or concept",
      "back": "Clear, concise definition or explanation"
    }
  ]
}
Generate exactly 8 flashcards covering the key concepts.`;

  const isQuizRequest = (text: string) =>
    /quiz|test me|mcq|multiple.?choice|practice questions|ask me questions|generate questions/i.test(text);

  const isFlashcardRequest = (text: string) =>
    /flashcard|flash card|flash-card|key terms|key concepts|vocab|vocabulary|make cards|study cards/i.test(text);

  const handleSend = useCallback(
    (overrideContent?: string) => {
      const content = overrideContent ?? inputValue.trim();
      if (!content || isStreaming) return;

      let apiOverride: string | undefined;
      if (isQuizRequest(content)) {
        apiOverride = content + QUIZ_FORMAT_INSTRUCTION;
      } else if (isFlashcardRequest(content)) {
        apiOverride = content + FLASHCARD_FORMAT_INSTRUCTION;
      }

      sendMessage(content, processedFile ?? undefined, attachedFile ?? undefined, apiOverride);
      setInputValue('');
      setAttachedFile(null);
      setProcessedFile(null);
      setShowMaterialActions(false);
      setMaterial(null);

      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [inputValue, isStreaming, sendMessage, processedFile, attachedFile, setMaterial],
  );

  const handleReroll = useCallback(() => {
    handleSend('Quiz me');
  }, [handleSend]);

  const handleFlashcardReroll = useCallback((topic: string) => {
    void sendSilentMessage(
      `Generate a completely new set of flashcards on ${topic} that are different from the ones you just created. Do not repeat any of the same terms or concepts from the previous set.` +
      FLASHCARD_FORMAT_INSTRUCTION,
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sendSilentMessage]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 200) + 'px';
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isFileAccepted(file)) {
      alert('Unsupported file type. Please upload .txt, .pdf, .jpg, or .png files.');
      return;
    }

    setAttachedFile(file);
    setIsProcessing(true);
    setShowMaterialActions(false);

    try {
      const result = await processFile(file);
      setProcessedFile(result);
      setIsProcessing(false);

      if (result.extractedText || result.base64Data) {
        setShowMaterialActions(true);
        if (result.extractedText) setMaterial(result.extractedText);
      }
    } catch {
      setIsProcessing(false);
      setAttachedFile(null);
      alert('Failed to process file. Please try again.');
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveFile = () => {
    setAttachedFile(null);
    setProcessedFile(null);
    setShowMaterialActions(false);
    setMaterial(null);
  };

  const handleMaterialAction = (prompt: string) => {
    if (!prompt) {
      setShowMaterialActions(false);
      textareaRef.current?.focus();
      return;
    }
    handleSend(prompt + (processedFile?.extractedText ?? ''));
  };

  const canSend = (inputValue.trim().length > 0 || !!processedFile) && !isStreaming;

  if (studyView === 'library') {
    return (
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        <NotesFlashcardsView />
      </div>
    );
  }

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--surface)',
        position: 'relative',
        overflow: 'clip',
      }}
    >
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={getAcceptString()}
        onChange={handleFileSelect}
        style={{ display: 'none' }}
      />

      {/* ── Scrollable content area ── */}
      <div
        style={{
          overflowY: 'scroll',
          flex: 1,
          minHeight: 0,
          height: '100%',
          contain: 'strict',
        }}
      >
        <AnimatePresence mode="wait">
          {showWelcome ? (
            <motion.div
              key="welcome"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.25 } }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'flex-start',
                minHeight: '100%',
                padding: '96px 48px 160px',
              }}
            >
              {/* Greeting header */}
              <header style={{ width: '100%', maxWidth: '1200px', textAlign: 'center', marginBottom: '64px' }}>
                <motion.h1
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.5 }}
                  className="font-headline"
                  style={{
                    fontSize: 'clamp(2.5rem, 5vw, 3.75rem)',
                    color: 'var(--on-surface)',
                    lineHeight: 1.1,
                    marginBottom: '8px',
                    fontWeight: 400,
                  }}
                >
                  {getGreeting()}, {user?.display_name ?? 'Student'}.
                  <br />
                  <span
                    className="font-headline"
                    style={{
                      fontStyle: 'italic',
                      color: 'var(--primary-container)',
                    }}
                  >
                    What would you like to master today?
                  </span>
                </motion.h1>
              </header>

              {/* Bento grid */}
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35, duration: 0.5 }}
                style={{
                  width: '100%',
                  maxWidth: '1200px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(12, 1fr)',
                  gap: '24px',
                }}
              >
                {BENTO_CARDS.map((card) => (
                  <motion.div
                    key={card.id}
                    whileHover={{ scale: 1.01 }}
                    onClick={() => {
                      if (card.id === 'notes') {
                        useAppStore.getState().setStudyView('notes');
                        return;
                      }
                      if ('prompt' in card && card.prompt) {
                        handleSend(card.prompt);
                      }
                    }}
                    style={{
                      gridColumn: `span ${card.span}`,
                      background: 'var(--surface-container-low)',
                      borderRadius: 'var(--radius-xl)',
                      padding: '32px',
                      cursor: 'pointer',
                      position: 'relative',
                      overflow: 'hidden',
                      transition: 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)',
                      outline: '1px solid rgba(81, 68, 59, 0.05)',
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLDivElement).style.background = 'var(--surface-container)';
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLDivElement).style.background = 'var(--surface-container-low)';
                    }}
                  >
                    <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                          {'badge' in card && card.badge && (
                            <span style={{
                              background: 'rgba(250, 185, 131, 0.2)',
                              color: 'var(--primary)',
                              fontSize: '10px',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '4px',
                              letterSpacing: '0.15em',
                              textTransform: 'uppercase',
                            }}>
                              {card.badge}
                            </span>
                          )}
                          <span
                            className="material-symbols-outlined"
                            style={{
                              fontSize: '20px',
                              color: card.id === 'quiz' ? 'var(--primary)' : 'var(--secondary)',
                            }}
                          >
                            {card.icon}
                          </span>
                        </div>
                        <h3
                          className="font-headline"
                          style={{
                            fontSize: card.span === 8 ? '1.875rem' : '1.5rem',
                            color: 'var(--on-surface)',
                            marginBottom: '8px',
                          }}
                        >
                          {card.title}
                        </h3>
                        <p style={{
                          color: 'var(--on-surface-variant)',
                          fontSize: card.span === 8 ? '1.125rem' : '0.875rem',
                          lineHeight: 1.6,
                          maxWidth: card.span === 8 ? '28rem' : undefined,
                        }}>
                          {card.description}
                        </p>
                      </div>

                      {'cta' in card && card.cta ? (
                        <div
                          style={{
                            marginTop: '32px',
                            display: 'flex',
                            alignItems: 'center',
                            color: 'var(--primary)',
                            fontWeight: 500,
                          }}
                        >
                          {card.cta}
                          <span className="material-symbols-outlined" style={{ marginLeft: '8px', fontSize: '18px' }}>
                            {'ctaIcon' in card ? card.ctaIcon : 'arrow_forward'}
                          </span>
                        </div>
                      ) : (
                        <div style={{
                          marginTop: '24px',
                          display: 'flex',
                          alignItems: 'center',
                          color: 'var(--on-surface-variant)',
                        }}>
                          {'bottomIcon' in card && (
                            <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
                              {card.bottomIcon}
                            </span>
                          )}
                          {'bottomLabel' in card && card.bottomLabel && (
                            <span style={{
                              marginLeft: '8px',
                              fontSize: '12px',
                              fontFamily: 'var(--font-label)',
                            }}>
                              {card.bottomLabel}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {'decorativeIcon' in card && card.decorativeIcon && (
                      <div style={{
                        position: 'absolute',
                        right: '-48px',
                        bottom: '-48px',
                        opacity: 0.08,
                        pointerEvents: 'none',
                      }}>
                        <span className="material-symbols-outlined" style={{ fontSize: '240px' }}>
                          {card.decorativeIcon}
                        </span>
                      </div>
                    )}

                    {card.id === 'notes' && (
                      <div style={{ position: 'absolute', inset: 0, opacity: 0.05, pointerEvents: 'none' }}>
                        <svg width="100%" height="100%" viewBox="0 0 100 100">
                          <circle cx="20" cy="20" r="2" fill="currentColor" />
                          <circle cx="80" cy="40" r="2" fill="currentColor" />
                          <circle cx="50" cy="70" r="2" fill="currentColor" />
                          <line x1="20" y1="20" x2="80" y2="40" stroke="currentColor" strokeWidth="0.5" />
                          <line x1="80" y1="40" x2="50" y2="70" stroke="currentColor" strokeWidth="0.5" />
                        </svg>
                      </div>
                    )}
                  </motion.div>
                ))}
              </motion.section>
            </motion.div>
          ) : (
            <motion.div
              key="chat"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25 }}
              style={{
                padding: '40px 48px 0',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
              }}
            >
              {/* ── Chat Session Header ── */}
              <div style={{ width: '100%', maxWidth: '896px', marginBottom: '48px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-label)',
                      color: 'var(--primary)',
                      fontSize: '12px',
                      letterSpacing: '0.3em',
                      textTransform: 'uppercase',
                    }}
                  >
                    Session Active
                  </span>
                  <h2
                    className="font-headline"
                    style={{
                      fontSize: 'clamp(2rem, 4vw, 3rem)',
                      color: 'var(--on-surface)',
                      lineHeight: 1.15,
                      margin: 0,
                      fontWeight: 400,
                    }}
                  >
                    {sessionTitle}
                  </h2>
                </div>
              </div>

              {/* ── Chat Messages ── */}
              <div
                style={{
                  width: '100%',
                  maxWidth: '896px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '48px',
                  paddingBottom: '128px',
                }}
              >
                {messages.map((msg, i) => (
                  <ChatMessage
                    key={msg.id}
                    message={msg}
                    sessionId={activeSessionId}
                    onReroll={handleReroll}
                    onFlashcardReroll={handleFlashcardReroll}
                    isStreaming={
                      isStreaming && i === messages.length - 1 && msg.role === 'assistant'
                    }
                  />
                ))}
                <div ref={messagesEndRef} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Fixed bottom input area ── */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 10,
          padding: '32px',
          display: 'flex',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        <div style={{ width: '100%', maxWidth: '896px', pointerEvents: 'auto' }}>
          {/* Material Actions */}
          <AnimatePresence>
            {showMaterialActions && processedFile && !isStreaming && (
              <div style={{ marginBottom: '12px' }}>
                <MaterialActions
                  onAction={handleMaterialAction}
                  materialName={processedFile.name}
                />
              </div>
            )}
          </AnimatePresence>

          {/* Input Bar — matches reference */}
          <div
            style={{
              background: 'rgba(42, 42, 42, 0.8)',
              backdropFilter: 'blur(40px)',
              WebkitBackdropFilter: 'blur(40px)',
              padding: '8px',
              borderRadius: 'var(--radius-xl)',
              border: '1px solid rgba(81, 68, 59, 0.2)',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
            }}
          >
            {/* Attach button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              title="Attach file (.txt, .pdf, .jpg, .png)"
              style={{
                padding: '12px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--outline)',
                transition: 'color 200ms',
                display: 'flex',
                flexShrink: 0,
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--primary)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--outline)'; }}
            >
              <span className="material-symbols-outlined">attach_file</span>
            </button>

            {/* Input area */}
            <div style={{ flex: 1, position: 'relative' }}>
              <AnimatePresence>
                {attachedFile && (
                  <div style={{ padding: '4px 0 0' }}>
                    <FileChip
                      file={processedFile}
                      fileName={attachedFile.name}
                      fileSize={attachedFile.size}
                      isProcessing={isProcessing}
                      onRemove={handleRemoveFile}
                    />
                  </div>
                )}
              </AnimatePresence>

              <textarea
                ref={textareaRef}
                value={inputValue}
                onChange={handleTextareaInput}
                onKeyDown={handleKeyDown}
                placeholder={
                  processedFile
                    ? `Ask about ${processedFile.name}...`
                    : 'Continue the inquiry...'
                }
                rows={1}
                style={{
                  width: '100%',
                  minHeight: '40px',
                  maxHeight: '200px',
                  padding: '10px 0',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  resize: 'none',
                  fontSize: '14px',
                  lineHeight: '1.5',
                  color: 'var(--on-surface)',
                  fontFamily: 'var(--font-body)',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Right: Mic + Send/Stop */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
              <button
                style={{
                  padding: '12px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--outline)',
                  transition: 'color 200ms',
                  display: 'flex',
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--primary)'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--outline)'; }}
              >
                <span className="material-symbols-outlined">mic</span>
              </button>

              {isStreaming ? (
                <button
                  onClick={stopStreaming}
                  title="Stop generating"
                  style={{
                    padding: '12px',
                    borderRadius: 'var(--radius-lg)',
                    background: 'rgba(255,180,171,0.2)',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'background 200ms',
                  }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,180,171,0.35)')}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,180,171,0.2)')}
                >
                  <span className="material-symbols-outlined" style={{ color: 'var(--error)' }}>stop</span>
                </button>
              ) : (
                <button
                  onClick={() => handleSend()}
                  disabled={!canSend}
                  title="Send message"
                  style={{
                    padding: '12px',
                    borderRadius: 'var(--radius-lg)',
                    background: canSend ? 'var(--primary)' : 'var(--surface-container)',
                    color: canSend ? 'var(--on-primary)' : 'var(--outline)',
                    border: 'none',
                    cursor: canSend ? 'pointer' : 'default',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 200ms',
                    boxShadow: canSend ? '0 4px 12px rgba(250, 185, 131, 0.1)' : 'none',
                  }}
                  onMouseEnter={(e) => {
                    if (canSend) (e.currentTarget as HTMLButtonElement).style.background = 'var(--primary-container)';
                  }}
                  onMouseLeave={(e) => {
                    if (canSend) (e.currentTarget as HTMLButtonElement).style.background = 'var(--primary)';
                  }}
                >
                  <span className="material-symbols-outlined">arrow_forward</span>
                </button>
              )}
            </div>
          </div>

          {/* Below bar label */}
          <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'center' }}>
            <p
              style={{
                fontSize: '10px',
                fontFamily: 'var(--font-label)',
                color: 'var(--outline)',
                textTransform: 'uppercase',
                letterSpacing: '0.2em',
                opacity: 0.5,
                margin: 0,
              }}
            >
              Deep Insight Mode Active
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
