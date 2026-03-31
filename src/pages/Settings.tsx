import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../store/appStore';
import { useAgentConfigStore, DEFAULT_STUDY_PROMPT, DEFAULT_CODE_PROMPT } from '../store/agentConfigStore';
import { toast } from '../store/toastStore';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

function timeAgo(dateStr: string): string {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function Settings() {
  const navigate = useNavigate();
  const user = useAppStore((s) => s.user);

  useEffect(() => { document.title = 'DualAssist — Settings'; }, []);
  const {
    studyPrompt: savedStudyPrompt,
    codePrompt: savedCodePrompt,
    lastSaved,
    loadConfig,
    saveStudyPrompt: persistStudy,
    saveCodePrompt: persistCode,
    loaded,
  } = useAgentConfigStore();

  const [studyPrompt, setStudyPrompt] = useState(savedStudyPrompt);
  const [codePrompt, setCodePrompt] = useState(savedCodePrompt);
  const [studySaveState, setStudySaveState] = useState<SaveState>('idle');
  const [codeSaveState, setCodeSaveState] = useState<SaveState>('idle');
  const [showResetStudy, setShowResetStudy] = useState(false);
  const [showResetCode, setShowResetCode] = useState(false);

  // Load config if not yet loaded
  useEffect(() => {
    if (user && !loaded) {
      void loadConfig(user.id);
    }
  }, [user, loaded, loadConfig]);

  // Sync from store when it loads — show empty (placeholder) when using default
  useEffect(() => {
    if (loaded) {
      setStudyPrompt(savedStudyPrompt !== DEFAULT_STUDY_PROMPT ? savedStudyPrompt : '');
      setCodePrompt(savedCodePrompt !== DEFAULT_CODE_PROMPT ? savedCodePrompt : '');
    }
  }, [loaded, savedStudyPrompt, savedCodePrompt]);

  const handleSaveStudy = async () => {
    if (!user) return;
    setStudySaveState('saving');
    const ok = await persistStudy(user.id, studyPrompt.trim() || DEFAULT_STUDY_PROMPT);
    if (ok) {
      setStudySaveState('saved');
      toast.success('Study Agent settings saved');
      setTimeout(() => setStudySaveState('idle'), 2000);
    } else {
      setStudySaveState('error');
      toast.error('Failed to save settings');
      setTimeout(() => setStudySaveState('idle'), 3000);
    }
  };

  const handleSaveCode = async () => {
    if (!user) return;
    setCodeSaveState('saving');
    const ok = await persistCode(user.id, codePrompt.trim() || DEFAULT_CODE_PROMPT);
    if (ok) {
      setCodeSaveState('saved');
      toast.success('Code Agent settings saved');
      setTimeout(() => setCodeSaveState('idle'), 2000);
    } else {
      setCodeSaveState('error');
      toast.error('Failed to save settings');
      setTimeout(() => setCodeSaveState('idle'), 3000);
    }
  };

  const handleResetStudy = async () => {
    setStudyPrompt('');
    setShowResetStudy(false);
    if (user) {
      setStudySaveState('saving');
      const ok = await persistStudy(user.id, DEFAULT_STUDY_PROMPT);
      setStudySaveState(ok ? 'saved' : 'error');
      setTimeout(() => setStudySaveState('idle'), 2000);
    }
  };

  const handleResetCode = async () => {
    setCodePrompt('');
    setShowResetCode(false);
    if (user) {
      setCodeSaveState('saving');
      const ok = await persistCode(user.id, DEFAULT_CODE_PROMPT);
      setCodeSaveState(ok ? 'saved' : 'error');
      setTimeout(() => setCodeSaveState('idle'), 2000);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--background)',
        color: 'var(--on-surface)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          padding: '20px 32px',
          borderBottom: '1px solid rgba(81,68,59,0.15)',
          flexShrink: 0,
        }}
      >
        <button
          onClick={() => navigate('/app')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 14px',
            borderRadius: '8px',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(81,68,59,0.15)',
            color: 'rgba(255,255,255,0.6)',
            fontSize: '13px',
            cursor: 'pointer',
            transition: 'all 0.15s',
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.08)';
            (e.currentTarget as HTMLButtonElement).style.color = 'var(--on-surface)';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)';
            (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.6)';
          }}
        >
          <span className="material-symbols-outlined" style={{fontSize:'14px'}}>arrow_back</span>
          Back
        </button>
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className="material-symbols-outlined" style={{fontSize:'20px',color:'var(--primary)'}}>tune</span>
          <div>
            <h1 className="font-headline" style={{ fontSize: '18px', fontWeight: 700, margin: 0, fontStyle: 'italic' }}>Agent Settings</h1>
            <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.35)', margin: 0 }}>
              Customize how each AI agent behaves and responds to you
            </p>
          </div>
        </div>
        <div style={{ flex: 1 }} />
        {/* Spacer for centering */}
        <div style={{ width: '80px' }} />
      </div>

      {/* Body — two panels */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          gap: '24px',
          padding: '28px 32px',
          overflow: 'auto',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'center',
        }}
      >
        {/* ── Study Agent Panel ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          style={{
            flex: '1 1 480px',
            maxWidth: '580px',
            minWidth: '380px',
            borderRadius: '16px',
            background: 'var(--surface-container-low)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(250,185,131,0.15)',
            overflow: 'hidden',
          }}
        >
          {/* Panel header */}
          <div
            style={{
              padding: '20px 24px',
              borderBottom: '1px solid rgba(81,68,59,0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'rgba(250,185,131,0.15)',
                border: '1px solid rgba(250,185,131,0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span className="material-symbols-outlined" style={{fontSize:'18px',color:'var(--primary)'}}>auto_stories</span>
            </div>
            <div style={{ flex: 1 }}>
              <h3 style={{ fontSize: '15px', fontWeight: 600, margin: 0 }}>Study Agent</h3>
              <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', margin: 0 }}>
                Your personal AI tutor
              </p>
            </div>
            <span
              style={{
                fontSize: '10px',
                fontWeight: 600,
                padding: '3px 8px',
                borderRadius: '4px',
                background: 'rgba(250,185,131,0.15)',
                color: 'var(--primary)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Active in Study Mode
            </span>
          </div>

          {/* Panel body */}
          <div style={{ padding: '20px 24px' }}>
            <label
              style={{
                fontSize: '13px',
                fontWeight: 600,
                color: 'rgba(255,255,255,0.7)',
                display: 'block',
                marginBottom: '4px',
              }}
            >
              System Prompt
            </label>
            <p
              style={{
                fontSize: '11px',
                color: 'rgba(255,255,255,0.3)',
                margin: '0 0 10px',
                lineHeight: '1.5',
              }}
            >
              This defines how your Study Agent thinks, teaches, and responds
            </p>

            <div style={{ position: 'relative' }}>
              {!loaded ? (
                <div className="skeleton" style={{ width: '100%', height: '320px', borderRadius: '10px' }} />
              ) : null}
              <textarea
                value={studyPrompt}
                onChange={(e) => setStudyPrompt(e.target.value)}
                placeholder="Your Study Agent instructions will appear here. Customize how your AI tutor teaches and responds."
                style={{
                  display: loaded ? undefined : 'none',
                  width: '100%',
                  minHeight: '320px',
                  padding: '14px 16px',
                  borderRadius: '10px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(81,68,59,0.15)',
                  color: 'rgba(255,255,255,0.85)',
                  fontSize: '12px',
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  lineHeight: '1.7',
                  resize: 'vertical',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.2s',
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(250,185,131,0.5)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(81,68,59,0.15)';
                }}
              />
              {studyPrompt.length > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    bottom: '10px',
                    right: '12px',
                    fontSize: '10px',
                    color: 'rgba(255,255,255,0.2)',
                    fontFamily: 'monospace',
                  }}
                >
                  {studyPrompt.length} chars
                </span>
              )}
            </div>

            <p
              style={{
                fontSize: '10px',
                color: 'rgba(255,255,255,0.2)',
                marginTop: '8px',
                fontStyle: 'italic',
              }}
            >
              Changes take effect immediately after saving
            </p>
          </div>

          {/* Panel footer */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 24px',
              borderTop: '1px solid rgba(81,68,59,0.15)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button
                onClick={() => setShowResetStudy(true)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '7px',
                  fontSize: '12px',
                  fontWeight: 500,
                  color: 'rgba(255,255,255,0.45)',
                  background: 'none',
                  border: '1px solid rgba(81,68,59,0.2)',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.25)';
                  (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.7)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.1)';
                  (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.45)';
                }}
              >
                <span className="material-symbols-outlined" style={{fontSize:'12px'}}>restart_alt</span>
                Reset to Default
              </button>
              {lastSaved && (
                <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.2)' }}>
                  Last saved {timeAgo(lastSaved)}
                </span>
              )}
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleSaveStudy}
              disabled={studySaveState === 'saving'}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 18px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--on-surface)',
                border: 'none',
                cursor: studySaveState === 'saving' ? 'default' : 'pointer',
                background:
                  studySaveState === 'saved'
                    ? 'linear-gradient(135deg, #16A34A, #15803D)'
                    : studySaveState === 'error'
                      ? 'linear-gradient(135deg, #DC2626, #B91C1C)'
                      : 'linear-gradient(135deg, #fab983 0%, #c68b59 100%)',
                opacity: studySaveState === 'saving' ? 0.7 : 1,
                transition: 'opacity 0.15s',
              }}
            >
              {studySaveState === 'saving' && <span className="material-symbols-outlined" style={{fontSize:'13px',animation:'spin 1s linear infinite'}}>progress_activity</span>}
              {studySaveState === 'saved' && <span className="material-symbols-outlined" style={{fontSize:'13px'}}>done_all</span>}
              {studySaveState === 'idle' && <span className="material-symbols-outlined" style={{fontSize:'13px'}}>save</span>}
              {studySaveState === 'error' && <span className="material-symbols-outlined" style={{fontSize:'13px'}}>save</span>}
              {studySaveState === 'saving'
                ? 'Saving...'
                : studySaveState === 'saved'
                  ? 'Saved!'
                  : studySaveState === 'error'
                    ? 'Failed — Retry'
                    : 'Save Changes'}
            </motion.button>
          </div>
        </motion.div>

        {/* ── Code Agent Panel ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          style={{
            flex: '1 1 480px',
            maxWidth: '580px',
            minWidth: '380px',
            borderRadius: '16px',
            background: 'var(--surface-container-low)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(144,208,227,0.15)',
            overflow: 'hidden',
          }}
        >
          {/* Panel header */}
          <div
            style={{
              padding: '20px 24px',
              borderBottom: '1px solid rgba(81,68,59,0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'rgba(144,208,227,0.15)',
                border: '1px solid rgba(144,208,227,0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span className="material-symbols-outlined" style={{fontSize:'18px',color:'var(--tertiary)'}}>code</span>
            </div>
            <div style={{ flex: 1 }}>
              <h3 style={{ fontSize: '15px', fontWeight: 600, margin: 0 }}>Code Agent</h3>
              <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', margin: 0 }}>
                Your senior developer mentor
              </p>
            </div>
            <span
              style={{
                fontSize: '10px',
                fontWeight: 600,
                padding: '3px 8px',
                borderRadius: '4px',
                background: 'rgba(144,208,227,0.15)',
                color: 'var(--tertiary)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Active in Project Mode
            </span>
          </div>

          {/* Panel body */}
          <div style={{ padding: '20px 24px' }}>
            <label
              style={{
                fontSize: '13px',
                fontWeight: 600,
                color: 'rgba(255,255,255,0.7)',
                display: 'block',
                marginBottom: '4px',
              }}
            >
              System Prompt
            </label>
            <p
              style={{
                fontSize: '11px',
                color: 'rgba(255,255,255,0.3)',
                margin: '0 0 10px',
                lineHeight: '1.5',
              }}
            >
              This defines how your Code Agent thinks, codes, and responds
            </p>

            <div style={{ position: 'relative' }}>
              {!loaded ? (
                <div className="skeleton" style={{ width: '100%', height: '320px', borderRadius: '10px' }} />
              ) : null}
              <textarea
                value={codePrompt}
                onChange={(e) => setCodePrompt(e.target.value)}
                placeholder="Your Code Agent instructions will appear here. Customize how your AI developer mentor codes and explains things."
                style={{
                  display: loaded ? undefined : 'none',
                  width: '100%',
                  minHeight: '320px',
                  padding: '14px 16px',
                  borderRadius: '10px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(81,68,59,0.15)',
                  color: 'rgba(255,255,255,0.85)',
                  fontSize: '12px',
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  lineHeight: '1.7',
                  resize: 'vertical',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.2s',
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(144,208,227,0.5)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(81,68,59,0.15)';
                }}
              />
              {codePrompt.length > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    bottom: '10px',
                    right: '12px',
                    fontSize: '10px',
                    color: 'rgba(255,255,255,0.2)',
                    fontFamily: 'monospace',
                  }}
                >
                  {codePrompt.length} chars
                </span>
              )}
            </div>

            <p
              style={{
                fontSize: '10px',
                color: 'rgba(255,255,255,0.2)',
                marginTop: '8px',
                fontStyle: 'italic',
              }}
            >
              Changes take effect immediately after saving
            </p>
          </div>

          {/* Panel footer */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 24px',
              borderTop: '1px solid rgba(81,68,59,0.15)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button
                onClick={() => setShowResetCode(true)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '7px',
                  fontSize: '12px',
                  fontWeight: 500,
                  color: 'rgba(255,255,255,0.45)',
                  background: 'none',
                  border: '1px solid rgba(81,68,59,0.2)',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.25)';
                  (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.7)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.1)';
                  (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.45)';
                }}
              >
                <span className="material-symbols-outlined" style={{fontSize:'12px'}}>restart_alt</span>
                Reset to Default
              </button>
              {lastSaved && (
                <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.2)' }}>
                  Last saved {timeAgo(lastSaved)}
                </span>
              )}
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleSaveCode}
              disabled={codeSaveState === 'saving'}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 18px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--on-surface)',
                border: 'none',
                cursor: codeSaveState === 'saving' ? 'default' : 'pointer',
                background:
                  codeSaveState === 'saved'
                    ? 'linear-gradient(135deg, #16A34A, #15803D)'
                    : codeSaveState === 'error'
                      ? 'linear-gradient(135deg, #DC2626, #B91C1C)'
                      : 'linear-gradient(135deg, #90d0e3 0%, #61a1b3 100%)',
                opacity: codeSaveState === 'saving' ? 0.7 : 1,
                transition: 'opacity 0.15s',
              }}
            >
              {codeSaveState === 'saving' && <span className="material-symbols-outlined" style={{fontSize:'13px',animation:'spin 1s linear infinite'}}>progress_activity</span>}
              {codeSaveState === 'saved' && <span className="material-symbols-outlined" style={{fontSize:'13px'}}>done_all</span>}
              {codeSaveState === 'idle' && <span className="material-symbols-outlined" style={{fontSize:'13px'}}>save</span>}
              {codeSaveState === 'error' && <span className="material-symbols-outlined" style={{fontSize:'13px'}}>save</span>}
              {codeSaveState === 'saving'
                ? 'Saving...'
                : codeSaveState === 'saved'
                  ? 'Saved!'
                  : codeSaveState === 'error'
                    ? 'Failed — Retry'
                    : 'Save Changes'}
            </motion.button>
          </div>
        </motion.div>
      </div>

      {/* ── Reset Confirmation Modals ── */}
      <AnimatePresence>
        {showResetStudy && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowResetStudy(false)}
              style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,0.6)' }}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}
            >
              <div
                style={{
                  pointerEvents: 'auto',
                  width: '360px',
                  padding: '24px',
                  borderRadius: '12px',
                  background: 'var(--surface-container-low)',
                  border: '1px solid rgba(81,68,59,0.15)',
                  backdropFilter: 'blur(16px)',
                  WebkitBackdropFilter: 'blur(16px)',
                  boxShadow: '0 12px 40px rgba(0,0,0,0.6)',
                }}
              >
                <p style={{ fontSize: '15px', fontWeight: 600, color: 'var(--on-surface)', marginBottom: '8px' }}>
                  Reset to default prompt?
                </p>
                <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.45)', marginBottom: '20px' }}>
                  Your customizations will be lost.
                </p>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button
                    onClick={() => setShowResetStudy(false)}
                    style={{
                      padding: '8px 16px',
                      fontSize: '13px',
                      color: 'rgba(255,255,255,0.5)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleResetStudy}
                    style={{
                      padding: '8px 18px',
                      fontSize: '13px',
                      fontWeight: 600,
                      color: 'var(--on-surface)',
                      background: 'rgba(250,185,131,0.3)',
                      border: '1px solid rgba(250,185,131,0.5)',
                      borderRadius: '7px',
                      cursor: 'pointer',
                    }}
                  >
                    Reset
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showResetCode && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowResetCode(false)}
              style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,0.6)' }}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}
            >
              <div
                style={{
                  pointerEvents: 'auto',
                  width: '360px',
                  padding: '24px',
                  borderRadius: '12px',
                  background: 'var(--surface-container-low)',
                  border: '1px solid rgba(81,68,59,0.15)',
                  backdropFilter: 'blur(16px)',
                  WebkitBackdropFilter: 'blur(16px)',
                  boxShadow: '0 12px 40px rgba(0,0,0,0.6)',
                }}
              >
                <p style={{ fontSize: '15px', fontWeight: 600, color: 'var(--on-surface)', marginBottom: '8px' }}>
                  Reset to default prompt?
                </p>
                <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.45)', marginBottom: '20px' }}>
                  Your customizations will be lost.
                </p>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button
                    onClick={() => setShowResetCode(false)}
                    style={{
                      padding: '8px 16px',
                      fontSize: '13px',
                      color: 'rgba(255,255,255,0.5)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleResetCode}
                    style={{
                      padding: '8px 18px',
                      fontSize: '13px',
                      fontWeight: 600,
                      color: 'var(--on-surface)',
                      background: 'rgba(144,208,227,0.3)',
                      border: '1px solid rgba(144,208,227,0.5)',
                      borderRadius: '7px',
                      cursor: 'pointer',
                    }}
                  >
                    Reset
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
