import { motion, AnimatePresence } from 'framer-motion';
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
              className="glass-panel smooth-shadow"
              style={{
                pointerEvents: 'auto',
                width: '100%',
                maxWidth: '672px',
                maxHeight: '80vh',
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 'var(--radius-xl)',
                overflow: 'hidden',
                border: '1px solid rgba(81,68,59,0.15)',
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
                  borderBottom: '1px solid rgba(81,68,59,0.15)',
                }}
              >
                <h2 className="font-headline" style={{ fontSize: '18px', fontWeight: 500, color: 'var(--on-surface)', margin: 0, fontStyle: 'italic' }}>Settings</h2>
                <button
                  onClick={() => setSettingsOpen(false)}
                  style={{
                    padding: '6px',
                    borderRadius: 'var(--radius-md)',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    transition: 'background var(--transition)',
                    color: 'var(--outline)',
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--surface-container)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>close</span>
                </button>
              </div>

              {/* Body */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {/* Study Agent */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '15px', color: 'var(--primary)' }}>auto_stories</span>
                    <h3 className="font-headline" style={{ fontSize: '14px', fontWeight: 600, color: 'var(--on-surface)', margin: 0, fontStyle: 'italic' }}>Study Agent Prompt</h3>
                  </div>
                  <textarea
                    value={studyPrompt}
                    onChange={(e) => setStudyPrompt(e.target.value)}
                    rows={7}
                    style={{
                      width: '100%',
                      borderRadius: 'var(--radius-lg)',
                      padding: '12px 16px',
                      fontSize: '12px',
                      color: 'var(--on-surface)',
                      opacity: 0.8,
                      fontFamily: 'var(--font-mono)',
                      resize: 'none',
                      outline: 'none',
                      lineHeight: '1.6',
                      background: 'var(--surface-container-lowest)',
                      border: '1px solid rgba(81,68,59,0.15)',
                      transition: 'border-color var(--transition)',
                      boxSizing: 'border-box',
                    }}
                    onFocus={(e) => { e.currentTarget.style.borderColor = 'rgba(250,185,131,0.4)'; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = 'rgba(81,68,59,0.15)'; }}
                  />
                </div>

                {/* Code Agent */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '15px', color: 'var(--tertiary)' }}>code</span>
                    <h3 className="font-headline" style={{ fontSize: '14px', fontWeight: 600, color: 'var(--on-surface)', margin: 0, fontStyle: 'italic' }}>Code Agent Prompt</h3>
                  </div>
                  <textarea
                    value={codePrompt}
                    onChange={(e) => setCodePrompt(e.target.value)}
                    rows={7}
                    style={{
                      width: '100%',
                      borderRadius: 'var(--radius-lg)',
                      padding: '12px 16px',
                      fontSize: '12px',
                      color: 'var(--on-surface)',
                      opacity: 0.8,
                      fontFamily: 'var(--font-mono)',
                      resize: 'none',
                      outline: 'none',
                      lineHeight: '1.6',
                      background: 'var(--surface-container-lowest)',
                      border: '1px solid rgba(81,68,59,0.15)',
                      transition: 'border-color var(--transition)',
                      boxSizing: 'border-box',
                    }}
                    onFocus={(e) => { e.currentTarget.style.borderColor = 'rgba(144,208,227,0.4)'; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = 'rgba(81,68,59,0.15)'; }}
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
                  borderTop: '1px solid rgba(81,68,59,0.15)',
                }}
              >
                <button
                  onClick={() => setSettingsOpen(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 'var(--radius-lg)',
                    fontSize: '14px',
                    color: 'var(--outline)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'color var(--transition)',
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--on-surface)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--outline)'; }}
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleSave}
                  className="btn-primary"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 20px',
                    borderRadius: 'var(--radius-lg)',
                    fontSize: '14px',
                    fontWeight: 600,
                    background: saved
                      ? 'linear-gradient(135deg, #16A34A, #15803D)'
                      : 'linear-gradient(135deg, var(--primary) 0%, var(--primary-container) 100%)',
                    boxShadow: saved
                      ? '0 4px 16px rgba(22,163,74,0.3)'
                      : '0 4px 16px rgba(250,185,131,0.3)',
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>
                    {saved ? 'check' : 'save'}
                  </span>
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
