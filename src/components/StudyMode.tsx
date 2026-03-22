import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Paperclip, Send, Square, Brain, FileText, Lightbulb } from 'lucide-react';
import GlowButton from './ui/glow-button';
import { useAppStore } from '../store/appStore';
import { useChat } from '../hooks/useChat';
import { processFile, getAcceptString, isFileAccepted } from '../lib/fileProcessor';
import type { ProcessedFile } from '../lib/fileProcessor';
import IridescentOrb from './IridescentOrb';
import ChatMessage from './ChatMessage';
import FileChip from './FileChip';
import MaterialActions from './MaterialActions';

const QUIZ_SUGGESTIONS = [
  { title: 'Quiz Mode', text: 'Quiz me about World War 2', icon: Brain },
  { title: 'Quiz Mode', text: 'Quiz me about the Solar System', icon: Brain },
  { title: 'Quiz Mode', text: 'Quiz me about Python basics', icon: Brain },
  { title: 'Quiz Mode', text: 'Quiz me about the French Revolution', icon: Brain },
  { title: 'Quiz Mode', text: 'Quiz me about Human Biology', icon: Brain },
  { title: 'Quiz Mode', text: 'Quiz me about Ancient Rome', icon: Brain },
  { title: 'Quiz Mode', text: 'Quiz me about Climate Change', icon: Brain },
  { title: 'Quiz Mode', text: 'Quiz me about Algebra', icon: Brain },
];
const SUMMARIZE_SUGGESTIONS = [
  { title: 'Summarize', text: 'Summarize the causes of World War 1', icon: FileText },
  { title: 'Summarize', text: 'Summarize how photosynthesis works', icon: FileText },
  { title: 'Summarize', text: 'Summarize the water cycle', icon: FileText },
  { title: 'Summarize', text: "Summarize Newton's laws of motion", icon: FileText },
  { title: 'Summarize', text: 'Summarize the Cold War', icon: FileText },
  { title: 'Summarize', text: 'Summarize DNA replication', icon: FileText },
  { title: 'Summarize', text: "Summarize the Roman Empire's fall", icon: FileText },
];
const EXPLAIN_SUGGESTIONS = [
  { title: 'Explain', text: 'Explain how black holes form', icon: Lightbulb },
  { title: 'Explain', text: 'Explain what machine learning is', icon: Lightbulb },
  { title: 'Explain', text: 'Explain the theory of relativity', icon: Lightbulb },
  { title: 'Explain', text: 'Explain how vaccines work', icon: Lightbulb },
  { title: 'Explain', text: 'Explain supply and demand', icon: Lightbulb },
  { title: 'Explain', text: 'Explain how computers store data', icon: Lightbulb },
  { title: 'Explain', text: 'Explain the greenhouse effect', icon: Lightbulb },
];
function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export default function StudyMode() {
  const user = useAppStore((s) => s.user);
  const { messages, isStreaming, sendMessage, sendSilentMessage, stopStreaming, activeSessionId, setMaterial, sessions } = useChat();
  const [inputValue, setInputValue] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [randomSuggestions] = useState(() => [
    pickRandom(QUIZ_SUGGESTIONS),
    pickRandom(SUMMARIZE_SUGGESTIONS),
    pickRandom(EXPLAIN_SUGGESTIONS),
  ]);

  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [processedFile, setProcessedFile] = useState<ProcessedFile | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showMaterialActions, setShowMaterialActions] = useState(false);

  const showWelcome = activeSessionId === null && messages.length === 0;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  // ── Quiz format instruction injected silently into the API payload ───────────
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

  // ── Flashcard format instruction ─────────────────────────────────────────────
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

      // Detect intent and inject the right JSON format instruction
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
    // Shift+Enter = newline (default). Ctrl+Enter also sends.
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

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: '#0A0A0F',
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

      {/* Multi-layer radial purple glow background */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: [
            'radial-gradient(ellipse 85% 65% at 50% 38%, rgba(124,58,237,0.13) 0%, transparent 65%)',
            'radial-gradient(ellipse 45% 35% at 50% 33%, rgba(139,92,246,0.08) 0%, transparent 50%)',
            'radial-gradient(ellipse 30% 25% at 25% 75%, rgba(236,72,153,0.04) 0%, transparent 55%)',
            'radial-gradient(ellipse 30% 25% at 75% 80%, rgba(56,189,248,0.04) 0%, transparent 55%)',
          ].join(', '),
          zIndex: 0,
        }}
      />

      {/* ── Scrollable message area ── */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          position: 'relative',
          zIndex: 1,
          // Bottom padding to clear the fixed input bar
          paddingBottom: '140px',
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
                justifyContent: 'center',
                minHeight: '100%',
                padding: '40px 24px',
              }}
            >
              <div style={{ marginBottom: '36px' }}>
                <IridescentOrb visible />
              </div>

              <motion.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.5 }}
                style={{
                  fontSize: '36px',
                  fontWeight: 700,
                  color: '#fff',
                  marginBottom: '10px',
                  textAlign: 'center',
                  letterSpacing: '-0.02em',
                }}
              >
                {getGreeting()}, {user?.display_name ?? 'Student'}.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45, duration: 0.5 }}
                style={{
                  fontSize: '16px',
                  color: 'rgba(255,255,255,0.4)',
                  textAlign: 'center',
                  marginBottom: 0,
                }}
              >
                What would you like to study today?
              </motion.p>
            </motion.div>
          ) : (
            <motion.div
              key="chat"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25 }}
              style={{ padding: '32px 24px 0' }}
            >
              {/* Centered message column — 720px max */}
              <div
                style={{
                  maxWidth: '720px',
                  margin: '0 auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '24px',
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
          padding: '0 24px 20px',
          background: 'linear-gradient(to top, #0A0A0F 60%, transparent)',
        }}
      >
        {/* Material Actions (after file processing) */}
        <AnimatePresence>
          {showMaterialActions && processedFile && !isStreaming && (
            <div style={{ maxWidth: '720px', margin: '0 auto 12px' }}>
              <MaterialActions
                onAction={handleMaterialAction}
                materialName={processedFile.name}
              />
            </div>
          )}
        </AnimatePresence>

        {/* Suggestion Cards */}
        <AnimatePresence>
          {showWelcome && !attachedFile && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }}
              transition={{ delay: 0.55, duration: 0.4 }}
              style={{
                maxWidth: '720px',
                margin: '0 auto 12px',
                display: 'flex',
                gap: '10px',
              }}
            >
              {randomSuggestions.map((item) => {
                const Icon = item.icon;
                return (
                  <motion.button
                    key={item.text}
                    onClick={() => handleSend(item.text)}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    style={{
                      flex: 1,
                      background: 'rgba(255,255,255,0.035)',
                      border: '1px solid rgba(255,255,255,0.07)',
                      backdropFilter: 'blur(16px)',
                      WebkitBackdropFilter: 'blur(16px)',
                      borderRadius: '12px',
                      padding: '16px',
                      textAlign: 'left',
                      cursor: 'pointer',
                      minHeight: '80px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      transition: 'background 0.2s, border-color 0.2s, box-shadow 0.2s',
                      boxShadow: '0 2px 12px rgba(0,0,0,0.15)',
                    }}
                    onMouseEnter={(e) => {
                      const el = e.currentTarget as HTMLButtonElement;
                      el.style.background = 'rgba(124,58,237,0.08)';
                      el.style.borderColor = 'rgba(124,58,237,0.4)';
                      el.style.boxShadow = '0 4px 20px rgba(124,58,237,0.12)';
                    }}
                    onMouseLeave={(e) => {
                      const el = e.currentTarget as HTMLButtonElement;
                      el.style.background = 'rgba(255,255,255,0.035)';
                      el.style.borderColor = 'rgba(255,255,255,0.07)';
                      el.style.boxShadow = '0 2px 12px rgba(0,0,0,0.15)';
                    }}
                  >
                    <Icon size={20} color="#7C3AED" />
                    <div>
                      <p style={{ fontSize: '14px', fontWeight: 700, color: '#fff', lineHeight: '1.3', margin: '0 0 3px' }}>
                        {item.title}
                      </p>
                      <p style={{ fontSize: '12px', fontWeight: 400, color: 'rgba(255,255,255,0.45)', lineHeight: '1.4', margin: 0 }}>
                        {item.text}
                      </p>
                    </div>
                  </motion.button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Input Box */}
        <div style={{ maxWidth: '720px', margin: '0 auto' }} className="chat-input-glow-wrap">
          {/* Conic gradient glow layer — clipped separately to not affect backdrop-filter */}
          <div className="chat-input-glow-clip" />
          <div
            className="chat-input-inner"
            style={{
              background: 'rgba(8, 8, 20, 0.92)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: `1px solid ${inputFocused ? 'rgba(124,58,237,0.45)' : 'rgba(255,255,255,0.09)'}`,
              borderRadius: '16px',
              boxShadow: inputFocused
                ? '0 0 0 2px rgba(124,58,237,0.08), 0 8px 40px rgba(0,0,0,0.4)'
                : '0 4px 24px rgba(0,0,0,0.4)',
              transition: 'border-color 0.25s, box-shadow 0.25s',
            }}
          >
            {/* File chip preview */}
            <AnimatePresence>
              {attachedFile && (
                <div style={{ padding: '10px 14px 0' }}>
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

            {/* Textarea row */}
            <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-end' }}>
              {/* Paperclip icon — inside left */}
              <button
                onClick={() => fileInputRef.current?.click()}
                title="Attach file (.txt, .pdf, .jpg, .png)"
                style={{
                  position: 'absolute',
                  left: '14px',
                  bottom: '13px',
                  color: 'rgba(255,255,255,0.35)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0',
                  transition: 'color 0.15s',
                  zIndex: 2,
                }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.7)')}
                onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.35)')}
              >
                <Paperclip size={18} />
              </button>

              <textarea
                ref={textareaRef}
                value={inputValue}
                onChange={handleTextareaInput}
                onKeyDown={handleKeyDown}
                onFocus={() => setInputFocused(true)}
                onBlur={() => setInputFocused(false)}
                placeholder={
                  processedFile ? `Ask about ${processedFile.name}...` : 'Message AI Study Chat...'
                }
                rows={1}
                style={{
                  width: '100%',
                  minHeight: '52px',
                  maxHeight: '200px',
                  padding: '15px 56px 15px 46px',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  resize: 'none',
                  fontSize: '15px',
                  lineHeight: '1.5',
                  color: '#fff',
                  fontFamily: 'inherit',
                  boxSizing: 'border-box',
                }}
              />

              {/* Send / Stop button — inside right */}
              <div
                style={{
                  position: 'absolute',
                  right: '12px',
                  bottom: '10px',
                  zIndex: 2,
                }}
              >
                {isStreaming ? (
                  <button
                    onClick={stopStreaming}
                    title="Stop generating"
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      background: 'rgba(239,68,68,0.2)',
                      border: '1px solid rgba(239,68,68,0.4)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      transition: 'background 0.15s',
                    }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.35)')}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.2)')}
                  >
                    <Square size={13} color="#F87171" />
                  </button>
                ) : (
                  <GlowButton
                    variant="purple"
                    borderRadius="50%"
                    forceShow={canSend}
                    style={{ opacity: canSend ? 1 : 0.45 }}
                  >
                    <button
                      onClick={() => handleSend()}
                      disabled={!canSend}
                      title="Send message"
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        background: canSend
                          ? 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)'
                          : 'rgba(255,255,255,0.07)',
                        border: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: canSend ? 'pointer' : 'default',
                        transition: 'background 0.15s',
                      }}
                    >
                      <Send size={14} color="#fff" />
                    </button>
                  </GlowButton>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
