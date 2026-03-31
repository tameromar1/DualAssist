import { Handle, Position, type NodeProps } from '@xyflow/react'
import { useState, useCallback } from 'react'
import { nodeBase, nodeHover, nodeSelected, typeBadge, nodeTitle } from './nodeStyles'

export function QuestionNode({ id, data, selected }: NodeProps) {
  const [isEditing, setIsEditing] = useState((data.isEditing as boolean) ?? false)
  const [hovered, setHovered] = useState(false)
  const [title, setTitle] = useState((data.title as string) ?? 'New Question')

  const save = useCallback(() => {
    setIsEditing(false)
    if (typeof data.onUpdateNode === 'function') data.onUpdateNode(id, { title, isEditing: false })
  }, [id, title, data])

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
        <div style={{ ...typeBadge, marginBottom: '12px' }}>
          <span style={{ fontSize: '11px', fontWeight: 600 }}>?</span>
          Question
        </div>

        {isEditing ? (
          <div onMouseDown={e => e.stopPropagation()}>
            <textarea
              autoFocus
              value={title}
              onChange={e => setTitle(e.target.value)}
              onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); save() } }}
              rows={3}
              style={{
                background: 'transparent', border: 'none',
                borderBottom: '1px solid rgba(250,185,131,0.25)',
                color: '#dac3a6', fontFamily: 'Newsreader, serif',
                fontSize: '15px', fontWeight: 500, fontStyle: 'italic',
                width: '100%', outline: 'none', resize: 'none', lineHeight: 1.4,
                padding: '0 0 6px', display: 'block', boxSizing: 'border-box',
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
          <div style={{ ...nodeTitle, fontStyle: 'italic', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
            {title || <span style={{ opacity: 0.3 }}>Double-click to write your question...</span>}
          </div>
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
