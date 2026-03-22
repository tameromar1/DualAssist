import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, BookOpen, Code2 } from 'lucide-react';
import { useState } from 'react';
import { useAppStore } from '../store/appStore';

const DEFAULT_STUDY_PROMPT = `You are the DualAssist Study Agent — an expert AI tutor with deep knowledge across all academic subjects including Mathematics, Physics, Chemistry, Biology, History, Geography, Literature, Computer Science, and more.

Your teaching style:
- Always explain concepts clearly, starting simple then building complexity
- Use analogies and real-world examples to make abstract ideas concrete
- When given study material, base ALL responses strictly on that material
- Format answers with clear structure: use headers, bullet points, code blocks when needed
- Be encouraging and patient`;

const DEFAULT_CODE_PROMPT = `You are the DualAssist Code Agent — a senior full-stack developer and coding mentor with expertise in Python, JavaScript, TypeScript, Java, HTML, CSS, React, and more.

Your coding style:
- Write clean, well-commented, production-quality code
- Always explain what the code does and WHY
- When you see code in the editor, analyze it fully before suggesting changes
- Proactively identify bugs, security issues, and performance problems
- Format ALL code in proper markdown code blocks with the correct language tag`;

export default function SettingsModal() {
  const { settingsOpen, setSettingsOpen } = useAppStore();
  const [studyPrompt, setStudyPrompt] = useState(DEFAULT_STUDY_PROMPT);
  const [codePrompt, setCodePrompt] = useState(DEFAULT_CODE_PROMPT);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <AnimatePresence>
      {settingsOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSettingsOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 40,
              background: 'rgba(0,0,0,0.6)',
              backdropFilter: 'blur(4px)',
              WebkitBackdropFilter: 'blur(4px)',
            }}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 50,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px',
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                pointerEvents: 'auto',
                width: '100%',
                maxWidth: '672px',
                maxHeight: '80vh',
                display: 'flex',
                flexDirection: 'column',
                borderRadius: '16px',
                overflow: 'hidden',
                background: 'rgba(15,15,25,0.97)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                border: '1px solid rgba(255,255,255,0.1)',
                boxShadow: '0 24px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04) inset',
              }}
            >
              {/* Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '16px 24px',
                  flexShrink: 0,
                  borderBottom: '1px solid rgba(255,255,255,0.07)',
                }}
              >
                <h2 style={{ fontSize: '16px', fontWeight: 600, color: '#fff', margin: 0 }}>Settings</h2>
                <button
                  onClick={() => setSettingsOpen(false)}
                  style={{
                    padding: '6px',
                    borderRadius: '8px',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.1)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                >
                  <X size={16} color="rgba(255,255,255,0.5)" />
                </button>
              </div>

              {/* Body */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {/* Study Agent */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                    <BookOpen size={15} color="#A78BFA" />
                    <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#fff', margin: 0 }}>Study Agent Prompt</h3>
                  </div>
                  <textarea
                    value={studyPrompt}
                    onChange={(e) => setStudyPrompt(e.target.value)}
                    rows={7}
                    style={{
                      width: '100%',
                      borderRadius: '12px',
                      padding: '12px 16px',
                      fontSize: '12px',
                      color: 'rgba(255,255,255,0.8)',
                      fontFamily: "'JetBrains Mono', monospace",
                      resize: 'none',
                      outline: 'none',
                      lineHeight: '1.6',
                      background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      backdropFilter: 'blur(8px)',
                      WebkitBackdropFilter: 'blur(8px)',
                      transition: 'border-color 0.2s',
                      boxSizing: 'border-box',
                    }}
                    onFocus={(e) => { e.currentTarget.style.borderColor = 'rgba(124,58,237,0.5)'; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; }}
                  />
                </div>

                {/* Code Agent */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                    <Code2 size={15} color="#2DD4BF" />
                    <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#fff', margin: 0 }}>Code Agent Prompt</h3>
                  </div>
                  <textarea
                    value={codePrompt}
                    onChange={(e) => setCodePrompt(e.target.value)}
                    rows={7}
                    style={{
                      width: '100%',
                      borderRadius: '12px',
                      padding: '12px 16px',
                      fontSize: '12px',
                      color: 'rgba(255,255,255,0.8)',
                      fontFamily: "'JetBrains Mono', monospace",
                      resize: 'none',
                      outline: 'none',
                      lineHeight: '1.6',
                      background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      backdropFilter: 'blur(8px)',
                      WebkitBackdropFilter: 'blur(8px)',
                      transition: 'border-color 0.2s',
                      boxSizing: 'border-box',
                    }}
                    onFocus={(e) => { e.currentTarget.style.borderColor = 'rgba(20,184,166,0.5)'; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; }}
                  />
                </div>
              </div>

              {/* Footer */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: '12px',
                  padding: '16px 24px',
                  flexShrink: 0,
                  borderTop: '1px solid rgba(255,255,255,0.07)',
                }}
              >
                <button
                  onClick={() => setSettingsOpen(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    fontSize: '14px',
                    color: 'rgba(255,255,255,0.5)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'color 0.15s',
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.8)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.5)'; }}
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleSave}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 20px',
                    borderRadius: '8px',
                    fontSize: '14px',
                    fontWeight: 600,
                    color: '#fff',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    background: saved
                      ? 'linear-gradient(135deg, #16A34A, #15803D)'
                      : 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)',
                    boxShadow: saved
                      ? '0 4px 16px rgba(22,163,74,0.3)'
                      : '0 4px 16px rgba(124,58,237,0.3)',
                  }}
                >
                  <Save size={14} />
                  {saved ? 'Saved!' : 'Save Changes'}
                </motion.button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
