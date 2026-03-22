import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, RotateCcw, Shuffle } from 'lucide-react';
import type { FlashcardData } from '../types';

interface FlashcardRendererProps {
  data: FlashcardData;
  onReroll: (topic: string) => void;
}

export default function FlashcardRenderer({ data, onReroll }: FlashcardRendererProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [direction, setDirection] = useState<1 | -1>(1);

  const total = data.cards.length;
  const card = data.cards[currentIndex];

  const goTo = useCallback(
    (next: number, dir: 1 | -1) => {
      setDirection(dir);
      setIsFlipped(false);
      // Small delay so the card flips back before sliding
      setTimeout(() => setCurrentIndex(next), isFlipped ? 180 : 0);
    },
    [isFlipped],
  );

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) goTo(currentIndex - 1, -1);
  }, [currentIndex, goTo]);

  const handleNext = useCallback(() => {
    if (currentIndex < total - 1) goTo(currentIndex + 1, 1);
  }, [currentIndex, total, goTo]);

  const handleRestart = useCallback(() => {
    setDirection(1);
    setIsFlipped(false);
    setCurrentIndex(0);
  }, []);

  const progressPct = ((currentIndex + 1) / total) * 100;

  return (
    <div
      style={{
        background: 'rgba(255,255,255,0.025)',
        border: '1px solid rgba(124,58,237,0.15)',
        borderRadius: '18px',
        overflow: 'hidden',
        boxShadow: '0 4px 32px rgba(0,0,0,0.2), 0 0 0 1px rgba(255,255,255,0.03) inset',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
      }}
    >
      {/* Header */}
      <div style={{ padding: '14px 18px 12px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 600 }}>
            {data.topic}
          </span>
          <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', fontWeight: 500 }}>
            {currentIndex + 1} / {total}
          </span>
        </div>
        {/* Progress bar */}
        <div style={{ height: '3px', background: 'rgba(255,255,255,0.07)', borderRadius: '2px', overflow: 'hidden' }}>
          <motion.div
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            style={{ height: '100%', background: 'linear-gradient(90deg, #7C3AED, #A78BFA)', borderRadius: '2px' }}
          />
        </div>
      </div>

      {/* Card area */}
      <div style={{ padding: '24px 18px 18px' }}>
        {/* Tap hint */}
        <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.25)', textAlign: 'center', marginBottom: '14px', letterSpacing: '0.04em' }}>
          Tap card to reveal answer
        </p>

        {/* Flip card */}
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentIndex}
            custom={direction}
            initial={{ opacity: 0, x: direction * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -40 }}
            transition={{ duration: 0.2 }}
            style={{ perspective: '1000px' }}
          >
            <div
              onClick={() => setIsFlipped((f) => !f)}
              style={{
                position: 'relative',
                minHeight: '160px',
                cursor: 'pointer',
                transformStyle: 'preserve-3d',
                transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                transition: 'transform 0.45s cubic-bezier(0.4,0.2,0.2,1)',
              }}
            >
              {/* Front */}
              <div
                style={{
                  position: isFlipped ? 'absolute' : 'relative',
                  inset: 0,
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '24px',
                  borderRadius: '14px',
                  background: 'linear-gradient(135deg, rgba(124,58,237,0.1) 0%, rgba(109,40,217,0.06) 100%)',
                  border: '1px solid rgba(124,58,237,0.22)',
                  minHeight: '160px',
                  boxShadow: 'inset 0 1px 0 rgba(167,139,250,0.1)',
                }}
              >
                <div style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: '11px', color: 'rgba(167,139,250,0.6)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '10px', fontWeight: 600 }}>
                    TERM
                  </p>
                  <p style={{ fontSize: '16px', fontWeight: 600, color: '#fff', lineHeight: '1.5' }}>
                    {card.front}
                  </p>
                </div>
              </div>

              {/* Back */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '24px',
                  borderRadius: '14px',
                  background: 'linear-gradient(135deg, rgba(16,185,129,0.1) 0%, rgba(5,150,105,0.06) 100%)',
                  border: '1px solid rgba(16,185,129,0.22)',
                  minHeight: '160px',
                  boxShadow: 'inset 0 1px 0 rgba(110,231,183,0.1)',
                }}
              >
                <div style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: '11px', color: 'rgba(110,231,183,0.6)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '10px', fontWeight: 600 }}>
                    ANSWER
                  </p>
                  <p style={{ fontSize: '15px', color: 'rgba(255,255,255,0.9)', lineHeight: '1.6' }}>
                    {card.back}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginTop: '18px' }}>
          <motion.button
            onClick={handlePrev}
            disabled={currentIndex === 0}
            whileHover={currentIndex > 0 ? { scale: 1.08 } : undefined}
            whileTap={currentIndex > 0 ? { scale: 0.92 } : undefined}
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: currentIndex === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.7)',
              cursor: currentIndex === 0 ? 'default' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ChevronLeft size={16} />
          </motion.button>

          <motion.button
            onClick={() => setIsFlipped((f) => !f)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            style={{
              height: '36px',
              padding: '0 16px',
              borderRadius: '8px',
              background: 'rgba(124,58,237,0.15)',
              border: '1px solid rgba(124,58,237,0.3)',
              color: '#A78BFA',
              fontSize: '13px',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            {isFlipped ? 'Show Term' : 'Show Answer'}
          </motion.button>

          <motion.button
            onClick={handleNext}
            disabled={currentIndex === total - 1}
            whileHover={currentIndex < total - 1 ? { scale: 1.08 } : undefined}
            whileTap={currentIndex < total - 1 ? { scale: 0.92 } : undefined}
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: currentIndex === total - 1 ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.7)',
              cursor: currentIndex === total - 1 ? 'default' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ChevronRight size={16} />
          </motion.button>
        </div>

        {/* Bottom actions — show after last card */}
        {currentIndex === total - 1 && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            style={{ display: 'flex', gap: '10px', marginTop: '16px' }}
          >
            <motion.button
              onClick={handleRestart}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
                height: '40px',
                borderRadius: '10px',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
                color: 'rgba(255,255,255,0.7)',
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.1)')}
              onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.06)')}
            >
              <RotateCcw size={14} />
              Restart
            </motion.button>
            <motion.button
              onClick={() => onReroll(data.topic)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
                height: '40px',
                borderRadius: '10px',
                background: 'rgba(124,58,237,0.2)',
                border: '1px solid rgba(124,58,237,0.4)',
                color: '#A78BFA',
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(124,58,237,0.3)')}
              onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(124,58,237,0.2)')}
            >
              <Shuffle size={14} />
              New Set
            </motion.button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
