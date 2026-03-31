import { Handle, Position, type NodeProps } from '@xyflow/react'
import { useRef, useState } from 'react'
import { nodeBase, nodeSelected, typeBadge } from './nodeStyles'

export function ImageNode({ id, data, selected }: NodeProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [imageUrl, setImageUrl] = useState<string>((data.imageUrl as string) || '')

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setImageUrl(url)
    if (typeof data.onUpdateNode === 'function') {
      data.onUpdateNode(id, { imageUrl: url, title: file.name })
    }
  }

  return (
    <div
      id={`node-${id}`}
      style={{
        ...(imageUrl
          ? { background: 'transparent', border: 'none', padding: '0' }
          : (selected ? nodeSelected : nodeBase)
        ),
        overflow: 'visible',
        position: 'relative',
        cursor: data.activeTool === 'erase' ? 'crosshair' : 'default',
      }}
      onClick={(e) => {
        e.stopPropagation()
        if (data.activeTool === 'erase' && typeof data.onDeleteNode === 'function') {
          data.onDeleteNode(id)
        }
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        style={{ width: '10px', height: '10px', background: 'rgba(250,185,131,0.4)', border: '2px solid #0e0e0d', borderRadius: '50%', top: '-5px', left: '50%', transform: 'translateX(-50%)', position: 'absolute' }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        style={{ width: '10px', height: '10px', background: 'rgba(250,185,131,0.4)', border: '2px solid #0e0e0d', borderRadius: '50%', bottom: '-5px', left: '50%', transform: 'translateX(-50%)', position: 'absolute' }}
      />

      {imageUrl ? (
        <div
          style={{
            position: 'relative',
            borderRadius: '8px',
            overflow: 'hidden',
            boxShadow: selected
              ? '0 0 0 2px rgba(250,185,131,0.5), 0 0 20px rgba(250,185,131,0.15)'
              : 'none',
            transition: 'box-shadow 200ms',
          }}
        >
          <img
            src={imageUrl}
            alt=""
            style={{
              width: '100%',
              display: 'block',
              maxHeight: '400px',
              objectFit: 'contain',
              borderRadius: '8px',
            }}
          />
        </div>
      ) : (
        <div>
          <div style={typeBadge}><span>🖼</span><span>Image</span></div>
          <div
            onClick={() => fileInputRef.current?.click()}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px 16px', cursor: 'pointer', gap: '8px', minHeight: '120px', borderRadius: '6px', transition: 'background 150ms' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(250,185,131,0.04)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'none' }}
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="rgba(210,190,170,0.25)" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="3"/>
              <circle cx="8.5" cy="8.5" r="1.5"/>
              <path d="m21 15-5-5L5 21"/>
            </svg>
            <span style={{ fontFamily: 'Manrope, sans-serif', fontSize: '12px', color: 'rgba(210,190,170,0.35)' }}>Click to upload image</span>
          </div>
        </div>
      )}
      <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFile} />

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
  )
}
