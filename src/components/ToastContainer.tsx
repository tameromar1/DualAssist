import { AnimatePresence, motion } from 'framer-motion';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { useToastStore } from '../store/toastStore';
import type { Toast } from '../store/toastStore';

const borderColor: Record<Toast['type'], string> = {
  success: '#10B981',
  error: '#EF4444',
  info: '#7C3AED',
  warning: '#F59E0B',
};

const iconColor: Record<Toast['type'], string> = {
  success: '#10B981',
  error: '#EF4444',
  info: '#A78BFA',
  warning: '#F59E0B',
};

function ToastIcon({ type }: { type: Toast['type'] }) {
  const color = iconColor[type];
  const size = 15;
  if (type === 'success') return <CheckCircle size={size} color={color} />;
  if (type === 'error') return <AlertCircle size={size} color={color} />;
  if (type === 'warning') return <AlertTriangle size={size} color={color} />;
  return <Info size={size} color={color} />;
}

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
                background: 'rgba(12,12,22,0.97)',
                border: '1px solid rgba(255,255,255,0.08)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                boxShadow: `0 8px 40px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04) inset`,
                borderLeft: `3px solid ${borderColor[toast.type]}`,
              }}
            >
              <ToastIcon type={toast.type} />
              <span
                style={{
                  flex: 1,
                  fontSize: '13px',
                  color: 'rgba(255,255,255,0.85)',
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
                  color: 'rgba(255,255,255,0.3)',
                  padding: '2px',
                  display: 'flex',
                  alignItems: 'center',
                  flexShrink: 0,
                  transition: 'color 0.15s',
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.7)'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.3)'; }}
              >
                <X size={13} />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
