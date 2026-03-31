import { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../../store/appStore';
import { useCanvasStore } from '../../store/canvasStore';
import NotesSidebar from './NotesSidebar';
import { CanvasView } from '../canvas/CanvasView';

export default function NotesCanvasPage() {
  const user = useAppStore((s) => s.user);
  const { canvases, activeCanvasId, fetchCanvases, createCanvas, setActiveCanvas, deleteCanvas } = useCanvasStore();

  const [sidebarWidth, setSidebarWidth] = useState(300);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const startWidth = useRef(0);

  // Load canvases on mount
  useEffect(() => {
    if (!user?.id) return;
    void fetchCanvases();
  }, [user?.id, fetchCanvases]);

  // Auto-select or create canvas
  useEffect(() => {
    if (!user?.id) return;

    // If canvases loaded and none active, pick the first one
    if (canvases.length > 0 && !activeCanvasId) {
      setActiveCanvas(canvases[0].id);
      return;
    }

    // If no canvases exist after fetch, create one
    if (canvases.length === 0 && !useCanvasStore.getState().isLoading) {
      const timer = setTimeout(() => {
        const state = useCanvasStore.getState();
        if (state.canvases.length === 0 && !state.isLoading) {
          void createCanvas('My Canvas');
        }
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [user?.id, canvases, activeCanvasId, setActiveCanvas, createCanvas]);

  // Drag-to-resize listeners
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      const delta = e.clientX - startX.current;
      const newWidth = Math.min(500, Math.max(200, startWidth.current + delta));
      setSidebarWidth(newWidth);
    };
    const onUp = () => {
      isDragging.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      {/* LEFT PANEL — Notes sidebar */}
      <div style={{
        width: sidebarWidth + 'px',
        flexShrink: 0,
        borderRight: '1px solid rgba(250,185,131,0.08)',
        background: 'var(--surface-container-lowest)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}>
        <NotesSidebar />
      </div>

      {/* DRAG HANDLE */}
      <div
        onMouseDown={e => {
          isDragging.current = true;
          startX.current = e.clientX;
          startWidth.current = sidebarWidth;
          document.body.style.cursor = 'col-resize';
          document.body.style.userSelect = 'none';
        }}
        style={{
          width: '4px',
          flexShrink: 0,
          background: 'transparent',
          cursor: 'col-resize',
          transition: 'background 150ms',
          position: 'relative',
          zIndex: 10,
        }}
        onMouseEnter={e => {
          (e.currentTarget as HTMLElement).style.background = 'rgba(250,185,131,0.2)';
        }}
        onMouseLeave={e => {
          if (!isDragging.current)
            (e.currentTarget as HTMLElement).style.background = 'transparent';
        }}
      />

      {/* RIGHT PANEL — Canvas */}
      <div style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column' }}>
        {/* Canvas tab bar */}
        <div style={{
          height: '44px',
          flexShrink: 0,
          borderBottom: '1px solid rgba(250,185,131,0.06)',
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          padding: '0 16px',
          overflowX: 'auto',
          background: 'var(--surface-container-lowest)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
        }}>
          {canvases.map(canvas => (
            <div
              key={canvas.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '2px',
                borderBottom: activeCanvasId === canvas.id
                  ? '2px solid #fab983'
                  : '2px solid transparent',
              }}
            >
              <button
                onClick={() => setActiveCanvas(canvas.id)}
                style={{
                  padding: '5px 8px',
                  border: 'none',
                  background: activeCanvasId === canvas.id
                    ? 'rgba(250,185,131,0.12)' : 'transparent',
                  color: activeCanvasId === canvas.id
                    ? '#fab983' : '#9d8e86',
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: '12px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 150ms',
                  borderRadius: '6px 0 0 6px',
                }}
              >
                {canvas.name}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  if (canvases.length <= 1) return
                  if (confirm(`Delete "${canvas.name}"? This cannot be undone.`)) {
                    void deleteCanvas(canvas.id)
                  }
                }}
                title="Delete canvas"
                style={{
                  padding: '2px 4px',
                  border: 'none',
                  background: 'transparent',
                  color: '#9d8e86',
                  cursor: canvases.length <= 1 ? 'not-allowed' : 'pointer',
                  fontSize: '14px',
                  lineHeight: 1,
                  borderRadius: '0 6px 6px 0',
                  opacity: canvases.length <= 1 ? 0.3 : 0.6,
                  transition: 'opacity 150ms',
                  display: 'flex',
                  alignItems: 'center',
                }}
                onMouseEnter={e => {
                  if (canvases.length > 1)
                    (e.currentTarget as HTMLElement).style.opacity = '1'
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.opacity = '0.6'
                }}
              >×</button>
            </div>
          ))}

          <button
            onClick={() => void createCanvas(`Canvas ${canvases.length + 1}`)}
            style={{
              width: '28px',
              height: '28px',
              border: 'none',
              background: 'linear-gradient(135deg, rgba(250,185,131,0.9), rgba(198,139,89,0.9))',
              color: '#1a1208',
              fontWeight: 700,
              cursor: 'pointer',
              fontSize: '18px',
              lineHeight: 1,
              borderRadius: '8px',
              transition: 'all 200ms',
              marginLeft: '4px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 2px 12px rgba(250,185,131,0.25), 0 1px 3px rgba(0,0,0,0.3)',
            }}
            title="New canvas"
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 20px rgba(250,185,131,0.4)'
              ;(e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 12px rgba(250,185,131,0.25), 0 1px 3px rgba(0,0,0,0.3)'
              ;(e.currentTarget as HTMLElement).style.transform = 'translateY(0)'
            }}
          >+</button>
        </div>

        <div style={{ flex: 1, position: 'relative' }}>
          <CanvasView />
        </div>
      </div>
    </div>
  );
}
