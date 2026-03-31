import { Handle, Position, type NodeProps } from '@xyflow/react'
import { useState } from 'react'
import { nodeBase, nodeHover, nodeSelected, typeBadge, nodeBody } from './nodeStyles'

const handleStyle = {
  width: '10px', height: '10px',
  background: 'rgba(250,185,131,0.4)',
  border: '2px solid #0e0e0d',
  borderRadius: '50%',
  left: '50%',
  transform: 'translateX(-50%)',
  position: 'absolute' as const,
}

export function SummaryNode({ id, data, selected }: NodeProps) {
  const [hovered, setHovered] = useState(false)

  const baseStyle = selected ? nodeSelected : hovered ? nodeHover : nodeBase
  const wrapperStyle = {
    ...baseStyle,
    cursor: data.activeTool === 'erase' ? 'crosshair' : 'default',
    transition: 'all 300ms cubic-bezier(0.4,0,0.2,1)',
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
          if (data.activeTool === 'erase' && typeof data.onDeleteNode === 'function') data.onDeleteNode(id)
        }}
        onDoubleClick={(e) => { e.stopPropagation() }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={typeBadge}>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2z"/><path d="M12 8v4l3 3"/>
            </svg>
            AI Summary
          </div>
          <button
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#a28e73', fontSize: '13px', padding: '0', lineHeight: 1, opacity: 0.7 }}
            title="Regenerate"
          >↺</button>
        </div>

        <div style={{ ...nodeBody, fontFamily: 'Newsreader, serif', fontStyle: 'italic', lineHeight: 1.6, wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
          {(data.content as string) || (
            <span style={{ opacity: 0.35 }}>Connect nodes and regenerate to create an AI summary.</span>
          )}
        </div>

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
