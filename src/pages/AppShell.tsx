import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAppStore } from '../store/appStore';
import { useChatStore } from '../store/chatStore';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import StudyMode from '../components/StudyMode';
import ProjectMode from '../components/ProjectMode';
import ToastContainer from '../components/ToastContainer';
import ErrorBoundary from '../components/ErrorBoundary';

const modeVariants = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 },
};

export default function AppShell() {
  const mode = useAppStore((s) => s.mode);
  const { toggleSidebar, setMode } = useAppStore();
  const { setActiveSessionId, setMessages } = useChatStore();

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

  return (
    <div style={{ height: '100%', display: 'flex', background: '#0A0A0F' }}>
      <Sidebar />

      {/* Main column: TopBar + content */}
      <div style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'clip' }}>
        <TopBar />

        {/* Mode content — AnimatePresence swaps Study ↔ Project */}
        <main style={{ flex: 1, overflow: 'clip', position: 'relative' }}>
          <AnimatePresence mode="wait">
            {mode === 'study' ? (
              <motion.div
                key="study"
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
