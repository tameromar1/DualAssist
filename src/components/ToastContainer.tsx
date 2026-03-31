import { AnimatePresence, motion } from 'framer-motion';
import { useToastStore } from '../store/toastStore';
import type { Toast } from '../store/toastStore';

const borderColor: Record<Toast['type'], string> = {
  success: '#10B981',
  error: '#ffb4ab',
  info: '#fab983',
  warning: '#F59E0B',
};

const iconMap: Record<Toast['type'], { name: string; color: string }> = {
  success: { name: 'check_circle', color: '#10B981' },
  error: { name: 'error', color: '#ffb4ab' },
  info: { name: 'info', color: '#fab983' },
  warning: { name: 'warning', color: '#F59E0B' },
};

export default function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        pointerEvents: 'none',
      }}
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: 80, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 80, scale: 0.95 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            style={{ pointerEvents: 'auto' }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                minWidth: '280px',
                maxWidth: '360px',
                padding: '12px 14px',
                borderRadius: '12px',
                background: 'rgba(19,19,18,0.97)',
                border: '1px solid rgba(81,68,59,0.15)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                boxShadow: '0 8px 40px rgba(0,0,0,0.6)',
                borderLeft: `3px solid ${borderColor[toast.type]}`,
              }}
            >
              <span
                className="material-symbols-outlined"
                style={{ fontSize: '15px', color: iconMap[toast.type].color, flexShrink: 0 }}
              >
                {iconMap[toast.type].name}
              </span>
              <span
                style={{
                  flex: 1,
                  fontSize: '13px',
                  color: 'var(--on-surface)',
                  opacity: 0.85,
                  lineHeight: '1.4',
                }}
              >
                {toast.message}
              </span>
              <button
                onClick={() => removeToast(toast.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--outline)',
                  padding: '2px',
                  display: 'flex',
                  alignItems: 'center',
                  flexShrink: 0,
                  transition: 'color var(--transition)',
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--on-surface)'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--outline)'; }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>close</span>
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
