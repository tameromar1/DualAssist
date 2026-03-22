import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, User, Loader2, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import GlowButton from '../components/ui/glow-button';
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

  const tabVariants = {
    hidden: { opacity: 0, x: tab === 'login' ? -20 : 20 },
    visible: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: tab === 'login' ? 20 : -20 },
  };

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0A0A0F',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Animated aurora glows */}
      <div style={{
        position: 'absolute',
        width: '600px',
        height: '600px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(124,58,237,0.12) 0%, transparent 65%)',
        top: '-100px',
        left: '50%',
        transform: 'translateX(-50%)',
        animation: 'aurora-1 12s ease-in-out infinite',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute',
        width: '400px',
        height: '400px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(236,72,153,0.07) 0%, transparent 65%)',
        bottom: '0px',
        right: '15%',
        animation: 'aurora-2 10s ease-in-out infinite',
        pointerEvents: 'none',
      }} />
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        style={{ width: '100%', maxWidth: '448px', padding: '0 24px' }}
      >
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          style={{ textAlign: 'center', marginBottom: '32px' }}
        >
          <h1 style={{ fontSize: '32px', fontWeight: 700, letterSpacing: '-0.02em', margin: 0, color: '#fff', fontFamily: 'Inter, sans-serif' }}>
            DualAssist
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '14px', marginTop: '8px' }}>
            Your AI-powered study & coding companion
          </p>
        </motion.div>

        {/* Auth Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          style={{
            borderRadius: '16px',
            overflow: 'hidden',
            background: 'rgba(16,16,28,0.92)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            border: '1px solid rgba(255,255,255,0.1)',
            boxShadow: '0 24px 64px rgba(0,0,0,0.6), 0 0 0 1px rgba(124,58,237,0.1), 0 0 0 1px rgba(255,255,255,0.05) inset',
          }}
        >
          {/* Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            {(['login', 'signup'] as AuthTab[]).map((t) => (
              <button
                key={t}
                onClick={() => {
                  setTab(t);
                  setError(null);
                }}
                style={{
                  position: 'relative',
                  flex: 1,
                  height: '44px',
                  fontSize: '15px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  background: 'none',
                  border: 'none',
                  transition: 'color 0.15s',
                  color: tab === t ? '#fff' : 'rgba(255,255,255,0.4)',
                }}
              >
                {t === 'login' ? 'Log In' : 'Sign Up'}
                {tab === t && (
                  <motion.div
                    layoutId="auth-tab-indicator"
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: '2px',
                      background: '#7C3AED',
                    }}
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
              </button>
            ))}
          </div>

          {/* Form */}
          <div style={{ padding: 40 }}>
            <AnimatePresence mode="wait">
              <motion.form
                key={tab}
                variants={tabVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                transition={{ duration: 0.25 }}
                onSubmit={handleSubmit}
                style={{ display: 'flex', flexDirection: 'column' }}
              >
                {/* Display Name (signup only) */}
                {tab === 'signup' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    style={{ position: 'relative', marginBottom: 16 }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: 40,
                        height: 48,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'rgba(255,255,255,0.3)',
                        pointerEvents: 'none',
                      }}
                    >
                      <User size={18} />
                    </div>
                    <input
                      type="text"
                      placeholder="Display name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      style={{
                        width: '100%',
                        height: 48,
                        padding: '12px 16px 12px 44px',
                        fontSize: 14,
                        color: '#fff',
                        background: 'rgba(255,255,255,0.05)',
                        backdropFilter: 'blur(12px)',
                        WebkitBackdropFilter: 'blur(12px)',
                        border: '1px solid rgba(255,255,255,0.09)',
                        borderRadius: '12px',
                        outline: 'none',
                        boxSizing: 'border-box',
                        transition: 'border-color 0.2s, box-shadow 0.2s',
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(124,58,237,0.6)';
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(124,58,237,0.12)';
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.09)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    />
                  </motion.div>
                )}

                {/* Email */}
                <div style={{ position: 'relative', marginBottom: 16 }}>
                  <div
                    style={{
                      position: 'absolute',
                      left: '14px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'rgba(255,255,255,0.5)',
                      pointerEvents: 'none',
                      zIndex: 2,
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    <Mail size={16} color="rgba(255,255,255,0.5)" />
                  </div>
                  <input
                    type="email"
                    placeholder="Email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      height: 48,
                      padding: '12px 16px 12px 42px',
                      fontSize: 14,
                      color: '#fff',
                      WebkitTextFillColor: 'white',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.09)',
                      borderRadius: '12px',
                      outline: 'none',
                      boxSizing: 'border-box',
                      transition: 'border-color 0.2s, box-shadow 0.2s',
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(124,58,237,0.6)';
                      e.currentTarget.style.boxShadow = '0 0 0 3px rgba(124,58,237,0.12)';
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.09)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  />
                </div>

                {/* Password */}
                <div style={{ position: 'relative', marginBottom: 16 }}>
                  <div
                    style={{
                      position: 'absolute',
                      left: '14px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'rgba(255,255,255,0.5)',
                      pointerEvents: 'none',
                      zIndex: 2,
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    <Lock size={16} color="rgba(255,255,255,0.5)" />
                  </div>
                  <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    style={{
                      width: '100%',
                      height: 48,
                      padding: '12px 16px 12px 42px',
                      fontSize: 14,
                      color: '#fff',
                      WebkitTextFillColor: 'white',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.09)',
                      borderRadius: '12px',
                      outline: 'none',
                      boxSizing: 'border-box',
                      transition: 'border-color 0.2s, box-shadow 0.2s',
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(124,58,237,0.6)';
                      e.currentTarget.style.boxShadow = '0 0 0 3px rgba(124,58,237,0.12)';
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.09)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  />
                </div>

                {/* Error */}
                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        color: '#F87171',
                        padding: '0 4px',
                        fontSize: 14,
                        marginBottom: 16,
                      }}
                    >
                      <AlertCircle size={16} />
                      <span>{error}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Submit */}
                <GlowButton
                  variant="purple"
                  borderRadius="10px"
                  forceShow={true}
                  style={{ width: '100%', marginTop: 8, opacity: loading ? 0.5 : 1 }}
                >
                  <button
                    type="submit"
                    disabled={loading}
                    style={{
                      width: '100%',
                      height: 48,
                      fontSize: 15,
                      fontWeight: 600,
                      borderRadius: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      background: 'rgba(35, 34, 57, 1)',
                      color: '#fff',
                      border: 'none',
                      cursor: loading ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {loading ? (
                      <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
                    ) : tab === 'login' ? (
                      'Log In'
                    ) : (
                      'Create Account'
                    )}
                  </button>
                </GlowButton>
              </motion.form>
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Footer hint */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          style={{ textAlign: 'center', color: 'rgba(255,255,255,0.25)', fontSize: '12px', marginTop: '24px' }}
        >
          {tab === 'login'
            ? "Don't have an account? Click Sign Up above."
            : 'Already have an account? Click Log In above.'}
        </motion.p>
      </motion.div>
    </div>
  );
};

export default Auth;
