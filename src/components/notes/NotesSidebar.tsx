import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNotesStore } from '../../store/notesStore';
import { toast } from '../../store/toastStore';
import NoteListItem from './NoteListItem';
import NoteEditor from './NoteEditor';

export default function NotesSidebar() {
  const {
    notes, activeNoteId, searchQuery, isLoading,
    fetchNotes, createNote, deleteNote, updateNote,
    setActiveNote, setSearchQuery,
  } = useNotesStore();

  useEffect(() => {
    void fetchNotes();
  }, [fetchNotes]);

  const filtered = searchQuery
    ? notes.filter((n) =>
        n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.content.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : notes;

  const handleAddToCanvas = (noteId: string) => {
    const note = notes.find((n) => n.id === noteId);
    if (!note) return;

    window.dispatchEvent(new CustomEvent('addNoteToCanvas', {
      detail: { noteId: note.id, title: note.title, content: note.content }
    }));
    toast.success('Added to canvas');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ padding: '16px 16px 12px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
          <h2 style={{
            fontFamily: 'Newsreader, serif',
            fontSize: '16px',
            fontWeight: 600,
            color: 'var(--on-surface)',
            margin: 0,
          }}>
            Notes
          </h2>
          <button
            onClick={() => void createNote()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '5px 10px',
              border: 'none',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, rgba(250,185,131,0.9), rgba(198,139,89,0.9))',
              color: '#1a1208',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 200ms',
              fontFamily: 'Manrope, sans-serif',
              boxShadow: '0 2px 12px rgba(250,185,131,0.25), 0 1px 3px rgba(0,0,0,0.3)',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 20px rgba(250,185,131,0.4)'
              ;(e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 12px rgba(250,185,131,0.25), 0 1px 3px rgba(0,0,0,0.3)'
              ;(e.currentTarget as HTMLElement).style.transform = 'translateY(0)'
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>add</span>
            New
          </button>
        </div>

        {/* Search */}
        <div style={{ position: 'relative' }}>
          <span className="material-symbols-outlined" style={{
            position: 'absolute',
            left: '10px',
            top: '50%',
            transform: 'translateY(-50%)',
            fontSize: '15px',
            color: 'var(--outline)',
          }}>search</span>
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes..."
            style={{
              width: '100%',
              padding: '7px 12px 7px 32px',
              background: 'var(--surface-container-lowest)',
              border: '1px solid var(--outline-variant)',
              borderRadius: '8px',
              color: 'var(--on-surface)',
              fontSize: '13px',
              fontFamily: 'Manrope, sans-serif',
              outline: 'none',
              transition: 'border-color 200ms',
            }}
            onFocus={(e) => { (e.target as HTMLInputElement).style.borderColor = 'rgba(250,185,131,0.3)'; }}
            onBlur={(e) => { (e.target as HTMLInputElement).style.borderColor = 'rgba(250,185,131,0.1)'; }}
          />
        </div>
      </div>

      {/* Notes list — scrollable */}
      <div style={{
        flex: activeNoteId ? '0 0 auto' : '1',
        maxHeight: activeNoteId ? '45%' : '100%',
        overflowY: 'auto',
        borderBottom: activeNoteId ? '1px solid rgba(250,185,131,0.08)' : 'none',
      }}>
        {isLoading ? (
          <div style={{ padding: '32px', textAlign: 'center' }}>
            <div style={{
              width: '18px', height: '18px',
              border: '2px solid var(--primary)', borderTopColor: 'transparent',
              borderRadius: '50%', animation: 'spin 1s linear infinite',
              margin: '0 auto',
            }} />
          </div>
        ) : filtered.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ padding: '32px 20px', textAlign: 'center' }}
          >
            <span className="material-symbols-outlined" style={{
              fontSize: '36px', color: 'var(--outline-variant)', display: 'block', marginBottom: '8px',
            }}>edit_note</span>
            <p style={{
              fontFamily: 'Newsreader, serif',
              fontStyle: 'italic',
              fontSize: '13px',
              color: 'var(--outline)',
              margin: 0,
            }}>
              {searchQuery ? 'No notes match your search' : 'No notes yet. Create your first note.'}
            </p>
          </motion.div>
        ) : (
          filtered.map((note) => (
            <NoteListItem
              key={note.id}
              note={note}
              isActive={note.id === activeNoteId}
              onClick={() => setActiveNote(note.id)}
              onDelete={() => void deleteNote(note.id)}
              onRename={(t) => void updateNote(note.id, { title: t })}
              onAddToCanvas={() => handleAddToCanvas(note.id)}
            />
          ))
        )}
      </div>

      {/* Inline editor — expands when note selected */}
      {activeNoteId && (
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <NoteEditor />
        </div>
      )}
    </div>
  );
}
