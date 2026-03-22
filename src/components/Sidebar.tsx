import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Plus,
  MessageSquare,
  Zap,
  Pencil,
  Trash2,
} from 'lucide-react';
import AnimatedGlowingSearchBar from './ui/animated-glowing-search-bar';
import GlowButton from './ui/glow-button';
import { useAppStore } from '../store/appStore';
import { useChatStore } from '../store/chatStore';
import { supabase } from '../lib/supabase';
import { toast } from '../store/toastStore';
import type { ChatSession } from '../types';

export default function Sidebar() {
  const navigate = useNavigate();
  const { mode, user, sidebarOpen, toggleSidebar } = useAppStore();
  const { sessions, setSessions, activeSessionId, setActiveSessionId, setMessages } = useChatStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [chatCtxMenu, setChatCtxMenu] = useState<{ x: number; y: number; session: ChatSession } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [renamingSessionId, setRenamingSessionId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  useEffect(() => {
    if (sessions.length > 0) { setSessionsLoading(false); return; }
    const timer = setTimeout(() => setSessionsLoading(false), 1500);
    return () => clearTimeout(timer);
  }, [sessions.length]);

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
    toast.info('New chat started');
  };

  // Group sessions by relative date
  const groupSessions = () => {
    const now = new Date();
    const groups: Record<string, typeof sessions> = {};

    const filtered = searchQuery
      ? sessions.filter((s) => s.title.toLowerCase().includes(searchQuery.toLowerCase()))
      : sessions;

    filtered.forEach((session) => {
      const date = new Date(session.updated_at);
      const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

      let label: string;
      if (diffDays === 0) label = 'Today';
      else if (diffDays === 1) label = 'Yesterday';
      else if (diffDays <= 7) label = 'This Week';
      else if (diffDays <= 30) label = 'This Month';
      else label = 'Older';

      if (!groups[label]) groups[label] = [];
      groups[label].push(session);
    });

    return groups;
  };

  const grouped = groupSessions();

  return (
    <motion.aside
      initial={false}
      animate={{ width: sidebarOpen ? 260 : 68 }}
      transition={{ duration: 0.25, ease: 'easeInOut' }}
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        zIndex: 10,
        overflow: 'clip',
        flexShrink: 0,
        background: 'rgba(15, 15, 25, 0.7)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderRight: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '4px 0 32px rgba(0,0,0,0.4)',
      }}
    >
      {/* Collapse toggle — right edge, vertically centered */}
      <button
        onClick={toggleSidebar}
        style={{
          position: 'absolute',
          right: '6px',
          top: '50%',
          transform: 'translateY(-50%)',
          width: '22px',
          height: '22px',
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.06)',
          border: '1px solid rgba(255,255,255,0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: 'rgba(255,255,255,0.4)',
          zIndex: 20,
          transition: 'all 0.15s',
          padding: 0,
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.12)';
          (e.currentTarget as HTMLButtonElement).style.color = '#fff';
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.06)';
          (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.4)';
        }}
      >
        {sidebarOpen ? <ChevronLeft size={12} /> : <ChevronRight size={12} />}
      </button>

      {/* Logo */}
      <div
        style={{
          padding: '16px 12px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '10px',
            background: mode === 'study'
              ? 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 60%, #5B21B6 100%)'
              : 'linear-gradient(135deg, #14B8A6 0%, #0D9488 60%, #0F766E 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: mode === 'study'
              ? '0 4px 16px rgba(124,58,237,0.4), inset 0 1px 0 rgba(255,255,255,0.2)'
              : '0 4px 16px rgba(20,184,166,0.4), inset 0 1px 0 rgba(255,255,255,0.2)',
          }}
        >
          <Zap size={15} color="#fff" />
        </div>
        <AnimatePresence>
          {sidebarOpen && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              style={{
                fontSize: '15px',
                fontWeight: 700,
                color: '#fff',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                letterSpacing: '-0.01em',
              }}
            >
              DualAssist
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* Search Bar (Study Mode only, expanded sidebar) */}
      <AnimatePresence>
        {sidebarOpen && mode === 'study' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            style={{ padding: '0 12px 8px', overflow: 'hidden', flexShrink: 0, boxSizing: 'border-box' }}
          >
            <AnimatedGlowingSearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search chats"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Nav Items */}
      <div style={{ padding: '0 8px', display: 'flex', flexDirection: 'column', gap: '2px', flexShrink: 0 }}>
        {/* New Chat — Study Mode only */}
        {mode === 'study' && (
          <GlowButton variant="purple" borderRadius="8px" style={{ width: '100%' }}>
            <NavButton
              icon={<Plus size={18} />}
              label="New Chat"
              active={activeSessionId === null}
              activeColor="rgba(124,58,237,0.18)"
              onClick={handleNewChat}
              expanded={sidebarOpen}
            />
          </GlowButton>
        )}

        {/* Settings */}
        <GlowButton variant="subtle" borderRadius="8px" style={{ width: '100%' }}>
          <NavButton
            icon={<Settings size={18} />}
            label="Settings"
            active={false}
            onClick={() => navigate('/app/settings')}
            expanded={sidebarOpen}
          />
        </GlowButton>
      </div>

      {/* Divider */}
      {sidebarOpen && mode === 'study' && sessions.length > 0 && (
        <div
          style={{
            margin: '8px 12px 4px',
            height: '1px',
            background: 'rgba(255,255,255,0.06)',
            flexShrink: 0,
          }}
        />
      )}

      {/* Chat History (Study Mode, expanded) */}
      {sidebarOpen && mode === 'study' && (
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '0 8px 4px',
          }}
        >
          {sessionsLoading ? (
            <div style={{ padding: '4px 4px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {[100, 80, 90].map((w, i) => (
                <div
                  key={i}
                  className="skeleton"
                  style={{ height: '40px', borderRadius: '8px', width: `${w}%` }}
                />
              ))}
            </div>
          ) : Object.keys(grouped).length > 0 ? (
            Object.entries(grouped).map(([label, groupSessions]) => (
              <div key={label} style={{ marginBottom: '12px' }}>
                <p
                  style={{
                    fontSize: '10px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.07em',
                    color: 'rgba(255,255,255,0.2)',
                    padding: '0 8px',
                    marginBottom: '2px',
                    fontWeight: 600,
                  }}
                >
                  {label}
                </p>
                {groupSessions.map((session) => {
                  const isActive = activeSessionId === session.id;
                  if (renamingSessionId === session.id) {
                    return (
                      <div key={session.id} style={{ padding: '2px 4px' }}>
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
                          style={{ width: '100%', height: '36px', padding: '4px 8px', fontSize: '13px', color: '#fff', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(124,58,237,0.5)', borderRadius: '6px', outline: 'none', boxSizing: 'border-box' }}
                        />
                      </div>
                    );
                  }
                  return (
                    <button
                      key={session.id}
                      onClick={() => setActiveSessionId(session.id)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setChatCtxMenu({ x: e.clientX, y: e.clientY, session });
                      }}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        height: '44px',
                        padding: '0 10px',
                        borderRadius: '8px',
                        textAlign: 'left',
                        cursor: 'pointer',
                        background: isActive ? 'rgba(124,58,237,0.15)' : 'transparent',
                        border: isActive ? '1px solid rgba(124,58,237,0.2)' : '1px solid transparent',
                        color: isActive ? '#fff' : 'rgba(255,255,255,0.45)',
                        transition: 'background 0.15s, color 0.15s, border-color 0.15s',
                        boxSizing: 'border-box',
                        flexShrink: 0,
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) {
                          (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.05)';
                          (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.75)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
                          (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.45)';
                        }
                      }}
                    >
                      <MessageSquare size={13} style={{ flexShrink: 0 }} />
                      <span
                        style={{
                          fontSize: '13px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          flex: 1,
                        }}
                      >
                        {session.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))
          ) : (
            <p
              style={{
                fontSize: '12px',
                color: 'rgba(255,255,255,0.2)',
                padding: '16px 12px',
                textAlign: 'center',
              }}
            >
              {searchQuery ? 'No matching chats' : 'No chats yet'}
            </p>
          )}
        </div>
      )}

      {/* Spacer when collapsed or Project mode */}
      {(!sidebarOpen || mode !== 'study') && <div style={{ flex: 1 }} />}

      {/* User + Sign Out */}
      <div
        style={{
          padding: '8px',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
        }}
      >
        {sidebarOpen && user && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '8px 10px',
              borderRadius: '8px',
            }}
          >
            <div
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                background: mode === 'study'
                  ? 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)'
                  : 'linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '12px',
                fontWeight: 700,
                color: '#fff',
                flexShrink: 0,
                boxShadow: mode === 'study'
                  ? '0 0 0 2px rgba(124,58,237,0.3)'
                  : '0 0 0 2px rgba(20,184,166,0.3)',
              }}
            >
              {user.display_name.charAt(0).toUpperCase()}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: '14px', color: '#fff', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.display_name}
              </p>
            </div>
          </div>
        )}
        <button
          onClick={handleSignOut}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            height: '40px',
            padding: '0 10px',
            borderRadius: '8px',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: 'rgba(255,255,255,0.35)',
            fontSize: '14px',
            transition: 'background 0.15s, color 0.15s',
            boxSizing: 'border-box',
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.1)';
            (e.currentTarget as HTMLButtonElement).style.color = '#F87171';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
            (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.35)';
          }}
        >
          <LogOut size={18} style={{ flexShrink: 0 }} />
          {sidebarOpen && <span>Sign Out</span>}
        </button>
      </div>
      {/* ── Chat context menu ── */}
      {chatCtxMenu && (
        <>
          <div
            onClick={() => setChatCtxMenu(null)}
            onContextMenu={(e) => { e.preventDefault(); setChatCtxMenu(null); }}
            style={{ position: 'fixed', inset: 0, zIndex: 30 }}
          />
          <div
            style={{
              position: 'fixed',
              left: chatCtxMenu.x,
              top: chatCtxMenu.y,
              zIndex: 31,
              background: 'rgba(18,18,30,0.97)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '8px',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              padding: '4px',
              minWidth: '160px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
            }}
          >
            <button
              onClick={() => {
                setRenamingSessionId(chatCtxMenu.session.id);
                setRenameValue(chatCtxMenu.session.title);
                setChatCtxMenu(null);
              }}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '5px', background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.7)', fontSize: '13px', cursor: 'pointer', transition: 'background 0.1s' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.07)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
            >
              <Pencil size={13} />
              Rename
            </button>
            <button
              onClick={() => {
                setDeleteTarget(chatCtxMenu.session.id);
                setChatCtxMenu(null);
              }}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '5px', background: 'transparent', border: 'none', color: '#F87171', fontSize: '13px', cursor: 'pointer', transition: 'background 0.1s' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.1)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
            >
              <Trash2 size={13} />
              Delete
            </button>
          </div>
        </>
      )}

      {/* ── Delete confirmation modal ── */}
      {deleteTarget && (
        <>
          <div
            onClick={() => setDeleteTarget(null)}
            style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,0.55)' }}
          />
          <div
            style={{
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 41,
              background: 'rgba(13,13,24,0.98)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '12px',
              padding: '24px',
              width: '300px',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              boxShadow: '0 12px 40px rgba(0,0,0,0.6)',
            }}
          >
            <p style={{ fontSize: '15px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>
              Delete this chat?
            </p>
            <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.45)', marginBottom: '20px' }}>
              This cannot be undone.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setDeleteTarget(null)}
                style={{ padding: '8px 16px', fontSize: '13px', color: 'rgba(255,255,255,0.5)', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                onClick={() => void handleDeleteSession(deleteTarget)}
                style={{ padding: '8px 18px', fontSize: '13px', fontWeight: 600, color: '#fff', background: 'rgba(239,68,68,0.25)', border: '1px solid rgba(239,68,68,0.4)', borderRadius: '7px', cursor: 'pointer' }}
              >
                Delete
              </button>
            </div>
          </div>
        </>
      )}
    </motion.aside>
  );
}

// ─── Reusable nav button ──────────────────────────────────────────────────────

interface NavButtonProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  activeColor?: string;
  onClick: () => void;
  expanded: boolean;
}

function NavButton({ icon, label, active, activeColor = 'rgba(255,255,255,0.08)', onClick, expanded }: NavButtonProps) {
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        height: '40px',
        padding: '0 10px',
        borderRadius: '8px',
        background: active ? activeColor : 'transparent',
        border: 'none',
        cursor: 'pointer',
        color: active ? '#fff' : 'rgba(255,255,255,0.45)',
        fontSize: '14px',
        fontWeight: active ? 500 : 400,
        transition: 'background 0.15s, color 0.15s',
        boxSizing: 'border-box',
        textAlign: 'left',
      }}
      onMouseEnter={(e) => {
        if (!active) {
          (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.06)';
          (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.8)';
        }
      }}
      onMouseLeave={(e) => {
        if (!active) {
          (e.currentTarget as HTMLButtonElement).style.background = active ? activeColor : 'transparent';
          (e.currentTarget as HTMLButtonElement).style.color = active ? '#fff' : 'rgba(255,255,255,0.45)';
        }
      }}
    >
      <span style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>{icon}</span>
      {expanded && <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>}
    </button>
  );
}
