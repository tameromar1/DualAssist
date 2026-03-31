import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { FlashcardData } from '../types';

interface FlashcardRendererProps {
  data: FlashcardData;
  onReroll: (topic: string) => void;
}

export default function FlashcardRenderer({ data, onReroll }: FlashcardRendererProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [direction, setDirection] = useState<1 | -1>(1);

  // Mastery tracking (internal)
  const [mastered, setMastered] = useState<Set<number>>(new Set());
  const [reviewed, setReviewed] = useState<Set<number>>(new Set());

  const total = data.cards.length;
  const card = data.cards[currentIndex];
  const progressPct = ((currentIndex + 1) / total) * 100;

  const goTo = useCallback(
    (next: number, dir: 1 | -1) => {
      setDirection(dir);
      setIsFlipped(false);
      setTimeout(() => setCurrentIndex(next), isFlipped ? 180 : 0);
    },
    [isFlipped],
  );

  const handleFlip = useCallback(() => {
    setIsFlipped((f) => !f);
  }, []);

  /** "Next Card" on answer side — marks card as mastered, advances */
  const handleNextMastered = useCallback(() => {
    setMastered((prev) => new Set(prev).add(currentIndex));
    setReviewed((prev) => new Set(prev).add(currentIndex));
    if (currentIndex < total - 1) goTo(currentIndex + 1, 1);
  }, [currentIndex, total, goTo]);

  /** "Review Again" — marks card as needs-review, advances */
  const handleReviewAgain = useCallback(() => {
    setReviewed((prev) => new Set(prev).add(currentIndex));
    setMastered((prev) => {
      const next = new Set(prev);
      next.delete(currentIndex);
      return next;
    });
    if (currentIndex < total - 1) goTo(currentIndex + 1, 1);
  }, [currentIndex, total, goTo]);

  const handleRestart = useCallback(() => {
    setDirection(1);
    setIsFlipped(false);
    setCurrentIndex(0);
    setMastered(new Set());
    setReviewed(new Set());
  }, []);

  const isComplete = currentIndex === total - 1;

  /* ── Shared inline styles to match reference exactly ── */
  const cardFaceStyle: React.CSSProperties = {
    background: 'color-mix(in srgb, var(--surface-container) 85%, transparent)',
    backdropFilter: 'blur(24px)',
    WebkitBackdropFilter: 'blur(24px)',
    backfaceVisibility: 'hidden',
    WebkitBackfaceVisibility: 'hidden',
  };

  const cardShadow: React.CSSProperties = {
    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.8)',
  };

  return (
    <div className="flex flex-col items-center w-full relative">
      {/* Background decoration — top right gradient */}
      <div className="fixed top-0 right-0 w-1/3 h-screen -z-10 opacity-20 pointer-events-none">
        <div className="w-full h-full bg-gradient-to-l from-primary/10 to-transparent" />
      </div>

      {/* ═══════ SESSION HEADER ═══════ */}
      <div className="w-full max-w-4xl mb-12 flex justify-between items-end">
        <div className="space-y-1">
          <span className="font-label text-[10px] tracking-[0.2em] text-primary uppercase">
            Current Session
          </span>
          <h2 className="font-headline text-4xl text-on-surface italic">
            {data.topic}
          </h2>
        </div>
        <div className="text-right">
          <span className="font-label text-xs text-stone-500 uppercase">
            Card {currentIndex + 1} of {total}
          </span>
          <div className="w-48 h-1 bg-surface-container-highest mt-2 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-primary rounded-full"
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          </div>
        </div>
      </div>

      {/* ═══════ THE FLASHCARD ═══════ */}
      <div className="w-full max-w-4xl aspect-[16/10] relative flex items-center justify-center">
        {/* Decorative blurs */}
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-primary/5 rounded-full blur-[80px]" />
        <div className="absolute -bottom-20 -left-12 w-80 h-80 bg-tertiary/5 rounded-full blur-[100px]" />

        {/* Card slide + flip */}
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentIndex}
            custom={direction}
            initial={{ opacity: 0, x: direction * 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -60 }}
            transition={{ duration: 0.25 }}
            className="w-full h-full"
            style={{ perspective: '1200px' }}
          >
            <div
              className="w-full h-full relative"
              style={{
                transformStyle: 'preserve-3d',
                transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                transition: 'transform 0.6s ease',
              }}
            >
              {/* ── FRONT FACE ── */}
              <div
                className="absolute inset-0 flex flex-col overflow-hidden"
                style={{
                  ...cardFaceStyle,
                  ...cardShadow,
                  borderRadius: '12px',
                  border: '1px solid var(--outline-variant)',
                }}
              >
                {/* REF tag — top-left */}
                <div className="absolute top-8 left-8">
                  <span
                    className="font-label uppercase"
                    style={{
                      fontSize: '10px',
                      color: '#78716c',
                      border: '1px solid #292524',
                      padding: '4px 8px',
                      borderRadius: '4px',
                    }}
                  >
                    REF: {data.topic.toUpperCase()}
                  </span>
                </div>

                {/* Center content */}
                <div className="flex-1 flex flex-col items-center justify-center px-16 text-center">
                  <span
                    className="font-label uppercase"
                    style={{
                      fontSize: '12px',
                      letterSpacing: '0.1em',
                      color: 'rgba(250, 185, 131, 0.6)',
                      marginBottom: '24px',
                      display: 'block',
                    }}
                  >
                    The Term
                  </span>
                  <p
                    className="font-headline max-w-2xl mx-auto"
                    style={{
                      fontSize: 'clamp(1.5rem, 3vw, 2.25rem)',
                      lineHeight: 1.6,
                      color: 'var(--on-surface)',
                    }}
                  >
                    {card.front}
                  </p>
                </div>

                {/* Bottom action bar */}
                <div
                  className="flex items-center justify-between px-12"
                  style={{
                    height: '128px',
                    background: 'var(--surface-container-high)',
                    borderTop: '1px solid var(--outline-variant)',
                  }}
                >
                  {/* ← Previous */}
                  <button
                    onClick={(e) => { e.stopPropagation(); if (currentIndex > 0) goTo(currentIndex - 1, -1); }}
                    disabled={currentIndex === 0}
                    className="flex items-center gap-2 hover:bg-white/5 transition-all duration-300"
                    style={{
                      padding: '12px 24px',
                      borderRadius: '8px',
                      border: '1px solid rgba(81, 68, 59, 0.3)',
                      background: 'transparent',
                      opacity: currentIndex === 0 ? 0.3 : 1,
                    }}
                  >
                    <span className="material-symbols-outlined text-sm" style={{ color: '#a8a29e' }}>arrow_back_ios</span>
                    <span className="font-label uppercase" style={{ fontSize: '12px', letterSpacing: '0.1em', color: '#a8a29e' }}>Prev</span>
                  </button>

                  {/* Show Answer — center primary */}
                  <button
                    onClick={(e) => { e.stopPropagation(); handleFlip(); }}
                    className="flex items-center gap-2 transition-all duration-300 active:scale-95"
                    style={{
                      padding: '12px 48px',
                      borderRadius: '8px',
                      background: '#fab983',
                      color: '#4c2600',
                      boxShadow: '0 10px 15px rgba(250, 185, 131, 0.15)',
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 12px 24px rgba(250, 185, 131, 0.3)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 10px 15px rgba(250, 185, 131, 0.15)'; }}
                  >
                    <span className="material-symbols-outlined text-sm">visibility</span>
                    <span className="font-label uppercase" style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em' }}>Show Answer</span>
                  </button>

                  {/* Next → */}
                  <button
                    onClick={(e) => { e.stopPropagation(); if (currentIndex < total - 1) goTo(currentIndex + 1, 1); }}
                    disabled={currentIndex === total - 1}
                    className="flex items-center gap-2 hover:bg-white/5 transition-all duration-300"
                    style={{
                      padding: '12px 24px',
                      borderRadius: '8px',
                      border: '1px solid rgba(81, 68, 59, 0.3)',
                      background: 'transparent',
                      opacity: currentIndex === total - 1 ? 0.3 : 1,
                    }}
                  >
                    <span className="font-label uppercase" style={{ fontSize: '12px', letterSpacing: '0.1em', color: '#a8a29e' }}>Next</span>
                    <span className="material-symbols-outlined text-sm" style={{ color: '#a8a29e' }}>arrow_forward_ios</span>
                  </button>
                </div>
              </div>

              {/* ── BACK FACE ── */}
              <div
                className="absolute inset-0 flex flex-col overflow-hidden"
                style={{
                  ...cardFaceStyle,
                  ...cardShadow,
                  borderRadius: '12px',
                  border: '1px solid var(--outline-variant)',
                  transform: 'rotateY(180deg)',
                }}
              >
                {/* REF tag — top-left */}
                <div className="absolute top-8 left-8">
                  <span
                    className="font-label uppercase"
                    style={{
                      fontSize: '10px',
                      color: '#78716c',
                      border: '1px solid #292524',
                      padding: '4px 8px',
                      borderRadius: '4px',
                    }}
                  >
                    REF: {data.topic.toUpperCase()}
                  </span>
                </div>

                {/* Center content — answer */}
                <div className="flex-1 flex flex-col items-center justify-center px-16 text-center">
                  <span
                    className="font-label uppercase"
                    style={{
                      fontSize: '12px',
                      letterSpacing: '0.1em',
                      color: 'rgba(250, 185, 131, 0.6)',
                      marginBottom: '24px',
                      display: 'block',
                    }}
                  >
                    The Answer
                  </span>
                  <p
                    className="font-headline max-w-2xl mx-auto"
                    style={{
                      fontSize: 'clamp(1.5rem, 3vw, 2.25rem)',
                      lineHeight: 1.6,
                      color: 'var(--on-surface-variant)',
                    }}
                  >
                    {card.back}
                  </p>
                </div>

                {/* Bottom action bar */}
                <div
                  className="flex items-center justify-between px-12"
                  style={{
                    height: '128px',
                    background: 'var(--surface-container-high)',
                    borderTop: '1px solid var(--outline-variant)',
                  }}
                >
                  {/* ← Previous */}
                  <button
                    onClick={(e) => { e.stopPropagation(); if (currentIndex > 0) goTo(currentIndex - 1, -1); }}
                    disabled={currentIndex === 0}
                    className="flex items-center gap-2 hover:bg-white/5 transition-all duration-300"
                    style={{
                      padding: '12px 24px',
                      borderRadius: '8px',
                      border: '1px solid rgba(81, 68, 59, 0.3)',
                      background: 'transparent',
                      opacity: currentIndex === 0 ? 0.3 : 1,
                    }}
                  >
                    <span className="material-symbols-outlined text-sm" style={{ color: '#a8a29e' }}>arrow_back_ios</span>
                    <span className="font-label uppercase" style={{ fontSize: '12px', letterSpacing: '0.1em', color: '#a8a29e' }}>Prev</span>
                  </button>

                  {/* Hide Answer — center primary */}
                  <button
                    onClick={(e) => { e.stopPropagation(); handleFlip(); }}
                    className="flex items-center gap-2 transition-all duration-300 active:scale-95"
                    style={{
                      padding: '12px 48px',
                      borderRadius: '8px',
                      background: '#fab983',
                      color: '#4c2600',
                      boxShadow: '0 10px 15px rgba(250, 185, 131, 0.15)',
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 12px 24px rgba(250, 185, 131, 0.3)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 10px 15px rgba(250, 185, 131, 0.15)'; }}
                  >
                    <span className="material-symbols-outlined text-sm">visibility_off</span>
                    <span className="font-label uppercase" style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em' }}>Hide Answer</span>
                  </button>

                  {/* Next → */}
                  <button
                    onClick={(e) => { e.stopPropagation(); if (currentIndex < total - 1) goTo(currentIndex + 1, 1); }}
                    disabled={currentIndex === total - 1}
                    className="flex items-center gap-2 hover:bg-white/5 transition-all duration-300"
                    style={{
                      padding: '12px 24px',
                      borderRadius: '8px',
                      border: '1px solid rgba(81, 68, 59, 0.3)',
                      background: 'transparent',
                      opacity: currentIndex === total - 1 ? 0.3 : 1,
                    }}
                  >
                    <span className="font-label uppercase" style={{ fontSize: '12px', letterSpacing: '0.1em', color: '#a8a29e' }}>Next</span>
                    <span className="material-symbols-outlined text-sm" style={{ color: '#a8a29e' }}>arrow_forward_ios</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ═══════ COMPLETION ACTIONS ═══════ */}
      {isComplete && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-4xl mt-12 flex justify-center gap-6"
        >
          <button
            onClick={handleRestart}
            className="flex items-center gap-2 hover:bg-white/5 transition-all duration-300"
            style={{
              padding: '12px 32px',
              borderRadius: '8px',
              border: '1px solid rgba(81, 68, 59, 0.3)',
              background: 'transparent',
            }}
          >
            <span className="material-symbols-outlined text-sm" style={{ color: '#a8a29e' }}>
              restart_alt
            </span>
            <span
              className="font-label uppercase"
              style={{ fontSize: '12px', letterSpacing: '0.1em', color: '#a8a29e' }}
            >
              Restart
            </span>
          </button>
          <button
            onClick={() => onReroll(data.topic)}
            className="flex items-center gap-3 active:scale-95 transition-all duration-300"
            style={{
              padding: '12px 48px',
              borderRadius: '8px',
              background: '#fab983',
              color: '#4c2600',
              boxShadow: '0 10px 15px rgba(250, 185, 131, 0.1)',
            }}
          >
            <span
              className="font-label uppercase"
              style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em' }}
            >
              New Set
            </span>
            <span className="material-symbols-outlined text-sm">
              shuffle
            </span>
          </button>
        </motion.div>
      )}

      {/* ═══════ FLOATING ACTION BUTTONS ═══════ */}
      <div className="fixed bottom-8 right-8 flex gap-4 z-40">
        <button
          className="flex items-center justify-center rounded-full transition-all hover:scale-110"
          style={{
            width: '48px',
            height: '48px',
            background: '#353534',
            color: '#a8a29e',
            boxShadow: '0 20px 25px rgba(0, 0, 0, 0.3)',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#ffffff'; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#a8a29e'; }}
        >
          <span className="material-symbols-outlined">edit_note</span>
        </button>
        <button
          className="flex items-center justify-center rounded-full transition-all hover:scale-110"
          style={{
            width: '48px',
            height: '48px',
            background: '#353534',
            color: '#a8a29e',
            boxShadow: '0 20px 25px rgba(0, 0, 0, 0.3)',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#ffffff'; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#a8a29e'; }}
        >
          <span className="material-symbols-outlined">share</span>
        </button>
      </div>
    </div>
  );
}
