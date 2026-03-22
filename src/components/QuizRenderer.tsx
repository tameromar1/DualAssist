import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, RotateCcw, Shuffle, Trophy, ChevronRight } from 'lucide-react';
import GlowButton from './ui/glow-button';
import { supabase } from '../lib/supabase';
import { useAppStore } from '../store/appStore';
import type { QuizData } from '../types';

interface QuizRendererProps {
  data: QuizData;
  sessionId: string | null;
  /** Called when user hits "Reroll" — triggers a new quiz request */
  onReroll: () => void;
}

type Phase = 'question' | 'results';

export default function QuizRenderer({ data, sessionId, onReroll }: QuizRendererProps) {
  const user = useAppStore((s) => s.user);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(
    Array(data.questions.length).fill(null),
  );
  const [phase, setPhase] = useState<Phase>('question');
  const [savedScore, setSavedScore] = useState<{ score: number; total: number } | null>(null);

  const question = data.questions[currentIndex];
  const selectedAnswer = answers[currentIndex];
  const isAnswered = selectedAnswer !== null;
  const total = data.questions.length;

  const score = answers.filter((a, i) => a === data.questions[i].correct).length;

  const handleOptionClick = useCallback(
    (optionIndex: number) => {
      if (isAnswered) return;
      setAnswers((prev) => {
        const next = [...prev];
        next[currentIndex] = optionIndex;
        return next;
      });
    },
    [isAnswered, currentIndex],
  );

  const handleNext = useCallback(async () => {
    if (currentIndex < total - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      // Last question answered — go to results and save
      setPhase('results');

      const finalScore = answers.filter((a, i) => a === data.questions[i].correct).length;
      setSavedScore({ score: finalScore, total });

      if (user && sessionId) {
        await supabase.from('quiz_results').insert({
          user_id: user.id,
          session_id: sessionId,
          score: finalScore,
          total,
        });
      }
    }
  }, [currentIndex, total, answers, data.questions, user, sessionId]);

  const handleRedo = useCallback(() => {
    setCurrentIndex(0);
    setAnswers(Array(total).fill(null));
    setPhase('question');
    setSavedScore(null);
  }, [total]);

  // ── Results screen ──────────────────────────────────────────────────────────
  if (phase === 'results' && savedScore) {
    const pct = Math.round((savedScore.score / savedScore.total) * 100);
    const emoji = pct === 100 ? '🏆' : pct >= 80 ? '🌟' : pct >= 60 ? '👍' : '📚';
    const label =
      pct === 100
        ? 'Perfect Score!'
        : pct >= 80
          ? 'Great job!'
          : pct >= 60
            ? 'Good effort!'
            : 'Keep studying!';

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.34, 1.56, 0.64, 1] }}
        style={{
          background: 'rgba(255,255,255,0.025)',
          border: '1px solid rgba(124,58,237,0.15)',
          borderRadius: '18px',
          padding: '32px 24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '20px',
          boxShadow: '0 4px 32px rgba(0,0,0,0.2), 0 0 0 1px rgba(255,255,255,0.03) inset',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
        }}
      >
        <Trophy size={36} color="#F59E0B" />

        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {data.topic}
          </p>
          <p style={{ fontSize: '32px', fontWeight: 700, color: '#fff', lineHeight: 1 }}>
            {savedScore.score}/{savedScore.total}
          </p>
          <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.5)', marginTop: '4px' }}>
            {pct}% · {emoji} {label}
          </p>
        </div>

        {/* Per-question breakdown */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {data.questions.map((q, i) => {
            const correct = answers[i] === q.correct;
            return (
              <div
                key={q.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  background: correct ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
                  border: `1px solid ${correct ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}`,
                }}
              >
                {correct
                  ? <CheckCircle size={14} color="#10B981" style={{ flexShrink: 0 }} />
                  : <XCircle size={14} color="#EF4444" style={{ flexShrink: 0 }} />}
                <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.7)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  Q{i + 1}. {q.question}
                </span>
              </div>
            );
          })}
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
          <button
            onClick={handleRedo}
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
              transition: 'background 0.15s',
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.1)')}
            onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.06)')}
          >
            <RotateCcw size={14} />
            Redo Quiz
          </button>
          <button
            onClick={onReroll}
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
              transition: 'background 0.15s',
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(124,58,237,0.3)')}
            onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(124,58,237,0.2)')}
          >
            <Shuffle size={14} />
            New Quiz
          </button>
        </div>
      </motion.div>
    );
  }

  // ── Question screen ─────────────────────────────────────────────────────────
  const progressPct = ((currentIndex + (isAnswered ? 1 : 0)) / total) * 100;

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
      {/* Header: topic + progress */}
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

      {/* Question + options */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.22 }}
          style={{ padding: '18px' }}
        >
          <p style={{ fontSize: '15px', fontWeight: 500, color: '#fff', lineHeight: '1.55', marginBottom: '16px' }}>
            {question.question}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {question.options.map((option, i) => {
              const isSelected = selectedAnswer === i;
              const isCorrect = i === question.correct;
              let bg = 'rgba(255,255,255,0.04)';
              let border = '1px solid rgba(255,255,255,0.08)';
              let color = 'rgba(255,255,255,0.75)';

              if (isAnswered) {
                if (isCorrect) {
                  bg = 'rgba(16,185,129,0.15)';
                  border = '1px solid rgba(16,185,129,0.45)';
                  color = '#6EE7B7';
                } else if (isSelected) {
                  bg = 'rgba(239,68,68,0.15)';
                  border = '1px solid rgba(239,68,68,0.45)';
                  color = '#FCA5A5';
                }
              }

              // Determine glow variant based on answer state
              const glowVariant = isAnswered && isCorrect ? 'green' : isAnswered && isSelected && !isCorrect ? 'red' : 'subtle';
              const glowForceShow = isAnswered && (isCorrect || (isSelected && !isCorrect));

              return (
                <GlowButton
                  key={i}
                  variant={glowVariant}
                  borderRadius="10px"
                  forceShow={glowForceShow}
                  style={{ width: '100%' }}
                >
                <motion.button
                  whileTap={isAnswered ? {} : { scale: 0.99 }}
                  onClick={() => handleOptionClick(i)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '11px 14px',
                    borderRadius: '10px',
                    background: bg,
                    border,
                    color,
                    fontSize: '14px',
                    lineHeight: '1.45',
                    textAlign: 'left',
                    cursor: isAnswered ? 'default' : 'pointer',
                    transition: 'background 0.2s, border-color 0.2s, color 0.2s',
                  }}
                  onMouseEnter={(e) => {
                    if (!isAnswered) {
                      (e.currentTarget as HTMLButtonElement).style.background = 'rgba(124,58,237,0.12)';
                      (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(124,58,237,0.3)';
                      (e.currentTarget as HTMLButtonElement).style.color = '#fff';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isAnswered) {
                      (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)';
                      (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.08)';
                      (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.75)';
                    }
                  }}
                >
                  {/* Letter badge */}
                  <span
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '6px',
                      background: isAnswered && isCorrect
                        ? 'rgba(16,185,129,0.3)'
                        : isAnswered && isSelected
                          ? 'rgba(239,68,68,0.3)'
                          : 'rgba(255,255,255,0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '11px',
                      fontWeight: 700,
                      flexShrink: 0,
                      color: isAnswered && isCorrect ? '#6EE7B7' : isAnswered && isSelected ? '#FCA5A5' : 'rgba(255,255,255,0.5)',
                    }}
                  >
                    {['A', 'B', 'C', 'D'][i]}
                  </span>
                  <span style={{ flex: 1 }}>
                    {/* Strip the "A) " prefix if present since we show the badge */}
                    {option.replace(/^[A-D]\)\s*/, '')}
                  </span>
                  {isAnswered && isCorrect && <CheckCircle size={15} color="#10B981" style={{ flexShrink: 0 }} />}
                  {isAnswered && isSelected && !isCorrect && <XCircle size={15} color="#EF4444" style={{ flexShrink: 0 }} />}
                </motion.button>
                </GlowButton>
              );
            })}
          </div>

          {/* Explanation (shown after answering) */}
          <AnimatePresence>
            {isAnswered && (
              <motion.div
                initial={{ opacity: 0, height: 0, marginTop: 0 }}
                animate={{ opacity: 1, height: 'auto', marginTop: 14 }}
                exit={{ opacity: 0, height: 0, marginTop: 0 }}
                transition={{ duration: 0.25 }}
                style={{ overflow: 'hidden' }}
              >
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: '10px',
                    background: 'rgba(124,58,237,0.08)',
                    border: '1px solid rgba(124,58,237,0.2)',
                    fontSize: '13px',
                    color: 'rgba(255,255,255,0.7)',
                    lineHeight: '1.6',
                  }}
                >
                  <span style={{ fontWeight: 600, color: '#A78BFA' }}>Explanation: </span>
                  {question.explanation}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>

      {/* Next / Finish button */}
      <AnimatePresence>
        {isAnswered && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ padding: '0 18px 16px', display: 'flex', justifyContent: 'flex-end' }}
          >
            <button
              onClick={handleNext}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                height: '38px',
                padding: '0 18px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)',
                border: 'none',
                color: '#fff',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {currentIndex < total - 1 ? 'Next Question' : 'See Results'}
              <ChevronRight size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
