import { Handle, Position, type NodeProps } from '@xyflow/react'
import { useState } from 'react'

export function TextNode({ id, data, selected }: NodeProps) {
  const [isEditing, setIsEditing] = useState((data.isEditing as boolean) ?? true)
  const [text, setText] = useState((data.content as string) ?? '')
  const [fontSize, setFontSize] = useState((data.fontSize as number) ?? 16)
  const [isBold, setIsBold] = useState((data.isBold as boolean) ?? false)
  const [isItalic, setIsItalic] = useState((data.isItalic as boolean) ?? false)
  const [hasBullets, setHasBullets] = useState((data.hasBullets as boolean) ?? false)

  function save() {
    setIsEditing(false)
    if (typeof data.onUpdateNode === 'function') {
      data.onUpdateNode(id, {
        content: text, fontSize,
        isBold, isItalic, hasBullets,
        isEditing: false
      })
    }
  }

  const handleStyle = {
    width: '8px', height: '8px',
    background: 'rgba(250,185,131,0.3)',
    border: '2px solid #0e0e0d',
    borderRadius: '50%',
    left: '50%',
    transform: 'translateX(-50%)',
    position: 'absolute' as const,
    opacity: selected ? 1 : 0,
    transition: 'opacity 150ms',
  }

  return (
    <>
      <Handle type="target" position={Position.Top} style={{ ...handleStyle, top: '-4px' }} />
      <Handle type="source" position={Position.Bottom} style={{ ...handleStyle, bottom: '-4px' }} />

      <div
        style={{
          minWidth: '120px',
          maxWidth: '480px',
          padding: '4px',
          background: 'transparent',
          outline: selected ? '1px dashed rgba(250,185,131,0.2)' : 'none',
          borderRadius: '4px',
          overflow: 'visible',
        }}
        onDoubleClick={() => setIsEditing(true)}
        onClick={(e) => {
          e.stopPropagation()
          if ((data.activeTool === 'edit' || data.activeTool === 'select') && !isEditing) {
            setIsEditing(true)
          }
          if (data.activeTool === 'erase' && typeof data.onDeleteNode === 'function') {
            data.onDeleteNode(id)
          }
        }}
      >
        {/* Mini toolbar — only when editing */}
        {isEditing && (
          <div
            onMouseDown={e => e.stopPropagation()}
            style={{ display: 'flex', gap: '4px', marginBottom: '6px', alignItems: 'center' }}
          >
            <button
              onClick={() => setFontSize(s => Math.max(10, s - 2))}
              style={{ background: 'rgba(250,185,131,0.1)', border: 'none', borderRadius: '4px', color: '#fab983', cursor: 'pointer', width: '22px', height: '22px', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >−</button>
            <span style={{ fontSize: '10px', color: '#a28e73', fontFamily: 'Space Grotesk, sans-serif', minWidth: '24px', textAlign: 'center' }}>{fontSize}</span>
            <button
              onClick={() => setFontSize(s => Math.min(72, s + 2))}
              style={{ background: 'rgba(250,185,131,0.1)', border: 'none', borderRadius: '4px', color: '#fab983', cursor: 'pointer', width: '22px', height: '22px', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >+</button>
            <button
              onClick={() => {
                const next = !isBold
                setIsBold(next)
                if (typeof data.onUpdateNode === 'function')
                  data.onUpdateNode(id, { isBold: next, isItalic, hasBullets, fontSize, content: text })
              }}
              style={{ background: isBold ? 'rgba(250,185,131,0.2)' : 'rgba(250,185,131,0.1)', border: 'none', borderRadius: '4px', color: isBold ? '#fab983' : '#9d8e86', cursor: 'pointer', width: '22px', height: '22px', fontSize: '13px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >B</button>
            <button
              onClick={() => {
                const next = !isItalic
                setIsItalic(next)
                if (typeof data.onUpdateNode === 'function')
                  data.onUpdateNode(id, { isBold, isItalic: next, hasBullets, fontSize, content: text })
              }}
              style={{
                background: isItalic ? 'rgba(250,185,131,0.2)' : 'rgba(250,185,131,0.1)',
                border: 'none', borderRadius: '4px',
                color: isItalic ? '#fab983' : '#9d8e86',
                cursor: 'pointer',
                width: '22px', height: '22px',
                fontSize: '13px', fontStyle: 'italic',
                display: 'flex', alignItems: 'center',
                justifyContent: 'center',
              }}
            >I</button>
            <button
              onClick={() => {
                const next = !hasBullets
                setHasBullets(next)
                if (typeof data.onUpdateNode === 'function')
                  data.onUpdateNode(id, { isBold, isItalic, hasBullets: next, fontSize, content: text })
              }}
              style={{
                background: hasBullets ? 'rgba(250,185,131,0.2)' : 'rgba(250,185,131,0.1)',
                border: 'none', borderRadius: '4px',
                color: hasBullets ? '#fab983' : '#9d8e86',
                cursor: 'pointer',
                width: '22px', height: '22px',
                fontSize: '13px',
                display: 'flex', alignItems: 'center',
                justifyContent: 'center',
              }}
            >•</button>
            <button
              onClick={(e) => { e.stopPropagation(); save() }}
              onMouseDown={e => e.stopPropagation()}
              style={{ background: 'rgba(250,185,131,0.12)', border: 'none', borderRadius: '4px', color: '#fab983', cursor: 'pointer', padding: '2px 8px', fontSize: '10px', fontFamily: 'Space Grotesk, sans-serif', letterSpacing: '0.05em', marginLeft: '4px' }}
            >Done</button>
          </div>
        )}

        {isEditing ? (
          <textarea
            autoFocus
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Escape') { e.stopPropagation(); save() }
            }}
            onMouseDown={e => e.stopPropagation()}
            placeholder="Type something..."
            rows={3}
            style={{
              background: 'transparent',
              border: 'none',
              outline: 'none',
              resize: 'none',
              width: '100%',
              minWidth: '200px',
              minHeight: '60px',
              fontSize: fontSize + 'px',
              fontWeight: isBold ? 700 : 400,
              fontStyle: isItalic ? 'italic' : 'normal',
              fontFamily: 'Newsreader, serif',
              color: '#e5e2e0',
              lineHeight: 1.5,
              caretColor: '#fab983',
            }}
          />
        ) : (
          hasBullets ? (
            <ul style={{ paddingLeft: '20px', margin: 0 }}>
              {text.split('\n').filter(l => l.trim())
                .map((line, i) => (
                  <li key={i} style={{
                    fontSize: fontSize + 'px',
                    fontWeight: isBold ? 700 : 400,
                    fontStyle: isItalic ? 'italic' : 'normal',
                    fontFamily: 'Newsreader, serif',
                    color: 'var(--on-surface)',
                    lineHeight: 1.5,
                  }}>{line}</li>
                ))}
            </ul>
          ) : (
            <div
              style={{
                fontSize: fontSize + 'px',
                fontWeight: isBold ? 700 : 400,
                fontStyle: isItalic ? 'italic' : 'normal',
                fontFamily: 'Newsreader, serif',
                color: 'var(--on-surface)',
                lineHeight: 1.5,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {text || <span style={{ opacity: 0.25 }}>Double-click to edit...</span>}
            </div>
          )
        )}
      </div>
    </>
  )
}
