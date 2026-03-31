import { motion } from 'framer-motion';

const actions = [
  {
    icon: 'summarize',
    title: 'Summarize',
    subtitle: 'Get a concise summary',
    prompt: 'Summarize the following material clearly and concisely, highlighting the key points:\n\n',
  },
  {
    icon: 'quiz',
    title: 'Quiz Me',
    subtitle: 'Test your understanding',
    prompt: 'Generate 5 multiple choice questions based on the following material. For each question, provide 4 options (A-D) and indicate the correct answer with an explanation:\n\n',
  },
  {
    icon: 'style',
    title: 'Flashcards',
    subtitle: 'Key terms & definitions',
    prompt: 'Create flashcards (term and definition pairs) from the following material. Format each as "**Term:** Definition":\n\n',
  },
  {
    icon: 'forum',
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
      <p style={{ fontSize: '14px', color: 'var(--outline)', marginBottom: '12px', textAlign: 'center' }}>
        <span style={{ color: 'var(--on-surface)', fontWeight: 500 }}>{materialName}</span> is ready. What would you like to do?
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        {actions.map((action) => (
          <button
            key={action.title}
            onClick={() => onAction(action.prompt)}
            style={{
              background: 'var(--surface-container-low)',
              border: '1px solid rgba(81,68,59,0.15)',
              borderRadius: 'var(--radius-xl)',
              padding: '16px',
              textAlign: 'left',
              cursor: 'pointer',
              transition: 'all var(--transition)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '12px',
            }}
            onMouseEnter={(e) => {
              const el = e.currentTarget as HTMLButtonElement;
              el.style.background = 'var(--surface-container)';
              el.style.borderColor = 'rgba(250,185,131,0.2)';
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget as HTMLButtonElement;
              el.style.background = 'var(--surface-container-low)';
              el.style.borderColor = 'rgba(81,68,59,0.15)';
            }}
          >
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                background: 'rgba(250,185,131,0.1)',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '18px', color: 'var(--primary)', opacity: 0.7 }}>
                {action.icon}
              </span>
            </div>
            <div>
              <p style={{ fontSize: '14px', fontWeight: 500, color: 'var(--on-surface)', margin: 0 }}>{action.title}</p>
              <p style={{ fontSize: '12px', color: 'var(--outline)', margin: 0, marginTop: '2px' }}>{action.subtitle}</p>
            </div>
          </button>
        ))}
      </div>
    </motion.div>
  );
}
