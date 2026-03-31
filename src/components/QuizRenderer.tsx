import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useAppStore } from '../store/appStore';
import type { QuizData } from '../types';

interface QuizRendererProps {
  data: QuizData;
  sessionId: string | null;
  onReroll: () => void;
}

type Phase = 'question' | 'results';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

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
  const isLongQuestion = question?.question?.length > 100;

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

  const handleHome = useCallback(() => {
    // Return to welcome/dashboard
    handleRedo();
  }, [handleRedo]);

  // ═══════════════════════════════════════════════════════
  // FINAL SCORE SCREEN
  // ═══════════════════════════════════════════════════════
  if (phase === 'results' && savedScore) {
    const pct = Math.round((savedScore.score / savedScore.total) * 100);
    const label =
      pct === 100 ? 'Perfect Mastery' : pct >= 80 ? 'Exceptional Retainment' : pct >= 60 ? 'Strong Foundation' : 'Room for Growth';

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
      >
        {/* Header */}
        <header style={{ marginBottom: '48px' }}>
          <div
            style={{
              display: 'inline-block',
              padding: '4px 12px',
              background: 'var(--surface-container-highest)',
              borderRadius: 'var(--radius-full)',
              marginBottom: '16px',
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-label)',
                fontSize: '10px',
                textTransform: 'uppercase',
                letterSpacing: '0.15em',
                color: 'var(--primary)',
                fontWeight: 700,
              }}
            >
              Session Complete
            </span>
          </div>
          <h2
            className="font-headline"
            style={{
              fontSize: 'clamp(2.5rem, 5vw, 3.5rem)',
              color: 'var(--on-surface)',
              lineHeight: 1.1,
              margin: 0,
            }}
          >
            Your intellectual harvest.
          </h2>
          <p
            style={{
              fontFamily: 'var(--font-body)',
              color: 'var(--on-surface-variant)',
              fontSize: '18px',
              marginTop: '16px',
              maxWidth: '540px',
            }}
          >
            Reflection is the catalyst of mastery. You've concluded the current study cycle with exceptional clarity.
          </p>
        </header>

        {/* Asymmetric Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.2fr 0.8fr',
            gap: '40px',
          }}
        >
          {/* Left Column: Big Score */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
            {/* Score Card */}
            <div
              style={{
                background: 'var(--surface-container-low)',
                padding: '64px 40px',
                borderRadius: 'var(--radius-xl)',
                position: 'relative',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
              }}
            >
              {/* Ghost score */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  opacity: 0.1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                  userSelect: 'none',
                }}
              >
                <span className="font-headline" style={{ fontSize: '300px', fontStyle: 'italic' }}>
                  {savedScore.score * 10}
                </span>
              </div>

              <div style={{ position: 'relative', zIndex: 1 }}>
                <span
                  style={{
                    fontFamily: 'var(--font-label)',
                    fontSize: '14px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.4em',
                    color: 'var(--primary)',
                    display: 'block',
                    marginBottom: '24px',
                  }}
                >
                  Final Mastery Score
                </span>

                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: '8px' }}>
                  <span className="font-headline" style={{ fontSize: 'clamp(80px, 12vw, 180px)', lineHeight: 1, color: 'var(--on-surface)', fontWeight: 300 }}>
                    {savedScore.score}
                  </span>
                  <span className="font-headline" style={{ fontSize: 'clamp(2rem, 4vw, 3.5rem)', color: 'var(--primary-container)' }}>
                    /{savedScore.total}
                  </span>
                </div>

                <div style={{ marginTop: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                  <div style={{ height: '2px', width: '48px', background: 'rgba(81, 68, 59, 0.3)' }} />
                  <span className="font-headline" style={{ fontStyle: 'italic', fontSize: 'clamp(1.25rem, 2vw, 1.5rem)', color: 'var(--on-surface-variant)' }}>
                    {label}
                  </span>
                  <div style={{ height: '2px', width: '48px', background: 'rgba(81, 68, 59, 0.3)' }} />
                </div>
              </div>
            </div>

            {/* Bento sub-grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div
                style={{
                  background: 'var(--surface-container-low)',
                  padding: '24px',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid rgba(81, 68, 59, 0.1)',
                }}
              >
                <span className="material-symbols-outlined" style={{ color: 'var(--primary)', marginBottom: '16px', display: 'block' }}>
                  auto_awesome
                </span>
                <h4 className="font-headline" style={{ fontSize: '20px', color: 'var(--on-surface)', marginBottom: '8px' }}>
                  New Concepts Mastered
                </h4>
                <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--on-surface-variant)' }}>
                  {savedScore.score} out of {savedScore.total} concepts demonstrated.
                </p>
              </div>
              <div
                style={{
                  background: 'var(--surface-container-high)',
                  padding: '24px',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid rgba(81, 68, 59, 0.1)',
                }}
              >
                <span className="material-symbols-outlined" style={{ color: 'var(--tertiary)', marginBottom: '16px', display: 'block' }}>
                  psychology
                </span>
                <h4 className="font-headline" style={{ fontSize: '20px', color: 'var(--on-surface)', marginBottom: '8px' }}>
                  Recall Accuracy
                </h4>
                <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--on-surface-variant)' }}>
                  {pct}% confidence rating across all questions.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Stats & Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Session Summary Card */}
            <div
              className="glass-panel"
              style={{
                padding: '32px',
                borderRadius: 'var(--radius-xl)',
                border: '1px solid rgba(81, 68, 59, 0.2)',
              }}
            >
              <h3 className="font-headline" style={{ fontSize: '24px', color: 'var(--on-surface)', marginBottom: '32px' }}>
                Session Summary
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                {/* Stat rows */}
                {[
                  { icon: 'schedule', label: 'Time Taken', value: `${total * 2}m approx`, extra: '' },
                  { icon: 'local_fire_department', label: 'Questions', value: `${total} Total`, extra: 'star' },
                  { icon: 'school', label: 'Mastered', value: `${savedScore.score} Concepts`, extra: '' },
                ].map((stat) => (
                  <div key={stat.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <div
                        style={{
                          padding: '12px',
                          background: 'var(--surface-container-highest)',
                          borderRadius: 'var(--radius-lg)',
                          transition: 'transform 200ms',
                        }}
                      >
                        <span className="material-symbols-outlined" style={{ color: 'var(--primary)' }}>{stat.icon}</span>
                      </div>
                      <div>
                        <p style={{ fontFamily: 'var(--font-label)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--on-surface-variant)', margin: 0 }}>
                          {stat.label}
                        </p>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '18px', fontWeight: 600, color: 'var(--on-surface)', margin: 0 }}>
                          {stat.value}
                        </p>
                      </div>
                    </div>
                    {stat.extra === 'star' && (
                      <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontVariationSettings: "'FILL' 1" }}>star</span>
                    )}
                  </div>
                ))}
              </div>

              {/* Progress bar */}
              <div style={{ marginTop: '40px', height: '4px', background: 'var(--surface-container-lowest)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${pct}%`,
                    background: 'var(--primary)',
                    borderRadius: 'var(--radius-full)',
                    boxShadow: '0 0 8px rgba(250, 185, 131, 0.5)',
                    transition: 'width 1000ms ease-out',
                  }}
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <button
                onClick={handleRedo}
                style={{
                  width: '100%',
                  background: 'var(--primary)',
                  color: 'var(--on-primary)',
                  fontWeight: 700,
                  padding: '16px',
                  borderRadius: 'var(--radius-lg)',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  fontSize: '14px',
                  transition: 'all 200ms',
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>visibility</span>
                Review Answers
              </button>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <button
                  onClick={handleRedo}
                  style={{
                    background: 'var(--surface-container-highest)',
                    color: 'var(--on-surface)',
                    fontWeight: 600,
                    padding: '16px',
                    borderRadius: 'var(--radius-lg)',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    fontSize: '14px',
                    transition: 'all 200ms',
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--surface-bright)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--surface-container-highest)'; }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>refresh</span>
                  Try Again
                </button>
                <button
                  onClick={onReroll}
                  style={{
                    background: 'var(--surface-container-highest)',
                    color: 'var(--on-surface)',
                    fontWeight: 600,
                    padding: '16px',
                    borderRadius: 'var(--radius-lg)',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    fontSize: '14px',
                    transition: 'all 200ms',
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--surface-bright)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--surface-container-highest)'; }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>home</span>
                  New Quiz
                </button>
              </div>

              <button
                style={{
                  marginTop: '16px',
                  fontFamily: 'var(--font-label)',
                  fontSize: '10px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.2em',
                  color: 'var(--on-surface-variant)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '8px',
                  width: '100%',
                  textAlign: 'center',
                  transition: 'color 200ms',
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--primary)'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--on-surface-variant)'; }}
              >
                Download Transcript (PDF)
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  // ═══════════════════════════════════════════════════════
  // QUESTION SCREEN
  // ═══════════════════════════════════════════════════════
  const progressPct = ((currentIndex + (isAnswered ? 1 : 0)) / total) * 100;

  return (
    <div>
      {/* ── Progress Header ── */}
      <header style={{ marginBottom: '48px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px' }}>
          <div>
            <span
              style={{
                fontFamily: 'var(--font-label)',
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--primary)',
                textTransform: 'uppercase',
                letterSpacing: '0.2em',
                display: 'block',
                marginBottom: '4px',
              }}
            >
              Current Session
            </span>
            <h1 className="font-headline" style={{ fontSize: '2.25rem', fontWeight: 500, color: 'var(--on-surface)', margin: 0 }}>
              {data.topic}
            </h1>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontFamily: 'var(--font-label)', fontSize: '14px', fontWeight: 500, color: 'rgba(229, 226, 225, 0.6)' }}>
              {currentIndex + 1} <span style={{ color: 'rgba(229, 226, 225, 0.3)' }}>/ {total}</span>
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div style={{ height: '6px', width: '100%', background: 'var(--surface-container-low)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
          <motion.div
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 1, ease: 'easeOut' }}
            style={{
              height: '100%',
              background: 'var(--primary)',
              borderRadius: 'var(--radius-full)',
              boxShadow: '0 0 15px rgba(250, 185, 131, 0.3)',
            }}
          />
        </div>
      </header>

      {/* ── Question + Options ── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -30 }}
          transition={{ duration: 0.25 }}
        >
          {isLongQuestion ? (
            /* ═══ LONG QUESTION LAYOUT (full-width) ═══ */
            <div>
              {/* Breadcrumb bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '32px' }}>
                <span style={{ fontFamily: 'var(--font-label)', fontSize: '10px', letterSpacing: '0.2em', color: 'var(--primary)', textTransform: 'uppercase', flexShrink: 0 }}>
                  {data.topic}
                </span>
                <div style={{ flex: 1, height: '1px', background: 'rgba(81, 68, 59, 0.2)' }} />
                <span style={{ fontFamily: 'var(--font-label)', fontSize: '10px', letterSpacing: '0.2em', color: 'var(--on-surface-variant)', textTransform: 'uppercase', flexShrink: 0 }}>
                  Question {currentIndex + 1} of {total}
                </span>
              </div>

              {/* Question text */}
              <h1 className="font-headline" style={{ fontSize: 'clamp(1.75rem, 3.5vw, 3rem)', color: 'var(--on-surface)', lineHeight: 1.2, marginBottom: '48px' }}>
                {question.question}
              </h1>

              {/* 2×2 Bento Grid Options */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '48px' }}>
                {question.options.map((option, i) => {
                  const isSelected = selectedAnswer === i;
                  const isCorrect = i === question.correct;
                  const optionText = option.replace(/^[A-D]\)\s*/, '');

                  let cardStyle: React.CSSProperties = {
                    padding: '24px',
                    borderRadius: 'var(--radius-xl)',
                    position: 'relative',
                    cursor: isAnswered ? 'default' : 'pointer',
                    transition: 'all 300ms',
                    background: 'var(--surface-container-low)',
                    outline: '1px solid rgba(81, 68, 59, 0.1)',
                  };

                  let labelColor = 'var(--on-surface-variant)';
                  let statusIcon: React.ReactNode = null;
                  let statusLabel: React.ReactNode = null;

                  if (isAnswered) {
                    if (isCorrect) {
                      cardStyle = {
                        ...cardStyle,
                        background: 'var(--surface-container-highest)',
                        borderLeft: '4px solid rgba(74, 222, 128, 0.6)',
                        outline: '1px solid rgba(74, 222, 128, 0.3)',
                      };
                      labelColor = '#4ade80';
                      statusIcon = <span className="material-symbols-outlined" style={{ color: '#4ade80', fontVariationSettings: "'FILL' 1" }}>check_circle</span>;
                      statusLabel = (
                        <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '10px', fontFamily: 'var(--font-label)', color: '#4ade80', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#4ade80' }} />
                          Correct Answer
                        </div>
                      );
                    } else if (isSelected) {
                      cardStyle = {
                        ...cardStyle,
                        borderLeft: '4px solid rgba(255, 180, 171, 0.4)',
                        outline: '1px solid rgba(255, 180, 171, 0.2)',
                      };
                      labelColor = 'var(--error)';
                      statusIcon = <span className="material-symbols-outlined" style={{ color: 'var(--error)', fontVariationSettings: "'FILL' 1" }}>cancel</span>;
                      statusLabel = (
                        <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '10px', fontFamily: 'var(--font-label)', color: 'var(--error)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--error)' }} />
                          Your Selection
                        </div>
                      );
                    } else {
                      cardStyle = { ...cardStyle, opacity: 0.6, cursor: 'not-allowed' };
                    }
                  }

                  return (
                    <div
                      key={i}
                      onClick={() => handleOptionClick(i)}
                      style={cardStyle}
                      onMouseEnter={(e) => {
                        if (!isAnswered) {
                          (e.currentTarget as HTMLDivElement).style.background = 'var(--surface-container)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isAnswered) {
                          (e.currentTarget as HTMLDivElement).style.background = 'var(--surface-container-low)';
                        }
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                        <span style={{ fontFamily: 'var(--font-label)', fontSize: '12px', color: labelColor }}>
                          OPTION {LETTERS[i]}
                        </span>
                        {statusIcon}
                      </div>
                      <h3 className="font-headline" style={{ fontSize: '1.5rem', color: 'var(--on-surface)', marginBottom: '8px' }}>
                        {optionText.split(' ').slice(0, 3).join(' ')}
                      </h3>
                      <p style={{ fontSize: '14px', color: 'var(--on-surface-variant)', lineHeight: 1.6 }}>
                        {optionText}
                      </p>
                      {statusLabel}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* ═══ SHORT QUESTION LAYOUT (12-column grid) ═══ */
            <div style={{ display: 'grid', gridTemplateColumns: '5fr 7fr', gap: '48px', alignItems: 'start' }}>
              {/* Left: Question Card */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                <div
                  style={{
                    background: 'var(--surface-container-low)',
                    padding: '32px',
                    borderRadius: 'var(--radius-xl)',
                    border: '1px solid rgba(81, 68, 59, 0.1)',
                    overflow: 'hidden',
                    position: 'relative',
                  }}
                >
                  {/* Decorative glow */}
                  <div style={{ position: 'absolute', top: '-16px', right: '-16px', width: '96px', height: '96px', background: 'rgba(250, 185, 131, 0.05)', borderRadius: '50%', filter: 'blur(32px)' }} />

                  <span
                    style={{
                      fontFamily: 'var(--font-label)',
                      fontSize: '10px',
                      fontWeight: 700,
                      color: 'rgba(250, 185, 131, 0.4)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.15em',
                      display: 'block',
                      marginBottom: '16px',
                    }}
                  >
                    Inquiry
                  </span>

                  <p className="font-headline" style={{ fontSize: '1.5rem', lineHeight: 1.5, color: 'var(--on-surface)', fontStyle: 'italic', margin: 0 }}>
                    "{question.question}"
                  </p>

                  {/* Hint row */}
                  <div style={{ marginTop: '48px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: 'var(--surface-container-high)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '16px', color: 'var(--primary)' }}>lightbulb</span>
                    </div>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: 'rgba(229, 226, 225, 0.5)', fontStyle: 'italic' }}>
                      Focus on the subjective experience.
                    </span>
                  </div>
                </div>
              </div>

              {/* Right: Options List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {question.options.map((option, i) => {
                  const isSelected = selectedAnswer === i;
                  const isCorrect = i === question.correct;
                  const optionText = option.replace(/^[A-D]\)\s*/, '');

                  let bg = 'var(--surface-container-low)';
                  let border = '1px solid transparent';
                  let shadow = 'none';
                  let badgeBg = 'var(--surface-container-highest)';
                  let badgeColor = 'rgba(229, 226, 225, 0.4)';
                  let textColor = 'rgba(229, 226, 225, 0.7)';
                  let rightContent: React.ReactNode = null;

                  if (isAnswered && isCorrect) {
                    bg = 'var(--surface-container-highest)';
                    border = '1px solid rgba(74, 222, 128, 0.2)';
                    shadow = '0 0 30px rgba(74, 222, 128, 0.05)';
                    badgeBg = 'rgba(74, 222, 128, 0.2)';
                    badgeColor = '#4ade80';
                    textColor = 'var(--on-surface)';
                    rightContent = (
                      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                        <span style={{ fontFamily: 'var(--font-label)', fontSize: '10px', fontWeight: 700, color: '#4ade80', textTransform: 'uppercase', letterSpacing: '0.15em' }}>
                          Correct Answer
                        </span>
                        <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: '#4ade80', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <span className="material-symbols-outlined" style={{ fontSize: '14px', color: '#000', fontVariationSettings: "'FILL' 1" }}>check</span>
                        </div>
                      </div>
                    );
                  } else if (isAnswered && isSelected && !isCorrect) {
                    bg = 'var(--surface-container-low)';
                    border = '1px solid rgba(255, 180, 171, 0.2)';
                    badgeBg = 'rgba(255, 180, 171, 0.2)';
                    badgeColor = 'var(--error)';
                    textColor = 'var(--on-surface-variant)';
                    rightContent = (
                      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                        <span style={{ fontFamily: 'var(--font-label)', fontSize: '10px', fontWeight: 700, color: 'var(--error)', textTransform: 'uppercase', letterSpacing: '0.15em' }}>
                          Wrong
                        </span>
                        <span className="material-symbols-outlined" style={{ fontSize: '18px', color: 'var(--error)', fontVariationSettings: "'FILL' 1" }}>cancel</span>
                      </div>
                    );
                  }

                  return (
                    <button
                      key={i}
                      onClick={() => handleOptionClick(i)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '24px',
                        padding: '24px',
                        borderRadius: 'var(--radius-lg)',
                        background: bg,
                        border,
                        boxShadow: shadow,
                        cursor: isAnswered ? 'default' : 'pointer',
                        transition: 'all 300ms',
                        position: 'relative',
                        overflow: 'hidden',
                      }}
                      onMouseEnter={(e) => {
                        if (!isAnswered) {
                          (e.currentTarget as HTMLButtonElement).style.background = 'var(--surface-container)';
                          const badge = e.currentTarget.querySelector('[data-badge]') as HTMLElement;
                          if (badge) badge.style.color = 'var(--primary)';
                          const text = e.currentTarget.querySelector('[data-text]') as HTMLElement;
                          if (text) text.style.color = 'var(--on-surface)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isAnswered) {
                          (e.currentTarget as HTMLButtonElement).style.background = 'var(--surface-container-low)';
                          const badge = e.currentTarget.querySelector('[data-badge]') as HTMLElement;
                          if (badge) badge.style.color = 'rgba(229, 226, 225, 0.4)';
                          const text = e.currentTarget.querySelector('[data-text]') as HTMLElement;
                          if (text) text.style.color = 'rgba(229, 226, 225, 0.7)';
                        }
                      }}
                    >
                      {/* Green gradient overlay for correct */}
                      {isAnswered && isCorrect && (
                        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, rgba(74, 222, 128, 0.05), transparent)', pointerEvents: 'none' }} />
                      )}

                      {/* Letter badge */}
                      <span
                        data-badge
                        style={{
                          width: '40px',
                          height: '40px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: 'var(--radius-md)',
                          background: badgeBg,
                          fontFamily: 'var(--font-label)',
                          fontSize: '14px',
                          fontWeight: 700,
                          color: badgeColor,
                          flexShrink: 0,
                          position: 'relative',
                          zIndex: 1,
                          transition: 'color 300ms',
                        }}
                      >
                        {LETTERS[i]}
                      </span>

                      {/* Option text */}
                      <span
                        data-text
                        style={{
                          fontFamily: 'var(--font-body)',
                          fontSize: '18px',
                          fontWeight: isAnswered && isCorrect ? 600 : 500,
                          color: textColor,
                          position: 'relative',
                          zIndex: 1,
                          transition: 'color 300ms',
                        }}
                      >
                        {optionText}
                      </span>

                      {rightContent}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Curator's Insight (feedback after answering) ── */}
          <AnimatePresence>
            {isAnswered && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                style={{ overflow: 'hidden' }}
              >
                {isLongQuestion ? (
                  /* Long question explanation */
                  <div
                    style={{
                      background: 'rgba(28, 27, 27, 0.5)',
                      borderRadius: '16px',
                      padding: '48px',
                      position: 'relative',
                      overflow: 'hidden',
                      outline: '1px solid rgba(81, 68, 59, 0.2)',
                    }}
                  >
                    <div style={{ position: 'absolute', top: 0, right: 0, width: '256px', height: '256px', background: 'rgba(250, 185, 131, 0.05)', filter: 'blur(100px)', borderRadius: '50%', marginRight: '-128px', marginTop: '-128px' }} />

                    <div style={{ display: 'flex', gap: '32px', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
                      <div style={{ width: '64px', height: '64px', borderRadius: 'var(--radius-xl)', background: 'rgba(250, 185, 131, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <span className="material-symbols-outlined" style={{ fontSize: '32px', color: 'var(--primary)' }}>lightbulb</span>
                      </div>
                      <div style={{ flex: 1 }}>
                        <h4 className="font-headline" style={{ fontSize: '24px', marginBottom: '16px', color: 'var(--on-surface)' }}>
                          Understanding the Answer
                        </h4>
                        <div style={{ fontFamily: 'var(--font-body)', color: 'var(--on-surface-variant)', lineHeight: 1.7, maxWidth: '640px' }}>
                          <p style={{ marginBottom: '16px' }}>{question.explanation}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Short question insight panel */
                  <div
                    style={{
                      marginTop: '40px',
                      background: 'var(--surface-container-lowest)',
                      padding: '24px',
                      borderRadius: 'var(--radius-xl)',
                      borderLeft: '4px solid var(--primary)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
                      <span className="material-symbols-outlined" style={{ color: 'var(--primary)', marginTop: '2px' }}>auto_awesome</span>
                      <div>
                        <h4
                          style={{
                            fontFamily: 'var(--font-label)',
                            fontSize: '12px',
                            fontWeight: 700,
                            color: 'var(--primary)',
                            textTransform: 'uppercase',
                            letterSpacing: '0.1em',
                            marginBottom: '8px',
                          }}
                        >
                          Curator's Insight
                        </h4>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: 'rgba(229, 226, 225, 0.7)', lineHeight: 1.65 }}>
                          {selectedAnswer === question.correct ? 'Correct. ' : 'Incorrect. '}
                          {question.explanation}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Action Footer ── */}
          <AnimatePresence>
            {isAnswered && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                style={{
                  paddingTop: '32px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <button
                  style={{
                    fontFamily: 'var(--font-label)',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: 'rgba(229, 226, 225, 0.4)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.15em',
                    transition: 'color 200ms',
                    padding: 0,
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--on-surface)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(229, 226, 225, 0.4)'; }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>flag</span>
                  Report Issue
                </button>

                <div style={{ display: 'flex', gap: '16px' }}>
                  <button
                    style={{
                      padding: '12px 24px',
                      borderRadius: 'var(--radius-lg)',
                      border: '1px solid rgba(81, 68, 59, 0.3)',
                      background: 'transparent',
                      fontFamily: 'var(--font-label)',
                      fontSize: '14px',
                      fontWeight: 700,
                      color: 'var(--on-surface)',
                      cursor: 'pointer',
                      transition: 'all 200ms',
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--surface-container-high)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                  >
                    Review
                  </button>
                  <button
                    onClick={() => void handleNext()}
                    style={{
                      padding: '12px 32px',
                      borderRadius: 'var(--radius-lg)',
                      background: 'var(--primary)',
                      color: 'var(--on-primary)',
                      fontFamily: 'var(--font-label)',
                      fontSize: '14px',
                      fontWeight: 700,
                      border: 'none',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      transition: 'transform 200ms',
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1.02)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)'; }}
                  >
                    {currentIndex < total - 1 ? 'Next Question' : 'See Results'}
                    <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>arrow_forward</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
