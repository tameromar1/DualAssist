import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './lib/supabase';
import { useAppStore } from './store/appStore';
import { useAgentConfigStore } from './store/agentConfigStore';
import Auth from './pages/Auth';
import AppShell from './pages/AppShell';
import Settings from './pages/Settings';
import type { Session } from '@supabase/supabase-js';

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const setUser = useAppStore((s) => s.setUser);
  const loadAgentConfig = useAgentConfigStore((s) => s.loadConfig);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      if (s?.user) {
        setUser({
          id: s.user.id,
          email: s.user.email ?? '',
          display_name: (s.user.user_metadata?.display_name as string) ?? s.user.email?.split('@')[0] ?? '',
          avatar_url: (s.user.user_metadata?.avatar_url as string) ?? null,
          created_at: s.user.created_at,
        });
        void loadAgentConfig(s.user.id);
      }
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (s?.user) {
        setUser({
          id: s.user.id,
          email: s.user.email ?? '',
          display_name: (s.user.user_metadata?.display_name as string) ?? s.user.email?.split('@')[0] ?? '',
          avatar_url: (s.user.user_metadata?.avatar_url as string) ?? null,
          created_at: s.user.created_at,
        });
        void loadAgentConfig(s.user.id);
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [setUser, loadAgentConfig]);

  if (loading) {
    return (
      <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0A0A0F' }}>
        <div style={{ width: '32px', height: '32px', border: '2px solid #7C3AED', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/auth" replace />} />
        <Route
          path="/auth"
          element={session ? <Navigate to="/app" replace /> : <Auth />}
        />
        <Route
          path="/app"
          element={session ? <AppShell /> : <Navigate to="/auth" replace />}
        />
        <Route
          path="/app/settings"
          element={session ? <Settings /> : <Navigate to="/auth" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
