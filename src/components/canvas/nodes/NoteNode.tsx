import { Handle, Position, type NodeProps } from '@xyflow/react'
import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { useNotesStore } from '../../../store/notesStore'
import { nodeBase, nodeHover, nodeSelected, typeBadge, nodeTitle, nodeBody } from './nodeStyles'

export function NoteNode({ id, data, selected }: NodeProps) {
  const [isEditing, setIsEditing] = useState((data.isEditing as boolean) ?? false)
  const [hovered, setHovered] = useState(false)
  const [title, setTitle] = useState((data.title as string) ?? 'New Note')
  const [content, setContent] = useState((data.content as string) ?? '')
  const setActiveNote = useNotesStore(s => s.setActiveNote)

  function save() {
    setIsEditing(false)
    if (typeof data.onUpdateNode === 'function') {
      data.onUpdateNode(id, { title, content, isEditing: false })
    }
  }

  const handleStyle = {
    width: '10px', height: '10px',
    background: 'rgba(250,185,131,0.4)',
    border: '2px solid #0e0e0d',
    borderRadius: '50%',
    left: '50%',
    transform: 'translateX(-50%)',
    position: 'absolute' as const,
  }

  const baseStyle = selected ? nodeSelected : hovered ? nodeHover : nodeBase
  const wrapperStyle = {
    ...baseStyle,
    minWidth: isEditing ? '280px' : '220px',
    maxWidth: isEditing ? '360px' : '320px',
    transition: 'all 300ms cubic-bezier(0.4,0,0.2,1)',
    cursor: data.activeTool === 'erase' ? 'crosshair' : 'default',
  }

  const displayContent = content || (data.content as string) || ''

  return (
    <>
      <Handle type="target" position={Position.Top} style={{ ...handleStyle, top: '-5px' }} />
      <Handle type="source" position={Position.Bottom} style={{ ...handleStyle, bottom: '-5px' }} />

      <div
        id={`node-${id}`}
        style={{ ...wrapperStyle, position: 'relative', overflow: 'visible' }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={(e) => {
          e.stopPropagation()
          if (data.activeTool === 'edit' && !isEditing) setIsEditing(true)
          if (data.activeTool === 'erase' && typeof data.onDeleteNode === 'function') data.onDeleteNode(id)
        }}
        onDoubleClick={(e) => {
          e.stopPropagation()
          if (!isEditing) setIsEditing(true)
        }}
      >
        {/* Type tag row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={typeBadge}>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
            Note
          </div>
          {!!data.noteId && (
            <button
              onMouseDown={e => { e.stopPropagation(); setActiveNote(data.noteId as string) }}
              title="Open in notes editor"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#a28e73', fontSize: '12px', padding: '0', lineHeight: 1, opacity: 0.7 }}
            >↗</button>
          )}
        </div>

        {isEditing ? (
          <div onMouseDown={e => e.stopPropagation()}>
            <input
              autoFocus
              value={title}
              onChange={e => setTitle(e.target.value)}
              onKeyDown={e => { if (e.key === 'Escape' || e.key === 'Enter') save() }}
              style={{
                background: 'transparent', border: 'none',
                borderBottom: '1px solid rgba(250,185,131,0.25)',
                color: '#dac3a6', fontFamily: 'Newsreader, serif',
                fontSize: '15px', fontWeight: 500,
                width: '100%', outline: 'none',
                padding: '0 0 6px', marginBottom: '10px', display: 'block',
              }}
            />
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); save() } }}
              placeholder="Markdown supported..."
              rows={5}
              style={{
                background: 'rgba(250,185,131,0.03)',
                border: '1px solid rgba(250,185,131,0.12)',
                borderRadius: '6px',
                color: '#d4c3ba', fontFamily: "'JetBrains Mono', monospace", fontSize: '12px',
                width: '100%', outline: 'none', resize: 'none', lineHeight: 1.6,
                padding: '8px', display: 'block', boxSizing: 'border-box',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
              <button
                onClick={e => { e.stopPropagation(); e.preventDefault(); save() }}
                onMouseDown={e => e.stopPropagation()}
                style={{
                  background: 'rgba(250,185,131,0.12)', border: 'none', borderRadius: '6px',
                  color: '#fab983', fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: '11px', padding: '4px 12px', cursor: 'pointer', letterSpacing: '0.03em',
                }}
              >Done</button>
            </div>
          </div>
        ) : (
          <>
            <div style={nodeTitle}>
              {title || <span style={{ opacity: 0.3 }}>Untitled note</span>}
            </div>
            {displayContent ? (
              <div style={{ ...nodeBody, wordBreak: 'break-word' }}>
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                  {displayContent}
                </ReactMarkdown>
              </div>
            ) : (
              <div style={{ ...nodeBody, opacity: 0.3 }}>Double-click to add content...</div>
            )}
          </>
        )}

        {selected && (
          <div
            onMouseDown={(e) => {
              e.stopPropagation()
              const startX = e.clientX
              const startY = e.clientY
              const startW = e.currentTarget.parentElement?.offsetWidth ?? 220
              const startH = e.currentTarget.parentElement?.offsetHeight ?? 80
              const onMove = (ev: MouseEvent) => {
                const newW = Math.max(220, startW + ev.clientX - startX)
                const newH = Math.max(80, startH + ev.clientY - startY)
                const parent = document.getElementById(`node-${id}`)
                if (parent) { parent.style.width = newW + 'px'; parent.style.minHeight = newH + 'px' }
              }
              const onUp = () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
              window.addEventListener('mousemove', onMove)
              window.addEventListener('mouseup', onUp)
            }}
            style={{ position: 'absolute', bottom: '4px', right: '4px', width: '12px', height: '12px', cursor: 'nwse-resize', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.4, transition: 'opacity 150ms' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.opacity = '1' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = '0.4' }}
          >
            <svg width="8" height="8" viewBox="0 0 8 8"><path d="M1 7L7 1M4 7L7 4M7 7L7 7" stroke="#fab983" strokeWidth="1.5" strokeLinecap="round" /></svg>
          </div>
        )}
      </div>
    </>
  )
}
