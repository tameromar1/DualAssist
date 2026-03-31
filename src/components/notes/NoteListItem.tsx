import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Note } from '../../types';

interface NoteListItemProps {
  note: Note;
  isActive: boolean;
  onClick: () => void;
  onDelete: () => void;
  onRename: (title: string) => void;
  onAddToCanvas: () => void;
}

function relativeTime(dateStr: string): string {
  const now = Date.now();
  const date = new Date(dateStr).getTime();
  const mins = Math.floor((now - date) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function stripHtml(html: string): string {
  if (!html) return ''
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
}

function stripMarkdown(text: string): string {
  return text
    .replace(/#{1,6}\s+/g, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/`{3}[\s\S]*?`{3}/g, '[code]')
    .replace(/`(.+?)`/g, '$1')
    .replace(/\[(.+?)\]\(.+?\)/g, '$1')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/---/g, '')
    .replace(/\n+/g, ' ')
    .trim()
}

export default function NoteListItem({
  note, isActive, onClick, onDelete, onRename, onAddToCanvas,
}: NoteListItemProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [renameVal, setRenameVal] = useState(note.title);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const preview = stripMarkdown(stripHtml(note.content)).slice(0, 80) || 'Empty note';

  // Focus rename input
  useEffect(() => {
    if (renaming) inputRef.current?.select();
  }, [renaming]);

  // Close menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [menuOpen]);

  const commitRename = () => {
    const trimmed = renameVal.trim();
    if (trimmed && trimmed !== note.title) onRename(trimmed);
    setRenaming(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
      onClick={onClick}
      style={{
        padding: '10px 16px',
        cursor: 'pointer',
        borderLeft: isActive ? '2px solid var(--primary)' : '2px solid transparent',
        background: isActive ? 'color-mix(in oklch, var(--primary) 8%, var(--surface-container-low))' : 'transparent',
        transition: 'all 200ms cubic-bezier(0.4,0,0.2,1)',
        position: 'relative',
      }}
      onMouseEnter={(e) => {
        if (!isActive) (e.currentTarget as HTMLElement).style.background = 'rgba(81,68,59,0.08)';
      }}
      onMouseLeave={(e) => {
        if (!isActive) (e.currentTarget as HTMLElement).style.background = 'transparent';
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          {renaming ? (
            <input
              ref={inputRef}
              value={renameVal}
              onChange={(e) => setRenameVal(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename();
                if (e.key === 'Escape') setRenaming(false);
              }}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                background: 'var(--surface-container)',
                border: '1px solid rgba(250,185,131,0.3)',
                borderRadius: '4px',
                padding: '2px 6px',
                color: 'var(--on-surface)',
                fontFamily: 'Newsreader, serif',
                fontSize: '14px',
                outline: 'none',
              }}
            />
          ) : (
            <div style={{
              fontFamily: 'Newsreader, serif',
              fontSize: '14px',
              fontWeight: 500,
              color: 'var(--on-surface)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>
              {note.title || 'Untitled'}
            </div>
          )}

          <div style={{
            fontSize: '12px',
            color: 'var(--outline)',
            marginTop: '3px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
              {preview}
            </span>
            <span style={{ flexShrink: 0, fontSize: '11px', opacity: 0.7 }}>
              {relativeTime(note.updated_at)}
            </span>
          </div>
        </div>

        {/* 3-dot menu */}
        <div ref={menuRef} style={{ position: 'relative', flexShrink: 0 }}>
          <button
            onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
            style={{
              background: 'none',
              border: 'none',
              color: '#9d8e86',
              cursor: 'pointer',
              padding: '2px',
              borderRadius: '4px',
              display: 'flex',
              alignItems: 'center',
              transition: 'color 150ms',
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = '#e5e2e0'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = '#9d8e86'; }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>more_vert</span>
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.12 }}
                style={{
                  position: 'absolute',
                  right: 0,
                  top: '100%',
                  zIndex: 50,
                  minWidth: '150px',
                  borderRadius: '10px',
                  border: '1px solid rgba(250,185,131,0.15)',
                  overflow: 'hidden',
                  background: 'var(--surface-container)',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
                }}
              >
                {([
                  { label: 'Rename', icon: 'edit', action: () => { setRenaming(true); setRenameVal(note.title); setMenuOpen(false); } },
                  { label: 'Add to Canvas', icon: 'dashboard_customize', action: () => {
                    window.dispatchEvent(new CustomEvent('addNoteToCanvas', {
                      detail: { noteId: note.id, title: note.title, content: note.content }
                    }));
                    setMenuOpen(false);
                  } },
                  { label: 'Delete', icon: 'delete', action: () => { onDelete(); setMenuOpen(false); }, danger: true },
                ] as const).map((item) => (
                  <button
                    key={item.label}
                    onClick={(e) => { e.stopPropagation(); item.action(); }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      width: '100%',
                      padding: '10px 14px',
                      border: 'none',
                      background: 'none',
                      cursor: 'pointer',
                      fontSize: '13px',
                      color: ('danger' in item && item.danger) ? 'var(--error)' : 'var(--on-surface)',
                      transition: 'background 150ms',
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(250,185,131,0.08)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'none'; }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>{item.icon}</span>
                    {item.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
