import { motion } from 'framer-motion';
import { FileText, BrainCircuit, Layers, MessageCircleQuestion } from 'lucide-react';

const actions = [
  {
    icon: FileText,
    title: 'Summarize',
    subtitle: 'Get a concise summary',
    prompt: 'Summarize the following material clearly and concisely, highlighting the key points:\n\n',
  },
  {
    icon: BrainCircuit,
    title: 'Quiz Me',
    subtitle: 'Test your understanding',
    prompt: 'Generate 5 multiple choice questions based on the following material. For each question, provide 4 options (A-D) and indicate the correct answer with an explanation:\n\n',
  },
  {
    icon: Layers,
    title: 'Flashcards',
    subtitle: 'Key terms & definitions',
    prompt: 'Create flashcards (term and definition pairs) from the following material. Format each as "**Term:** Definition":\n\n',
  },
  {
    icon: MessageCircleQuestion,
    title: 'Ask Something',
    subtitle: 'Ask your own question',
    prompt: '',
  },
];

interface MaterialActionsProps {
  onAction: (prompt: string) => void;
  materialName: string;
}

export default function MaterialActions({ onAction, materialName }: MaterialActionsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.3 }}
      style={{ width: '100%', maxWidth: '680px' }}
    >
      <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.4)', marginBottom: '12px', textAlign: 'center' }}>
        <span style={{ color: 'rgba(255,255,255,0.6)', fontWeight: 500 }}>{materialName}</span> is ready. What would you like to do?
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.title}
              onClick={() => onAction(action.prompt)}
              style={{
                background: 'rgba(255,255,255,0.04)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '12px',
                padding: '16px',
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLButtonElement;
                el.style.background = 'rgba(124,58,237,0.1)';
                el.style.borderColor = 'rgba(124,58,237,0.25)';
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLButtonElement;
                el.style.background = 'rgba(255,255,255,0.04)';
                el.style.borderColor = 'rgba(255,255,255,0.08)';
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  background: 'rgba(124,58,237,0.1)',
                }}
              >
                <Icon size={18} color="rgba(124,58,237,0.7)" />
              </div>
              <div>
                <p style={{ fontSize: '14px', fontWeight: 500, color: 'rgba(255,255,255,0.8)', margin: 0 }}>{action.title}</p>
                <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.3)', margin: 0 }}>{action.subtitle}</p>
              </div>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
