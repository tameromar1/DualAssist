import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useAppStore } from '../store/appStore';

type AuthTab = 'login' | 'signup';

const Auth = () => {
  const navigate = useNavigate();
  const setMode = useAppStore((s) => s.setMode);
  useEffect(() => { document.title = 'DualAssist — Welcome'; }, []);
  const [tab, setTab] = useState<AuthTab>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (tab === 'signup') {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: displayName || email.split('@')[0] },
          },
        });
        if (signUpError) throw signUpError;
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
      }
      setMode('study');
      navigate('/app');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100dvh',
      background: 'var(--background)',
      backgroundImage: 'radial-gradient(ellipse 80% 50% at 50% 0%, rgba(250,185,131,0.05) 0%, transparent 55%)',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', padding: '32px 16px',
    }}>

      {/* Logotype above card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        style={{ textAlign: 'center', marginBottom: '36px' }}
      >
        <h1 style={{
          fontFamily: 'Newsreader, serif', fontStyle: 'italic',
          fontSize: '44px', color: '#fab983', fontWeight: 400,
          letterSpacing: '-0.02em', lineHeight: 1, marginBottom: '10px',
        }}>DualAssist</h1>
        <p style={{
          fontFamily: 'Manrope, sans-serif', fontSize: '10px',
          letterSpacing: '0.2em', color: 'rgba(250,185,131,0.3)',
          textTransform: 'uppercase',
        }}>AI-Powered Learning</p>
      </motion.div>

      {/* Login card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        style={{
          background: 'var(--surface-container-low)', borderRadius: '16px', padding: '40px',
          width: '100%', maxWidth: '420px',
          boxShadow: '0 24px 64px rgba(0,0,0,0.5)',
          border: '1px solid var(--outline-variant)',
        }}
      >
        <h2 style={{
          fontFamily: 'Newsreader, serif', fontStyle: 'italic',
          fontSize: '26px', color: 'var(--on-surface)', fontWeight: 400,
          marginBottom: '4px', lineHeight: 1.2,
        }}>{tab === 'login' ? 'Welcome back.' : 'Create your account.'}</h2>
        <p style={{
          fontFamily: 'Manrope, sans-serif', fontSize: '13px',
          color: 'var(--on-surface-variant)', marginBottom: '32px',
        }}>{tab === 'login' ? 'Sign in to your account to continue.' : 'Start learning with DualAssist.'}</p>

        {forgotMode ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <h2 style={{ fontFamily: 'Newsreader, serif', fontStyle: 'italic', fontSize: '24px', color: '#ece9e4', fontWeight: 400, margin: 0 }}>
              Reset your password
            </h2>
            <p style={{ fontFamily: 'Manrope, sans-serif', fontSize: '13px', color: 'rgba(210,190,170,0.7)', margin: 0 }}>
              Enter your email and we&apos;ll send a reset link valid for 15 minutes.
            </p>

            {resetSent ? (
              <p style={{ fontFamily: 'Manrope, sans-serif', fontSize: '13px', color: '#fab983', textAlign: 'center', margin: 0 }}>
                Check your email for a reset link.
              </p>
            ) : (
              <>
                <div>
                  <label style={{ display: 'block', fontFamily: 'Manrope, sans-serif', fontSize: '9px', letterSpacing: '0.16em', textTransform: 'uppercase' as const, color: 'rgba(250,185,131,0.7)', marginBottom: '8px', fontWeight: 600 }}>
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    style={{ width: '100%', background: 'transparent', border: 'none', borderBottom: '1px solid rgba(250,185,131,0.15)', outline: 'none', padding: '8px 0', fontFamily: 'Manrope, sans-serif', fontSize: '14px', color: '#ece9e4', caretColor: '#fab983' }}
                  />
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!email) return;
                    setLoading(true);
                    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
                      email,
                      { redirectTo: window.location.origin + '/reset-password' }
                    );
                    setLoading(false);
                    if (!resetError) setResetSent(true);
                    else setError(resetError.message);
                  }}
                  disabled={loading}
                  style={{ width: '100%', padding: '16px', background: '#fab983', border: 'none', borderRadius: '10px', cursor: 'pointer', fontFamily: 'Newsreader, serif', fontStyle: 'italic', fontSize: '18px', color: '#131210', transition: 'background 200ms' }}
                >
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => { setForgotMode(false); setResetSent(false); setError(null); }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'Manrope, sans-serif', fontSize: '12px', color: 'rgba(250,185,131,0.6)', textAlign: 'center' }}
            >
              &larr; Back to sign in
            </button>
          </div>
        ) : ( <>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>

          {/* Display Name (signup only) */}
          {tab === 'signup' && (
            <div>
              <label style={{
                display: 'block', fontFamily: 'Manrope, sans-serif',
                fontSize: '9px', letterSpacing: '0.16em',
                textTransform: 'uppercase' as const,
                color: 'rgba(250,185,131,0.7)', marginBottom: '8px', fontWeight: 600,
              }}>Username</label>
              <input
                type="text"
                placeholder="Choose a username"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                style={{
                  width: '100%', background: 'transparent', border: 'none',
                  borderBottom: '1px solid var(--outline-variant)', outline: 'none',
                  padding: '8px 0', fontFamily: 'Manrope, sans-serif',
                  fontSize: '14px', color: 'var(--on-surface)', caretColor: '#fab983',
                }}
              />
            </div>
          )}

          {/* Email field */}
          <div>
            <label style={{
              display: 'block', fontFamily: 'Manrope, sans-serif',
              fontSize: '9px', letterSpacing: '0.16em',
              textTransform: 'uppercase' as const,
              color: 'rgba(250,185,131,0.7)', marginBottom: '8px', fontWeight: 600,
            }}>Email</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              style={{
                width: '100%', background: 'transparent', border: 'none',
                borderBottom: '1px solid rgba(250,185,131,0.15)', outline: 'none',
                padding: '8px 0', fontFamily: 'Manrope, sans-serif',
                fontSize: '14px', color: '#ece9e4', caretColor: '#fab983',
              }}
            />
          </div>

          {/* Password field */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <label style={{
                fontFamily: 'Manrope, sans-serif', fontSize: '9px',
                letterSpacing: '0.16em', textTransform: 'uppercase' as const,
                color: 'rgba(250,185,131,0.7)', fontWeight: 600,
              }}>Password</label>
              {tab === 'login' && (
                <button type="button" onClick={() => setForgotMode(true)} style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  fontFamily: 'Manrope, sans-serif', fontSize: '9px',
                  letterSpacing: '0.12em', textTransform: 'uppercase' as const,
                  color: 'rgba(250,185,131,0.5)',
                }}>Forgot password?</button>
              )}
            </div>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              minLength={6}
              style={{
                width: '100%', background: 'transparent', border: 'none',
                borderBottom: '1px solid rgba(250,185,131,0.15)', outline: 'none',
                padding: '8px 0', fontFamily: 'Manrope, sans-serif',
                fontSize: '14px', color: '#ece9e4', caretColor: '#fab983',
              }}
            />
          </div>

          {/* Sign In button */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%', padding: '16px',
              background: loading ? 'rgba(250,185,131,0.55)' : '#fab983',
              border: 'none', borderRadius: '10px',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontFamily: 'Newsreader, serif', fontStyle: 'italic',
              fontSize: '18px', color: '#131210',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              gap: '10px', marginTop: '4px', transition: 'background 200ms ease',
            }}
            onMouseEnter={e => { if (!loading) (e.currentTarget as HTMLElement).style.background = '#fcc49a' }}
            onMouseLeave={e => { if (!loading) (e.currentTarget as HTMLElement).style.background = '#fab983' }}
          >
            {loading ? 'Authenticating...' : (
              <>
                {tab === 'login' ? 'Sign In' : 'Create Account'}
                <svg width="15" height="15" viewBox="0 0 24 24" fill="#131210"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"/></svg>
              </>
            )}
          </button>
        </form>

        {/* Create account / Sign in link */}
        <p style={{
          textAlign: 'center', fontFamily: 'Manrope, sans-serif',
          fontSize: '12px', color: 'rgba(210,190,170,0.6)', marginTop: '20px',
        }}>
          {tab === 'login' ? (
            <>
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => { setTab('signup'); setError(null); }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'Manrope, sans-serif', fontSize: '12px', color: '#fab983', fontWeight: 500 }}
              >Create an account</button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => { setTab('login'); setError(null); }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'Manrope, sans-serif', fontSize: '12px', color: '#fab983', fontWeight: 500 }}
              >Sign in</button>
            </>
          )}
        </p>
        </> )}

        {/* Error message */}
        <AnimatePresence>
          {error && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              style={{ textAlign: 'center', fontFamily: 'Manrope, sans-serif', fontSize: '12px', color: '#dd6974', marginTop: '12px' }}
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>
      </motion.div>

    </div>
  );
};

export default Auth;
