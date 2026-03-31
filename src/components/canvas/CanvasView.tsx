import { useCallback, useState, useEffect, useRef } from 'react'
import {
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useEdgesState,
  addEdge,
  useReactFlow,
  Background,
  BackgroundVariant,
  type Connection,
  type NodeTypes,
  type Viewport,
  type Node as FlowNode,
  type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { NoteNode } from './nodes/NoteNode'
import { ConceptNode } from './nodes/ConceptNode'
import { QuestionNode } from './nodes/QuestionNode'
import { SummaryNode } from './nodes/SummaryNode'
import { ImageNode } from './nodes/ImageNode'
import { TextNode } from './nodes/TextNode'
import { CustomEdge } from './edges/CustomEdge'
import { useCanvasStore, flushPositions } from '../../store/canvasStore'
import { useAppStore } from '../../store/appStore'
import { supabase } from '../../lib/supabase'
import type { CanvasNodeType } from '../../types'

// ─── Node & Edge type maps ──────────────────────────────────────────────────
const NODE_TYPES: NodeTypes = {
  note: NoteNode,
  concept: ConceptNode,
  question: QuestionNode,
  summary: SummaryNode,
  image: ImageNode,
  text: TextNode,
}
const EDGE_TYPES = { custom: CustomEdge }

// ─── The inner component — has access to useReactFlow() ────────────────────
function CanvasInner() {
  const { screenToFlowPosition, zoomIn, zoomOut, fitView, getZoom } = useReactFlow()
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [showMenu, setShowMenu] = useState(false)
  const [nodeCount, setNodeCount] = useState(0)
  const [zoomLevel, setZoomLevel] = useState(100)
  const [activeTool, setActiveTool] = useState<'select' | 'edit' | 'erase' | 'connect' | 'text' | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const theme = useAppStore(s => s.theme)

  const {
    activeCanvasId,
    loadNodes,
    loadEdges,
    saveNode,
    saveEdge,
    deleteNode,
    deleteEdge,
    saveNodePosition,
  } = useCanvasStore()

  // Keep node count in sync
  useEffect(() => { setNodeCount(nodes.length) }, [nodes])

  // Flush pending position saves on unmount
  useEffect(() => {
    return () => { flushPositions() }
  }, [])

  // Global safety net: flush positions on tab close / navigation
  useEffect(() => {
    window.addEventListener('beforeunload', flushPositions)
    return () => window.removeEventListener('beforeunload', flushPositions)
  }, [])

  // Propagate activeTool to every node's data
  useEffect(() => {
    setNodes(prev => prev.map(n => ({ ...n, data: { ...n.data, activeTool } })))
  }, [activeTool, setNodes])

  // Close menu on outside click
  useEffect(() => {
    if (!showMenu) return
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [showMenu])

  // Load nodes and edges from DB when canvas becomes active
  useEffect(() => {
    if (!activeCanvasId) return
    setNodes([])
    setEdges([])

    console.log('[canvas] loading nodes for canvas:', activeCanvasId)

    async function load() {
      const [dbNodes, dbEdges] = await Promise.all([
        loadNodes(activeCanvasId!),
        loadEdges(activeCanvasId!),
      ])

      console.log('[canvas] loaded from DB:', dbNodes)

      const flowNodes = dbNodes.map(n => ({
        id: n.id,
        type: n.type,
        position: { x: n.position_x ?? 0, y: n.position_y ?? 0 },
        data: {
          id: n.id,
          title: n.title,
          content: n.content,
          isEditing: false,
          tags: [],
          noteId: n.note_id,
          onUpdateNode: (nodeId: string, updates: Record<string, unknown>) => {
            setNodes(prev =>
              prev.map(nd => nd.id === nodeId
                ? { ...nd, data: { ...nd.data, ...updates } }
                : nd
              )
            )
            const clean: Record<string, unknown> = {}
            if (updates.title !== undefined) clean.title = updates.title
            if (updates.content !== undefined) clean.content = updates.content
            const isRealId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(nodeId)
            if (Object.keys(clean).length > 0 && isRealId) {
              console.log('[canvas] saving node content', nodeId, clean)
              void useCanvasStore.getState().updateNode(
                nodeId, clean as { title?: string; content?: string }
              )
            }
          },
          onDeleteNode: (nodeId: string) => {
            setNodes(prev => prev.filter(nd => nd.id !== nodeId))
            setEdges(prev => prev.filter(e =>
              e.source !== nodeId && e.target !== nodeId
            ))
            void deleteNode(nodeId)
          },
        },
      }))

      const flowEdges = dbEdges.map(e => ({
        id: e.id,
        source: e.source_node_id,
        target: e.target_node_id,
        type: 'custom',
        label: e.label,
        data: { is_ai_generated: e.is_ai_generated },
        style: {
          stroke: 'rgba(250,185,131,0.3)',
          strokeWidth: 1.5,
          strokeDasharray: '4 4',
        },
      }))

      setNodes(flowNodes)
      setEdges(flowEdges)
    }

    void load()
    // Flush any pending position saves from the previous canvas before switching
    return () => { flushPositions() }
  }, [activeCanvasId])

  // Listen for "add note to canvas" events from the notes sidebar
  useEffect(() => {
    const handler = (e: CustomEvent) => {
      const { noteId, title, content } = e.detail
      void spawnNode('note', { noteId, title, content, isEditing: false })
    }
    window.addEventListener('addNoteToCanvas', handler as EventListener)
    return () => window.removeEventListener('addNoteToCanvas', handler as EventListener)
  }, [])

  // ── Core spawn function — this is the ONLY place nodes are created ────────
  async function spawnNode(
    type: 'note' | 'concept' | 'question' | 'summary' | 'image' | 'text',
    extraData: Record<string, unknown> = {},
    overridePosition?: { x: number; y: number }
  ) {
    const canvasEl = document.querySelector('.react-flow') as HTMLElement
    const rect = canvasEl
      ? canvasEl.getBoundingClientRect()
      : { left: 300, top: 0, width: window.innerWidth - 300, height: window.innerHeight }

    const position = overridePosition
      ?? (extraData.position as { x: number; y: number } | undefined)
      ?? screenToFlowPosition({
        x: rect.left + rect.width / 2 + (Math.random() - 0.5) * 120,
        y: rect.top + rect.height / 2 + (Math.random() - 0.5) * 80,
      })

    const { position: _extractedPos, ...cleanExtraData } = extraData

    const tempId = `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

    const title =
      type === 'note' ? 'New Note'
      : type === 'concept' ? 'New Concept'
      : type === 'question' ? 'New Question'
      : type === 'image' ? 'Image'
      : type === 'text' ? ''
      : 'Summary'

    const defaultData: Record<string, unknown> = {
      id: tempId,
      title,
      content: '',
      isEditing: false,
      activeTool,
      tags: [],
      onUpdateNode: (nodeId: string, updates: Record<string, unknown>) => {
        setNodes(prev =>
          prev.map(n => n.id === nodeId ? { ...n, data: { ...n.data, ...updates } } : n)
        )
        const clean: Record<string, unknown> = {}
        if (updates.title !== undefined) clean.title = updates.title
        if (updates.content !== undefined) clean.content = updates.content
        const isRealId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(nodeId)
        if (Object.keys(clean).length > 0 && isRealId) {
          console.log('[canvas] saving node content', nodeId, clean)
          void useCanvasStore.getState().updateNode(
            nodeId, clean as { title?: string; content?: string }
          )
        }
      },
      onDeleteNode: (nodeId: string) => {
        setNodes(prev => prev.filter(n => n.id !== nodeId))
        setEdges(prev => prev.filter(e => e.source !== nodeId && e.target !== nodeId))
        void deleteNode(nodeId)
      },
      ...cleanExtraData,
    }

    // Show node IMMEDIATELY with temp ID
    setNodes(prev => [...prev, { id: tempId, type, position, data: defaultData }])
    setShowMenu(false)
    setActiveTool(null)

    // Save to DB in background, then swap temp ID with real DB ID
    if (activeCanvasId) {
      const dbNode = await saveNode(
        activeCanvasId,
        type as CanvasNodeType,
        (cleanExtraData.title as string) ?? title,
        (cleanExtraData.content as string) ?? '',
        position,
        cleanExtraData.noteId as string | undefined
      )
      if (dbNode) {
        setNodes(prev => prev.map(n =>
          n.id === tempId
            ? { ...n, id: dbNode.id, data: { ...n.data, id: dbNode.id } }
            : n
        ))
        setEdges(prev => prev.map(e => ({
          ...e,
          source: e.source === tempId ? dbNode.id : e.source,
          target: e.target === tempId ? dbNode.id : e.target,
        })))
      }
    }
  }

  // ── Connect two nodes ─────────────────────────────────────────────────────
  const onConnect = useCallback(
    async (params: Connection) => {
      const edgeId = `edge-${Date.now()}`
      setEdges(prev =>
        addEdge({ ...params, type: 'custom', id: edgeId }, prev)
      )
      if (activeCanvasId && params.source && params.target) {
        const dbEdge = await saveEdge(
          activeCanvasId,
          params.source,
          params.target
        )
        if (dbEdge) {
          setEdges(prev => prev.map(e =>
            e.id === edgeId ? { ...e, id: dbEdge.id } : e
          ))
        }
      }
    },
    [setEdges, activeCanvasId, saveEdge]
  )

  // ── Save node position after drag — direct DB write, no debounce-only ──────
  const onNodeDragStop = useCallback(async (_event: React.MouseEvent, node: FlowNode) => {
    const isRealId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(node.id)
    if (!isRealId) return
    console.log('[canvas] drag stop saving position:', node.id, node.position)
    saveNodePosition(node.id, node.position) // keep pending map in sync
    await supabase
      .from('canvas_nodes')
      .update({ position_x: node.position.x, position_y: node.position.y })
      .eq('id', node.id)
  }, [saveNodePosition])

  // ── Track zoom level ──────────────────────────────────────────────────────
  const onMoveEnd = useCallback((_event: unknown, _viewport: Viewport) => {
    setZoomLevel(Math.round(getZoom() * 100))
  }, [getZoom])

  // ── Menu items ────────────────────────────────────────────────────────────
  const menuItems = [
    { type: 'note' as const,    icon: '\u{1F4DD}', label: 'Note' },
    { type: 'concept' as const, icon: '\u2726',    label: 'Concept' },
    { type: 'image' as const,   icon: '\u{1F5BC}', label: 'Image' },
  ]

  // ── Shared glass style for toolbar / zoom ─────────────────────────────────
  const glassButtonStyle: React.CSSProperties = {
    width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'none', border: 'none', borderRadius: '50%',
    cursor: 'pointer', color: 'var(--outline)', transition: 'background 150ms, color 150ms, transform 150ms',
  }

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', background: 'var(--surface-container-lowest)', cursor: activeTool === 'erase' ? 'crosshair' : activeTool === 'text' ? 'text' : activeTool === null || activeTool === 'select' ? 'grab' : 'default' }}>
      {/* ── React Flow canvas ── */}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeDragStop={onNodeDragStop}
        onMoveEnd={onMoveEnd}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        defaultEdgeOptions={{
          type: 'custom',
          style: {
            stroke: 'rgba(250,185,131,0.3)',
            strokeWidth: 1.5,
            strokeDasharray: '4 4',
          },
        }}
        connectionLineStyle={{ stroke: 'rgba(250,185,131,0.5)', strokeWidth: 1.5 }}
        minZoom={0.05}
        maxZoom={5}
        fitView={false}
        deleteKeyCode="Delete"
        panOnDrag={activeTool === 'select' || activeTool === null}
        panOnScroll
        zoomOnScroll
        zoomOnPinch
        nodesDraggable={activeTool === 'select' || activeTool === null}
        style={{ background: 'transparent', pointerEvents: 'all' }}
        className={activeTool === 'connect' ? 'connect-mode' : ''}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1}
          color={theme === 'light' ? '#B8966E' : 'rgba(250,185,131,0.12)'}
          style={{ background: 'var(--surface-container-lowest)' }}
        />
      </ReactFlow>

      {activeTool === 'text' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 5,
            cursor: 'text',
          }}
          onClick={(e) => {
            const pos = screenToFlowPosition({
              x: e.clientX,
              y: e.clientY,
            })
            const nid = `text-${Date.now()}`
            setNodes(prev => [
              ...prev,
              {
                id: nid,
                type: 'text',
                position: pos,
                data: {
                  id: nid,
                  content: '',
                  isEditing: true,
                  activeTool: 'text',
                  onUpdateNode: (nodeId: string,
                    updates: Record<string, unknown>) => {
                    setNodes(p => p.map(n =>
                      n.id === nodeId
                        ? { ...n, data: { ...n.data, ...updates }}
                        : n
                    ))
                  },
                  onDeleteNode: (nodeId: string) => {
                    setNodes(p => p.filter(n =>
                      n.id !== nodeId
                    ))
                  },
                },
              },
            ])
            setActiveTool(null)
          }}
        />
      )}

      {/* ── Hearth glow overlay ── */}
      <div style={{
        position: 'absolute',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        background: 'radial-gradient(600px circle at 50% 40%, rgba(162,142,115,0.07) 0%, transparent 70%)',
      }} />

      {/* ── Floating toolbar (sibling of ReactFlow, outside RF entirely) ── */}
      <div ref={menuRef} style={{
        position: 'absolute',
        left: '24px',
        top: '50%',
        transform: 'translateY(-50%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '2px',
        padding: '8px',
        background: 'color-mix(in srgb, var(--surface-container-high) 80%, transparent)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderRadius: '9999px',
        border: '1px solid rgba(80,68,62,0.3)',
        zIndex: 9999,
        pointerEvents: 'all',
      }}>
        {/* SELECT */}
        <button
          aria-label="Select and pan"
          onClick={() => setActiveTool('select')}
          style={{
            ...glassButtonStyle, borderRadius: '14px',
            background: activeTool === 'select' ? 'rgba(250,185,131,0.15)' : 'none',
            color: activeTool === 'select' ? 'var(--primary)' : 'var(--outline)',
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.1)'; if (activeTool !== 'select') { e.currentTarget.style.background = 'rgba(250,185,131,0.08)'; e.currentTarget.style.color = 'var(--on-surface-variant)'; } }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; if (activeTool !== 'select') { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--outline)'; } }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m5 3 14 9-7 1-4 7z"/>
          </svg>
        </button>

        {/* EDIT */}
        <button
          aria-label="Edit"
          onClick={() => setActiveTool('edit')}
          style={{
            ...glassButtonStyle, borderRadius: '14px',
            background: activeTool === 'edit' ? 'rgba(250,185,131,0.15)' : 'none',
            color: activeTool === 'edit' ? 'var(--primary)' : 'var(--outline)',
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.1)'; if (activeTool !== 'edit') { e.currentTarget.style.background = 'rgba(250,185,131,0.08)'; e.currentTarget.style.color = 'var(--on-surface-variant)'; } }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; if (activeTool !== 'edit') { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--outline)'; } }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>

        {/* ERASE */}
        <button
          aria-label="Erase"
          onClick={() => setActiveTool('erase')}
          style={{
            ...glassButtonStyle, borderRadius: '14px',
            background: activeTool === 'erase' ? 'rgba(250,185,131,0.15)' : 'none',
            color: activeTool === 'erase' ? 'var(--primary)' : 'var(--outline)',
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.1)'; if (activeTool !== 'erase') { e.currentTarget.style.background = 'rgba(250,185,131,0.08)'; e.currentTarget.style.color = 'var(--on-surface-variant)'; } }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; if (activeTool !== 'erase') { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--outline)'; } }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/>
            <path d="M22 21H7"/><path d="m5 11 9 9"/>
          </svg>
        </button>

        {/* CONNECT */}
        <button
          aria-label="Connect nodes"
          onClick={() => setActiveTool('connect')}
          style={{
            ...glassButtonStyle, borderRadius: '14px',
            background: activeTool === 'connect' ? 'rgba(250,185,131,0.15)' : 'none',
            color: activeTool === 'connect' ? 'var(--primary)' : 'var(--outline)',
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.1)'; if (activeTool !== 'connect') { e.currentTarget.style.background = 'rgba(250,185,131,0.08)'; e.currentTarget.style.color = 'var(--on-surface-variant)'; } }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; if (activeTool !== 'connect') { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--outline)'; } }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9" cy="18" r="3"/><circle cx="15" cy="6" r="3"/>
            <path d="M12 6h3c2.2 0 4 1.8 4 4v1m0 5v1c0 2.2-1.8 4-4 4H9"/>
          </svg>
        </button>

        {/* TEXT */}
        <button
          aria-label="Text"
          onClick={() => setActiveTool('text')}
          style={{
            ...glassButtonStyle, borderRadius: '14px',
            background: activeTool === 'text' ? 'rgba(250,185,131,0.15)' : 'none',
            color: activeTool === 'text' ? 'var(--primary)' : 'var(--outline)',
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.1)'; if (activeTool !== 'text') { e.currentTarget.style.background = 'rgba(250,185,131,0.08)'; e.currentTarget.style.color = 'var(--on-surface-variant)'; } }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; if (activeTool !== 'text') { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--outline)'; } }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="4 7 4 4 20 4 20 7"/>
            <line x1="9" y1="20" x2="15" y2="20"/>
            <line x1="12" y1="4" x2="12" y2="20"/>
          </svg>
        </button>

        {/* DIVIDER */}
        <div style={{ width: '28px', height: '1px', background: 'rgba(80,68,62,0.3)', margin: '6px 0' }} />

        {/* ADD — orange */}
        <button
          aria-label="Add node"
          onClick={() => setShowMenu(prev => !prev)}
          style={{
            width: '40px', height: '40px', borderRadius: '14px',
            background: 'var(--primary)', color: 'var(--on-primary)', border: 'none',
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '22px', fontWeight: 300, lineHeight: '1',
            transition: 'background 150ms', flexShrink: 0,
          }}
          onMouseEnter={e => { e.currentTarget.style.background = '#fcc49a' }}
          onMouseLeave={e => { e.currentTarget.style.background = '#fab983' }}
        >+</button>

        {/* NODE COUNT */}
        <span style={{
          fontFamily: "'Space Grotesk', sans-serif", fontSize: '10px',
          color: 'var(--outline)', padding: '4px 0', letterSpacing: '0.05em',
        }}>{nodeCount}</span>

        {/* ── Dropdown menu — appears to the RIGHT ── */}
        {showMenu && (
          <div style={{
            position: 'absolute',
            left: 'calc(100% + 8px)',
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'var(--surface-container)',
            border: '1px solid rgba(250,185,131,0.18)',
            borderRadius: '12px',
            padding: '6px',
            minWidth: '148px',
            zIndex: 9999,
            boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
          }}>
            {menuItems.map(item => (
              <button
                key={item.type}
                onClick={() => spawnNode(item.type)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  width: '100%', padding: '10px 12px',
                  background: 'none', border: 'none', borderRadius: '8px',
                  color: 'var(--on-surface-variant)', fontFamily: 'Manrope, sans-serif', fontSize: '14px',
                  cursor: 'pointer', textAlign: 'left', transition: 'background 150ms ease',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(250,185,131,0.09)' }}
                onMouseLeave={e => { e.currentTarget.style.background = 'none' }}
              >
                <span style={{ fontSize: '15px', opacity: 0.75 }}>{item.icon}</span>
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Status bar (bottom center) ── */}
      <div style={{
        position: 'absolute',
        bottom: '12px',
        left: '50%',
        transform: 'translateX(-50%)',
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: '10px',
        color: 'var(--outline)',
        letterSpacing: '0.05em',
        textTransform: 'uppercase',
        display: 'flex',
        gap: '24px',
        pointerEvents: 'none',
        zIndex: 20,
      }}>
        <span>{nodeCount} nodes</span>
        <span>Infinite Canvas</span>
      </div>

      {/* ── Zoom controls (bottom right) ── */}
      <div style={{
        position: 'absolute',
        bottom: '32px',
        right: '32px',
        display: 'flex',
        alignItems: 'center',
        gap: '2px',
        padding: '4px 6px',
        background: 'var(--surface-container-high)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderRadius: '8px',
        border: '1px solid rgba(80,68,62,0.3)',
        zIndex: 30,
      }}>
        <button
          onClick={() => zoomOut()}
          style={{
            width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'none', border: 'none', cursor: 'pointer', color: 'var(--outline)', borderRadius: '6px',
            fontSize: '16px', transition: 'color 150ms',
          }}
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--on-surface-variant)' }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--outline)' }}
        >−</button>

        <span style={{
          fontFamily: "'Space Grotesk', sans-serif", fontSize: '11px',
          color: 'var(--outline)', width: '48px', textAlign: 'center', fontWeight: 500,
        }}>{zoomLevel}%</span>

        <button
          onClick={() => zoomIn()}
          style={{
            width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'none', border: 'none', cursor: 'pointer', color: 'var(--outline)', borderRadius: '6px',
            fontSize: '16px', transition: 'color 150ms',
          }}
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--on-surface-variant)' }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--outline)' }}
        >+</button>

        {/* Separator */}
        <div style={{ width: '1px', height: '16px', background: 'rgba(80,68,62,0.3)', margin: '0 4px' }} />

        <button
          onClick={() => fitView({ padding: 0.2 })}
          title="Fit to screen"
          style={{
            width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'none', border: 'none', cursor: 'pointer', color: 'var(--outline)', borderRadius: '6px',
            fontSize: '14px', transition: 'color 150ms',
          }}
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--on-surface-variant)' }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--outline)' }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
          </svg>
        </button>
      </div>

      {/* Global CSS overrides for React Flow */}
      <style>{`
        .react-flow__attribution { display: none !important; }
        .react-flow__node {
          border: none !important;
          background: none !important;
          padding: 0 !important;
          box-shadow: none !important;
          overflow: visible !important;
        }
        .react-flow__node.selected > * {
          box-shadow: none !important;
        }
        .react-flow__node { overflow: visible !important; }
        .react-flow__renderer { pointer-events: all; }
        .react-flow__node { pointer-events: all !important; }
        .react-flow__edge { pointer-events: all !important; }
        .react-flow__handle { pointer-events: all !important; }
        .react-flow__handle:hover { background: #fab983 !important; transform: translateX(-50%) scale(1.4) !important; }
        .react-flow__connection-line { stroke: rgba(250,185,131,0.5) !important; stroke-width: 1.5 !important; }
        .react-flow__selection { background: rgba(250,185,131,0.05) !important; border: 1px dashed rgba(250,185,131,0.3) !important; }
        .react-flow__edge-path {
          stroke: rgba(250,185,131,0.3) !important;
          stroke-width: 1.5px !important;
          stroke-dasharray: 4 4 !important;
        }
        .react-flow__edge.selected .react-flow__edge-path { stroke: rgba(250,185,131,0.7) !important; }
        @keyframes marchingAnts { to { stroke-dashoffset: -16; } }
        .marching-ants { animation: marchingAnts 1.5s linear infinite; }
        .connect-mode .react-flow__handle {
          opacity: 1 !important;
          transform: translateX(-50%) scale(1.4) !important;
          background: #fab983 !important;
        }
      `}</style>
    </div>
  )
}

// ─── Public export — wraps with ReactFlowProvider ────────────────────────────
export function CanvasView() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  )
}
