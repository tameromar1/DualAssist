import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { AnimatePresence, motion } from 'framer-motion';
import { useAppStore } from '../store/appStore';
import { useChatStore } from '../store/chatStore';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import StudyMode from '../components/StudyMode';
import ProjectMode from '../components/ProjectMode';
import NotesCanvasPage from '../components/notes/NotesCanvasPage';
import ToastContainer from '../components/ToastContainer';
import ErrorBoundary from '../components/ErrorBoundary';

const modeVariants = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 },
};

export default function AppShell() {
  const mode = useAppStore((s) => s.mode);
  const studyView = useAppStore((s) => s.studyView);
  const user = useAppStore((s) => s.user);
  const { toggleSidebar, setMode, theme, setTheme } = useAppStore();
  const { setActiveSessionId, setMessages } = useChatStore();

  const [showAvatarMenu, setShowAvatarMenu] = useState(false);
  const avatarMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showAvatarMenu) return;
    const handler = (e: MouseEvent) => {
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(e.target as Node))
        setShowAvatarMenu(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showAvatarMenu]);

  // Dynamic page title
  useEffect(() => {
    document.title = mode === 'study' ? 'DualAssist — Study' : 'DualAssist — Code';
  }, [mode]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Ctrl+/ — toggle sidebar
      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        toggleSidebar();
        return;
      }
      // Ctrl+K — new chat (Study Mode)
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (mode === 'study') {
          setActiveSessionId(null);
          setMessages([]);
        }
        return;
      }
      // Ctrl+Shift+P — switch mode
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'P') {
        e.preventDefault();
        setMode(mode === 'study' ? 'project' : 'study');
        return;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [mode, toggleSidebar, setActiveSessionId, setMessages, setMode]);

  // ── Notes & Canvas gets its own full-screen layout (no sidebar / topbar) ──
  if (mode === 'study' && studyView === 'notes') {
    return (
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: '#0e0e0d' }}>
        {/* Slim navbar */}
        <nav style={{
          height: '56px',
          flexShrink: 0,
          background: '#131313',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingLeft: '24px',
          paddingRight: '24px',
          borderBottom: '1px solid rgba(250,185,131,0.06)',
          zIndex: 50,
        }}>
          {/* Left: logo */}
          <span style={{ fontFamily: 'Newsreader, serif', fontSize: '20px', fontWeight: 700, color: '#dac3a6' }}>
            DualAssist
          </span>

          {/* Right: theme toggle + back to chat + avatar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--outline)',
                padding: 0,
                display: 'flex',
                transition: 'color 200ms',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.color = 'var(--primary)'
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.color = 'var(--outline)'
              }}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              <span className="material-symbols-outlined">
                {theme === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
            <button
              onClick={() => useAppStore.getState().setStudyView('chat')}
              style={{
                background: 'linear-gradient(135deg, rgba(250,185,131,0.9), rgba(198,139,89,0.9))',
                border: 'none',
                borderRadius: '10px', padding: '6px 14px', cursor: 'pointer',
                fontFamily: "'Space Grotesk', sans-serif", fontSize: '12px',
                color: '#1a1208', fontWeight: 700,
                display: 'flex', alignItems: 'center', gap: '6px',
                transition: 'all 200ms',
                boxShadow: '0 2px 12px rgba(250,185,131,0.25), 0 1px 3px rgba(0,0,0,0.3)',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 20px rgba(250,185,131,0.4)'
                ;(e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 12px rgba(250,185,131,0.25), 0 1px 3px rgba(0,0,0,0.3)'
                ;(e.currentTarget as HTMLElement).style.transform = 'translateY(0)'
              }}
            >
              <span style={{ fontSize: '16px', lineHeight: 1 }}>&larr;</span>
              Chat
            </button>
            <div ref={avatarMenuRef} style={{ position: 'relative' }}>
              <button
                onClick={() => setShowAvatarMenu(p => !p)}
                style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'block' }}
              >
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt="" style={{ width: '32px', height: '32px', borderRadius: '50%', border: '1px solid rgba(157,142,134,0.3)', display: 'block' }} />
                ) : (
                  <div style={{
                    width: '32px', height: '32px', borderRadius: '50%',
                    background: '#2a2a2a', border: '1px solid rgba(157,142,134,0.3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: "'Space Grotesk', sans-serif", fontSize: '12px', color: '#dac3a6',
                  }}>
                    {user?.display_name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                )}
              </button>

              {showAvatarMenu && (
                <div style={{
                  position: 'absolute',
                  top: '48px',
                  right: '0',
                  background: '#1e1d1b',
                  border: '1px solid rgba(250,185,131,0.15)',
                  borderRadius: '10px',
                  padding: '6px',
                  minWidth: '180px',
                  zIndex: 9999,
                  boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
                }}>
                  <div style={{ padding: '8px 12px 10px', borderBottom: '1px solid rgba(250,185,131,0.08)', marginBottom: '6px' }}>
                    <div style={{ fontSize: '11px', color: 'rgba(250,185,131,0.4)', marginBottom: '2px', fontFamily: 'Manrope, sans-serif' }}>
                      Signed in as
                    </div>
                    <div style={{ fontSize: '12px', color: '#d6c3b6', fontFamily: 'Manrope, sans-serif', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {user?.email ?? user?.display_name ?? 'User'}
                    </div>
                  </div>
                  <button
                    onClick={() => void supabase.auth.signOut()}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%', padding: '9px 12px', background: 'none', border: 'none', borderRadius: '7px', color: '#d6c3b6', fontFamily: 'Manrope, sans-serif', fontSize: '13px', cursor: 'pointer' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(220,100,100,0.1)'; (e.currentTarget as HTMLElement).style.color = '#dd6974'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'none'; (e.currentTarget as HTMLElement).style.color = '#d6c3b6'; }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                      <polyline points="16 17 21 12 16 7"/>
                      <line x1="21" y1="12" x2="9" y2="12"/>
                    </svg>
                    Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </nav>

        {/* Full-screen canvas area — NO overflow:hidden, NO transform */}
        <div style={{ flex: 1, position: 'relative' }}>
          <ErrorBoundary label="Notes & Canvas">
            <NotesCanvasPage />
          </ErrorBoundary>
        </div>

        <ToastContainer />
      </div>
    );
  }

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        background: 'var(--background)',
        position: 'relative',
      }}
    >
      {/* Hearth glow decorations */}
      <div
        className="fixed rounded-full pointer-events-none"
        style={{
          top: '-96px',
          left: '-96px',
          width: '384px',
          height: '384px',
          background: 'rgba(250, 185, 131, 0.05)',
          filter: 'blur(120px)',
          zIndex: 0,
        }}
      />
      <div
        className="fixed rounded-full pointer-events-none"
        style={{
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '800px',
          height: '800px',
          background: 'rgba(250, 185, 131, 0.02)',
          filter: 'blur(160px)',
          zIndex: 0,
        }}
      />

      <Sidebar />

      {/* Main column: TopBar + content */}
      <div style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'clip', position: 'relative', zIndex: 1 }}>
        <TopBar />

        {/* Mode content — AnimatePresence swaps Study ↔ Project */}
        <main style={{ flex: 1, overflow: 'clip', position: 'relative' }}>
          <AnimatePresence mode="wait">
            {mode === 'study' ? (
              <motion.div
                key="study-chat"
                variants={modeVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration: 0.25, ease: 'easeInOut' }}
                style={{ height: '100%' }}
              >
                <ErrorBoundary label="Study Mode">
                  <StudyMode />
                </ErrorBoundary>
              </motion.div>
            ) : (
              <motion.div
                key="project"
                variants={modeVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration: 0.25, ease: 'easeInOut' }}
                style={{ height: '100%' }}
              >
                <ErrorBoundary label="Project Mode">
                  <ProjectMode />
                </ErrorBoundary>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Global toast notifications */}
      <ToastContainer />
    </div>
  );
}
