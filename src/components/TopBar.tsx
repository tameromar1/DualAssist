import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Code2, ArrowLeftRight } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import GlowButton from './ui/glow-button';

export default function TopBar() {
  const { mode, setMode } = useAppStore();
  const isStudy = mode === 'study';

  return (
    <div
      style={{
        height: '52px',
        minHeight: '52px',
        display: 'flex',
        alignItems: 'center',
        padding: '0 16px',
        position: 'relative',
        flexShrink: 0,
        background: 'rgba(10, 10, 18, 0.75)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderBottom: '1px solid rgba(255,255,255,0.07)',
        zIndex: 20,
      }}
    >
      {/* Subtle gradient line at top */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '1px',
          background: isStudy
            ? 'linear-gradient(90deg, transparent 0%, rgba(124,58,237,0.4) 30%, rgba(167,139,250,0.4) 50%, rgba(124,58,237,0.4) 70%, transparent 100%)'
            : 'linear-gradient(90deg, transparent 0%, rgba(20,184,166,0.4) 30%, rgba(45,212,191,0.4) 50%, rgba(20,184,166,0.4) 70%, transparent 100%)',
          transition: 'background 0.4s ease',
        }}
      />

      {/* Center: Mode pill */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          transform: 'translateX(-50%)',
          pointerEvents: 'none',
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={mode}
            initial={{ opacity: 0, scale: 0.88, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: -4 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              height: '30px',
              padding: '0 14px',
              borderRadius: '20px',
              background: isStudy
                ? 'rgba(124,58,237,0.15)'
                : 'rgba(20,184,166,0.15)',
              border: `1px solid ${isStudy ? 'rgba(124,58,237,0.35)' : 'rgba(20,184,166,0.35)'}`,
              color: isStudy ? '#B794FF' : '#2DD4BF',
              fontSize: '12px',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              letterSpacing: '0.01em',
              boxShadow: isStudy
                ? '0 2px 12px rgba(124,58,237,0.12), inset 0 1px 0 rgba(167,139,250,0.1)'
                : '0 2px 12px rgba(20,184,166,0.12), inset 0 1px 0 rgba(45,212,191,0.1)',
            }}
          >
            {isStudy ? <BookOpen size={12} /> : <Code2 size={12} />}
            {isStudy ? 'Study Mode' : 'Project Mode'}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Right: Switch button */}
      <div style={{ marginLeft: 'auto' }}>
        <GlowButton variant="subtle" borderRadius="8px">
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => setMode(isStudy ? 'project' : 'study')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              height: '34px',
              padding: '0 14px',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.09)',
              color: 'rgba(255,255,255,0.55)',
              fontSize: '13px',
              fontWeight: 500,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'background 0.15s, color 0.15s, border-color 0.15s',
            }}
            onMouseEnter={(e) => {
              const el = e.currentTarget as HTMLButtonElement;
              el.style.background = 'rgba(255,255,255,0.09)';
              el.style.color = '#fff';
              el.style.borderColor = 'rgba(255,255,255,0.15)';
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget as HTMLButtonElement;
              el.style.background = 'rgba(255,255,255,0.05)';
              el.style.color = 'rgba(255,255,255,0.55)';
              el.style.borderColor = 'rgba(255,255,255,0.09)';
            }}
          >
            <ArrowLeftRight size={14} />
            {isStudy ? 'Project' : 'Study'}
          </motion.button>
        </GlowButton>
      </div>
    </div>
  );
}
