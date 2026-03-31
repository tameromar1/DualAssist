import { useEffect, useCallback, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { useNotesStore } from '../../store/notesStore'
import { useNoteAutosave } from '../../hooks/useNoteAutosave'

export default function NoteEditor() {
  const { notes, activeNoteId } = useNotesStore()
  const note = notes.find(n => n.id === activeNoteId)
  const [previewMode, setPreviewMode] = useState(false)
  const [localContent, setLocalContent] = useState(note?.content ?? '')

  const safeNoteId = activeNoteId ?? ''
  const { saveStatus, triggerSave } = useNoteAutosave(safeNoteId)

  // Sync local content and title when active note changes
  useEffect(() => {
    setLocalContent(note?.content ?? '')
    setPreviewMode(false)
  }, [note?.id])

  const handleTitleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    triggerSave({ title: e.target.value })
  }, [triggerSave])

  if (!note) return null

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      minHeight: 0,
      overflow: 'hidden',
      padding: '16px',
    }}>
      {/* Title */}
      <input
        key={note.id}
        defaultValue={note.title}
        onChange={handleTitleChange}
        placeholder="Untitled Note"
        style={{
          flexShrink: 0,
          background: 'transparent',
          border: 'none',
          borderBottom: '1px solid rgba(250,185,131,0.08)',
          color: 'var(--on-surface)',
          fontFamily: 'Newsreader, serif',
          fontSize: '20px',
          fontWeight: 500,
          outline: 'none',
          padding: '0 0 12px',
          marginBottom: '12px',
          width: '100%',
        }}
      />

      {/* Toolbar */}
      <div style={{
        flexShrink: 0,
        display: 'flex',
        gap: '2px',
        marginBottom: '12px',
        borderBottom: '1px solid rgba(250,185,131,0.06)',
        paddingBottom: '10px',
        alignItems: 'center',
      }}>
        {/* Edit/Preview toggle */}
        <div style={{ display: 'flex', gap: '4px' }}>
          {(['Edit', 'Preview'] as const).map(m => (
            <button
              key={m}
              onClick={() => setPreviewMode(m === 'Preview')}
              style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: '10px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                padding: '3px 10px',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                background: (m === 'Preview') === previewMode ? 'rgba(250,185,131,0.15)' : 'none',
                color: (m === 'Preview') === previewMode ? '#fab983' : '#9d8e86',
                transition: 'all 150ms',
              }}
            >{m}</button>
          ))}
        </div>

        {/* Save status */}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center' }}>
          <span style={{
            fontFamily: 'Manrope, sans-serif',
            fontSize: '10px',
            color: saveStatus === 'saving' ? 'rgba(250,185,131,0.6)' : 'rgba(250,185,131,0.25)',
            transition: 'color 300ms ease',
          }}>
            {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved' : ''}
          </span>
        </div>
      </div>

      {/* Content area — edit or preview */}
      {previewMode ? (
        <div
          className="notes-preview"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            color: 'var(--on-surface-variant)',
            fontFamily: 'Manrope, sans-serif',
            fontSize: '14px',
            lineHeight: 1.75,
          }}
        >
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeKatex]}
          >
            {localContent || '*Nothing to preview yet.*'}
          </ReactMarkdown>
        </div>
      ) : (
        <textarea
          value={localContent}
          onChange={e => {
            setLocalContent(e.target.value)
            triggerSave({ content: e.target.value })
          }}
          placeholder="Start writing... (supports markdown)"
          style={{
            flex: 1,
            minHeight: 0,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            resize: 'none',
            color: 'var(--on-surface-variant)',
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '13px',
            lineHeight: 1.75,
            overflowY: 'auto',
            caretColor: '#fab983',
            padding: 0,
          }}
        />
      )}

      {/* CSS for ReactMarkdown preview */}
      <style>{`
        .notes-preview pre {
          background: #1a1917;
          border: 1px solid rgba(250,185,131,0.12);
          border-radius: 8px;
          padding: 12px 16px;
          margin: 8px 0;
          overflow-x: auto;
          font-family: 'JetBrains Mono', monospace;
          font-size: 12px;
          line-height: 1.7;
          color: #d6c3b6;
        }
        .notes-preview code {
          background: rgba(250,185,131,0.1);
          color: #fab983;
          padding: 2px 6px;
          border-radius: 4px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 12px;
        }
        .notes-preview pre code { background: none; color: inherit; padding: 0; }
        .notes-preview blockquote {
          border-left: 2px solid rgba(250,185,131,0.3);
          padding-left: 16px; margin: 8px 0;
          color: rgba(214,195,182,0.7); font-style: italic;
        }
        .notes-preview h1 { font-family: 'Newsreader', serif; font-size: 20px; color: #ece9e4; font-weight: 500; margin: 12px 0 4px; }
        .notes-preview h2 { font-family: 'Newsreader', serif; font-size: 17px; color: #ece9e4; font-weight: 500; margin: 10px 0 4px; }
        .notes-preview h3 { font-family: 'Newsreader', serif; font-size: 15px; color: #ece9e4; font-weight: 500; margin: 8px 0 4px; }
        .notes-preview p { margin: 4px 0; }
        .notes-preview strong { color: #ece9e4; font-weight: 600; }
        .notes-preview em { color: rgba(214,195,182,0.9); }
        .notes-preview ul { padding-left: 20px; margin: 4px 0; }
        .notes-preview ul li { margin: 2px 0; list-style: disc; }
        .notes-preview ul li::marker { color: rgba(250,185,131,0.4); }
        .notes-preview ol { padding-left: 20px; margin: 4px 0; }
        .notes-preview a { color: #fab983; text-decoration: underline; }
      `}</style>
    </div>
  )
}
