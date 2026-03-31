import { useCanvasStore } from '../../store/canvasStore';

interface CanvasStatusBarProps {
  nodeCount: number;
  zoom: number;
}

export default function CanvasStatusBar({ nodeCount, zoom }: CanvasStatusBarProps) {
  const isSaving = useCanvasStore((s) => s.isSaving);
  const zoomPct = Math.round(zoom * 100);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        fontSize: '10px',
        fontFamily: 'Manrope, sans-serif',
        textTransform: 'uppercase',
        letterSpacing: '0.08em',
        color: 'rgba(250,185,131,0.4)',
        userSelect: 'none',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
        <span
          style={{
            width: '5px',
            height: '5px',
            borderRadius: '50%',
            background: isSaving ? '#fab983' : 'rgba(250,185,131,0.3)',
            animation: isSaving ? 'pulse 1.5s ease-in-out infinite' : undefined,
          }}
        />
        <span>{isSaving ? 'Saving...' : 'Synced'}</span>
      </div>
      <span>{nodeCount} node{nodeCount !== 1 ? 's' : ''}</span>
      <span>{zoomPct}%</span>
      <span>Canvas</span>
    </div>
  );
}
