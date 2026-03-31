import { getBezierPath, useReactFlow, type EdgeProps } from '@xyflow/react'
import { useCanvasStore } from '../../../store/canvasStore'
import { useAppStore } from '../../../store/appStore'

export function CustomEdge({
  id, sourceX, sourceY, targetX, targetY,
  sourcePosition, targetPosition, selected, data,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX, sourceY, sourcePosition,
    targetX, targetY, targetPosition,
  })
  const { setEdges } = useReactFlow()
  const { deleteEdge } = useCanvasStore()
  const theme = useAppStore(s => s.theme)
  const isAI = !!(data as Record<string, unknown>)?.is_ai_generated
  const edgeStroke = theme === 'light' ? 'rgba(184,138,90,0.5)' : 'rgba(250,185,131,0.3)'

  function handleDelete(e: React.MouseEvent) {
    e.stopPropagation()
    setEdges(prev => prev.filter(ed => ed.id !== id))
    void deleteEdge(id)
  }

  return (
    <g>
      {/* Wider invisible hit area */}
      <path
        d={edgePath}
        fill="none"
        stroke="transparent"
        strokeWidth={20}
        style={{ cursor: 'pointer' }}
      />

      {/* Selection glow */}
      {selected && (
        <path
          d={edgePath}
          stroke="rgba(250,185,131,0.15)"
          strokeWidth="6"
          fill="none"
        />
      )}

      {/* Main edge line */}
      <path
        id={id}
        d={edgePath}
        stroke={edgeStroke}
        strokeWidth={1.5}
        strokeDasharray="4 4"
        fill="none"
        className={isAI ? 'marching-ants' : undefined}
        style={{ transition: 'stroke 200ms ease' }}
      />

      {/* Delete button — shown when selected */}
      {selected && (
        <g transform={`translate(${labelX}, ${labelY})`}>
          <circle
            r={10}
            fill="#20201e"
            stroke="rgba(250,185,131,0.3)"
            strokeWidth={1}
            style={{ cursor: 'pointer' }}
            onClick={handleDelete}
          />
          <text
            textAnchor="middle"
            dominantBaseline="central"
            style={{
              fontSize: '12px',
              fill: '#fab983',
              cursor: 'pointer',
              userSelect: 'none',
            }}
            onClick={handleDelete}
          >
            ×
          </text>
        </g>
      )}
    </g>
  )
}
