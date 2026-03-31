import { useState, useRef, useEffect } from 'react';
import { useAppStore } from '../store/appStore';
import { supabase } from '../lib/supabase';


export default function TopBar() {
  const { user, mode, setMode, theme, setTheme } = useAppStore();
  const isStudy = mode === 'study';
  const [showUserMenu, setShowUserMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showUserMenu) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setShowUserMenu(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showUserMenu]);

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  const displayInitial = user?.display_name?.charAt(0).toUpperCase() ?? user?.email?.charAt(0).toUpperCase() ?? 'U';

  return (
    <header
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        padding: '0 32px',
        height: '56px',
        minHeight: '56px',
        flexShrink: 0,
        background: 'var(--background)',
        boxShadow: '0 1px 0 0 rgba(81, 68, 59, 0.2)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}
    >
      {/* Left: Mode switcher */}
      <div style={{
        background: 'rgba(19,19,19,0.9)',
        border: '1px solid rgba(81,68,59,0.3)',
        borderRadius: '999px',
        padding: '3px',
        display: 'flex',
        alignItems: 'center',
        gap: '2px',
      }}>
        <button
          onClick={() => setMode('study')}
          style={{
            padding: '5px 14px',
            borderRadius: '999px',
            background: isStudy ? 'var(--primary)' : 'transparent',
            color: isStudy ? 'var(--on-primary)' : 'var(--outline)',
            fontSize: '10px',
            fontFamily: 'var(--font-label)',
            textTransform: 'uppercase',
            letterSpacing: '0.15em',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            transition: 'all 200ms',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>menu_book</span>
          Study
        </button>
        <button
          onClick={() => setMode('project')}
          style={{
            padding: '5px 14px',
            borderRadius: '999px',
            background: !isStudy ? 'var(--tertiary)' : 'transparent',
            color: !isStudy ? 'var(--on-tertiary)' : 'var(--outline)',
            fontSize: '10px',
            fontFamily: 'var(--font-label)',
            textTransform: 'uppercase',
            letterSpacing: '0.15em',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            transition: 'all 200ms',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>code</span>
          Forge
        </button>
      </div>

      {/* Right: Theme toggle + Avatar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--outline)',
            padding: 0,
            display: 'flex',
            transition: 'color 200ms',
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.color = 'var(--primary)'
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.color = 'var(--outline)'
          }}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          <span className="material-symbols-outlined">
            {theme === 'dark' ? 'light_mode' : 'dark_mode'}
          </span>
        </button>
        {/* Avatar with dropdown */}
        <div ref={menuRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setShowUserMenu(prev => !prev)}
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              overflow: 'hidden',
              border: '1px solid rgba(81, 68, 59, 0.3)',
              background: 'var(--surface-container-highest)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '14px',
              fontWeight: 700,
              color: 'var(--on-surface)',
              flexShrink: 0,
              cursor: 'pointer',
              padding: 0,
            }}
            aria-label="Account menu"
          >
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt="User avatar"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              displayInitial
            )}
          </button>

          {showUserMenu && (
            <div style={{
              position: 'absolute',
              top: '48px',
              right: '0',
              background: '#1e1d1b',
              border: '1px solid rgba(250,185,131,0.15)',
              borderRadius: '10px',
              padding: '6px',
              minWidth: '180px',
              zIndex: 9999,
              boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
            }}>
              {/* User info */}
              <div style={{ padding: '8px 12px 10px', borderBottom: '1px solid rgba(250,185,131,0.08)', marginBottom: '6px' }}>
                <div style={{ fontFamily: 'Manrope, sans-serif', fontSize: '11px', color: 'rgba(250,185,131,0.4)', marginBottom: '2px' }}>Signed in as</div>
                <div style={{ fontFamily: 'Manrope, sans-serif', fontSize: '12px', color: '#d6c3b6', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user?.email ?? user?.display_name ?? 'User'}
                </div>
              </div>

              {/* Logout button */}
              <button
                onClick={handleLogout}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  width: '100%',
                  padding: '9px 12px',
                  background: 'none',
                  border: 'none',
                  borderRadius: '7px',
                  color: '#d6c3b6',
                  fontFamily: 'Manrope, sans-serif',
                  fontSize: '13px',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(220,100,100,0.1)'; (e.currentTarget as HTMLElement).style.color = '#dd6974'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'none'; (e.currentTarget as HTMLElement).style.color = '#d6c3b6'; }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
