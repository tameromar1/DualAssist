import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../store/appStore';
import { useChatStore } from '../store/chatStore';
import { supabase } from '../lib/supabase';
import { toast } from '../store/toastStore';
import type { ChatSession } from '../types';

// ─── Navigation items (matches reference) ─────────────────────────────────────

const NAV_ITEMS = [
  { name: 'Current Study', icon: 'menu_book' },
  { name: 'Notes & Canvas', icon: 'edit_note' },
  { name: 'My Library', icon: 'collections_bookmark' },
  { name: 'Settings', icon: 'tune' },
] as const;

// ─── Helpers ────────────────────────────────────────────────────────────────

function getSessionMeta(title: string) {
  const lower = title.toLowerCase();
  if (lower.includes('quiz') || lower.includes('test'))
    return { type: 'Quiz', icon: 'quiz' };
  if (lower.includes('flashcard') || lower.includes('card'))
    return { type: 'Flashcards', icon: 'style' };
  if (lower.includes('explain') || lower.includes('what'))
    return { type: 'Explain', icon: 'lightbulb' };
  if (lower.includes('summar'))
    return { type: 'Summary', icon: 'auto_awesome' };
  return { type: 'Chat', icon: 'chat' };
}

function getRelativeTime(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function Sidebar() {
  const navigate = useNavigate();
  const { user } = useAppStore();
  const { sessions, setSessions, activeSessionId, setActiveSessionId, setMessages } = useChatStore();
  const [dotsMenu, setDotsMenu] = useState<{ session: ChatSession; x: number; y: number } | null>(null);
  const [hoveredSessionId, setHoveredSessionId] = useState<string | null>(null);
  const [pinnedSessions, setPinnedSessions] = useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [renamingSessionId, setRenamingSessionId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [activeNav, setActiveNav] = useState('Current Study');

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const handleDeleteSession = async (sessionId: string) => {
    await supabase.from('messages').delete().eq('session_id', sessionId);
    await supabase.from('chat_sessions').delete().eq('id', sessionId);
    setSessions(sessions.filter((s) => s.id !== sessionId));
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
      setMessages([]);
    }
    setDeleteTarget(null);
    toast.success('Chat deleted');
  };

  const handleRenameSession = async (sessionId: string, newTitle: string) => {
    const { error } = await supabase
      .from('chat_sessions')
      .update({ title: newTitle })
      .eq('id', sessionId);
    if (!error) {
      setSessions(sessions.map((s) => (s.id === sessionId ? { ...s, title: newTitle } : s)));
    }
    setRenamingSessionId(null);
  };

  const handleNewChat = () => {
    setActiveSessionId(null);
    setMessages([]);
  };

  const handlePinSession = (sessionId: string) => {
    setPinnedSessions((prev) => {
      const next = new Set(prev);
      if (next.has(sessionId)) next.delete(sessionId);
      else next.add(sessionId);
      return next;
    });
    setDotsMenu(null);
  };

  // Filter and sort sessions
  const filteredSessions = (() => {
    const list = sessions.filter((s) => s.title !== 'New Chat' || activeSessionId === s.id);
    return [...list].sort((a, b) => {
      const aPinned = pinnedSessions.has(a.id) ? 1 : 0;
      const bPinned = pinnedSessions.has(b.id) ? 1 : 0;
      if (aPinned !== bPinned) return bPinned - aPinned;
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });
  })();

  return (
    <>
      <aside
        style={{
          width: '256px',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          zIndex: 40,
          flexShrink: 0,
          background: 'var(--surface-container-low)',
          borderRight: '1px solid rgba(81, 68, 59, 0.2)',
          fontFamily: 'var(--font-body)',
          fontSize: '14px',
          letterSpacing: '0.01em',
        }}
      >
        {/* ── Brand ── */}
        <div style={{ padding: '16px 32px 0', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: 'var(--radius-lg)',
              background: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '20px', color: 'var(--on-primary)' }}>
              auto_stories
            </span>
          </div>
          <div>
            <h1
              className="font-headline"
              style={{
                fontSize: '20px',
                color: 'var(--primary)',
                margin: 0,
                fontWeight: 400,
              }}
            >
              DualAssist
            </h1>
            <p
              style={{
                fontSize: '10px',
                textTransform: 'uppercase',
                letterSpacing: '0.2em',
                color: 'var(--outline)',
                margin: 0,
              }}
            >
              Study Mode
            </p>
          </div>
        </div>

        {/* ── Navigation ── */}
        <nav style={{ padding: '12px 16px 0', display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {NAV_ITEMS.map((item) => {
            const isActive = activeNav === item.name;
            return (
              <a
                key={item.name}
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setActiveNav(item.name);
                  if (item.name === 'Settings') {
                    navigate('/app/settings');
                  } else if (item.name === 'Notes & Canvas') {
                    useAppStore.getState().setStudyView('notes');
                  } else if (item.name === 'My Library') {
                    useAppStore.getState().setStudyView('library');
                  } else if (item.name === 'Current Study') {
                    useAppStore.getState().setStudyView('chat');
                  }
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 16px',
                  borderRadius: '10px',
                  background: isActive ? 'rgba(250,185,131,0.1)' : 'transparent',
                  color: isActive ? 'var(--primary)' : 'var(--outline)',
                  border: 'none',
                  textDecoration: 'none',
                  transition: 'all 200ms',
                  fontSize: '13px',
                  fontFamily: 'Manrope, sans-serif',
                  letterSpacing: '0.01em',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(250,185,131,0.06)'
                    ;(e.currentTarget as HTMLAnchorElement).style.color = 'var(--on-surface-variant)'
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    (e.currentTarget as HTMLAnchorElement).style.background = 'transparent'
                    ;(e.currentTarget as HTMLAnchorElement).style.color = 'var(--outline)'
                  }
                }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{
                    fontSize: '20px',
                    fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0",
                  }}
                >
                  {item.icon}
                </span>
                <span>{item.name}</span>
              </a>
            );
          })}
        </nav>

        {/* ── Sessions list (scrollable) ── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0 0', borderTop: '1px solid rgba(81, 68, 59, 0.1)' }}>
          {filteredSessions.map((session) => {
            const isActive = activeSessionId === session.id;
            const meta = getSessionMeta(session.title);
            const isPinned = pinnedSessions.has(session.id);

            if (renamingSessionId === session.id) {
              return (
                <div key={session.id} style={{ padding: '2px 12px' }}>
                  <input
                    autoFocus
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && renameValue.trim()) {
                        void handleRenameSession(session.id, renameValue.trim());
                      } else if (e.key === 'Escape') {
                        setRenamingSessionId(null);
                      }
                    }}
                    onBlur={() => {
                      if (renameValue.trim()) void handleRenameSession(session.id, renameValue.trim());
                      else setRenamingSessionId(null);
                    }}
                    style={{
                      width: '100%',
                      height: '36px',
                      padding: '4px 8px',
                      fontSize: '12px',
                      color: 'var(--on-surface)',
                      background: 'var(--surface-container)',
                      border: 'none',
                      borderRadius: 'var(--radius-md)',
                      outline: '1px solid rgba(250,185,131,0.5)',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              );
            }

            return (
              <div
                key={session.id}
                style={{ position: 'relative' }}
                onMouseEnter={() => setHoveredSessionId(session.id)}
                onMouseLeave={() => setHoveredSessionId(null)}
              >
                <button
                  onClick={() => setActiveSessionId(session.id)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '5px 12px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    background: isActive ? 'rgba(250,185,131,0.06)' : 'transparent',
                    border: 'none',
                    borderLeft: isActive ? '2px solid var(--primary)' : '2px solid transparent',
                    color: 'var(--on-surface)',
                    transition: 'all 200ms',
                    boxSizing: 'border-box',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = 'rgba(250,185,131,0.03)';
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                      fontSize: '12px',
                      fontFamily: 'Manrope, sans-serif',
                      fontWeight: 400,
                      color: isActive ? 'var(--on-surface)' : 'var(--outline)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      lineHeight: '1.3',
                      margin: 0,
                    }}>
                      {isPinned && (
                        <span className="material-symbols-outlined" style={{ fontSize: '10px', display: 'inline', marginRight: '4px', opacity: 0.5, verticalAlign: 'middle' }}>
                          push_pin
                        </span>
                      )}
                      {session.title}
                    </p>
                    <p style={{
                      fontSize: '10px',
                      fontFamily: 'Manrope, sans-serif',
                      fontWeight: 400,
                      color: 'var(--outline)',
                      opacity: 0.6,
                      margin: '2px 0 0',
                      lineHeight: '1',
                    }}>
                      {meta.type} &middot; {getRelativeTime(session.updated_at)}
                    </p>
                  </div>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const rect = e.currentTarget.getBoundingClientRect();
                    setDotsMenu({ session, x: rect.right, y: rect.bottom });
                  }}
                  title="More options"
                  style={{
                    position: 'absolute',
                    right: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '22px',
                    height: '22px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '5px',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--on-surface-variant)',
                    opacity: (hoveredSessionId === session.id || dotsMenu?.session.id === session.id) ? 0.7 : 0,
                    transition: 'opacity 200ms, background 200ms',
                    padding: 0,
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--surface-container-high)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>more_horiz</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* ── New Session Button (bottom) ── */}
        <div style={{ padding: '12px 16px' }}>
          <button
            onClick={handleNewChat}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, rgba(250,185,131,0.9), rgba(198,139,89,0.9))',
              border: 'none',
              color: '#1a1208',
              fontSize: '13px',
              fontFamily: 'Manrope, sans-serif',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              transition: 'all 200ms',
              boxShadow: '0 2px 12px rgba(250,185,131,0.25), 0 1px 3px rgba(0,0,0,0.3)',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 4px 20px rgba(250,185,131,0.4)'
              ;(e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-1px)'
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 2px 12px rgba(250,185,131,0.25), 0 1px 3px rgba(0,0,0,0.3)'
              ;(e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)'
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>add</span>
            <span>New Session</span>
          </button>
        </div>

      </aside>

      {/* ── Three-dots dropdown menu (portaled) ── */}
      {dotsMenu && createPortal(
        <>
          <div
            onClick={() => setDotsMenu(null)}
            onContextMenu={(e) => { e.preventDefault(); setDotsMenu(null); }}
            style={{ position: 'fixed', inset: 0, zIndex: 998 }}
          />
          <div
            className="glass-panel"
            style={{
              position: 'fixed',
              left: Math.min(dotsMenu.x - 168, window.innerWidth - 176),
              top: dotsMenu.y + 4,
              zIndex: 999,
              border: '1px solid rgba(81, 68, 59, 0.15)',
              borderRadius: 'var(--radius-lg)',
              padding: '4px',
              minWidth: '164px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
            }}
          >
            <button
              onClick={() => handlePinSession(dotsMenu.session.id)}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '5px', background: 'transparent', border: 'none', color: pinnedSessions.has(dotsMenu.session.id) ? 'var(--primary)' : 'var(--on-surface-variant)', fontSize: '13px', cursor: 'pointer', transition: 'background 200ms' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--surface-container-high)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>push_pin</span>
              {pinnedSessions.has(dotsMenu.session.id) ? 'Unpin' : 'Pin'}
            </button>
            <button
              onClick={() => {
                setRenamingSessionId(dotsMenu.session.id);
                setRenameValue(dotsMenu.session.title);
                setDotsMenu(null);
              }}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '5px', background: 'transparent', border: 'none', color: 'var(--on-surface-variant)', fontSize: '13px', cursor: 'pointer', transition: 'background 200ms' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--surface-container-high)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>edit</span>
              Rename
            </button>
            <button
              onClick={() => {
                setDeleteTarget(dotsMenu.session.id);
                setDotsMenu(null);
              }}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '5px', background: 'transparent', border: 'none', color: 'var(--error)', fontSize: '13px', cursor: 'pointer', transition: 'background 200ms' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,180,171,0.1)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>delete</span>
              Delete
            </button>
          </div>
        </>,
        document.body
      )}

      {/* ── Delete confirmation modal (portaled) ── */}
      {deleteTarget && createPortal(
        <AnimatePresence>
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDeleteTarget(null)}
            style={{ position: 'fixed', inset: 0, zIndex: 999, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)' }}
          />
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="glass-panel"
            style={{
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 1000,
              border: '1px solid rgba(81, 68, 59, 0.15)',
              borderRadius: 'var(--radius-xl)',
              padding: '24px',
              minWidth: '280px',
              width: '300px',
              boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
            }}
          >
            <p className="font-headline" style={{ fontSize: '15px', fontWeight: 600, color: 'var(--on-surface)', marginBottom: '8px' }}>
              Delete this chat?
            </p>
            <p style={{ fontSize: '13px', color: 'var(--on-surface-variant)', opacity: 0.7, marginBottom: '20px' }}>
              This cannot be undone.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setDeleteTarget(null)}
                style={{ padding: '8px 16px', fontSize: '13px', color: 'var(--on-surface-variant)', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                onClick={() => void handleDeleteSession(deleteTarget)}
                style={{
                  padding: '8px 18px',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: 'var(--on-surface)',
                  background: 'rgba(255,180,171,0.15)',
                  border: '1px solid rgba(255,180,171,0.3)',
                  borderRadius: '7px',
                  cursor: 'pointer',
                  transition: 'all 200ms',
                }}
              >
                Delete
              </button>
            </div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
