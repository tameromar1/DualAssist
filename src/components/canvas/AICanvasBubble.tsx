import { useEffect, useRef, useState } from 'react';
import { useReactFlow, type Node } from '@xyflow/react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCanvasStore } from '../../store/canvasStore';
import { toast } from '../../store/toastStore';
import type { CanvasNodeType } from '../../types';

interface AICanvasBubbleProps {
  selectedNodeId: string | null;
  nodes: Node[];
  onAddEdge: (sourceId: string, targetId: string, label?: string) => void;
  onAddNode: (type: CanvasNodeType, title: string, content: string, nearNodeId: string) => void;
}

export default function AICanvasBubble({ selectedNodeId, nodes, onAddEdge, onAddNode }: AICanvasBubbleProps) {
  const { aiSuggestion, isAILoading, fetchAISuggestion, clearAISuggestion } = useCanvasStore();
  const reactFlow = useReactFlow();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [bubblePos, setBubblePos] = useState({ x: 0, y: 0 });
  const lastTriggeredRef = useRef<string | null>(null);

  const selectedNode = selectedNodeId ? nodes.find((n) => n.id === selectedNodeId) : null;

  // 800ms idle trigger
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    clearAISuggestion();
    lastTriggeredRef.current = null;

    if (!selectedNodeId || !selectedNode) return;

    timerRef.current = setTimeout(() => {
      if (lastTriggeredRef.current === selectedNodeId) return;
      lastTriggeredRef.current = selectedNodeId;

      const nodeData = selectedNode.data as Record<string, unknown>;
      const title = (nodeData.title as string) ?? '';
      const content = (nodeData.content as string) ?? '';
      const existingNodes = nodes
        .filter((n) => n.id !== selectedNodeId)
        .map((n) => ({
          title: (n.data as Record<string, unknown>).title as string ?? '',
          type: n.type ?? 'concept',
        }));

      void fetchAISuggestion(title, content, existingNodes);
    }, 800);

    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [selectedNodeId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Update bubble position on selection change
  useEffect(() => {
    if (!selectedNodeId) return;
    const node = reactFlow.getNode(selectedNodeId);
    if (!node) return;

    const viewport = reactFlow.getViewport();
    const nodeWidth = (node.measured?.width ?? 260);
    const x = node.position.x * viewport.zoom + viewport.x + nodeWidth * viewport.zoom + 20;
    const y = node.position.y * viewport.zoom + viewport.y;
    setBubblePos({ x, y });
  }, [selectedNodeId, reactFlow, aiSuggestion, isAILoading]);

  const handleConnect = () => {
    if (!aiSuggestion?.relatedNodeTitle || !selectedNodeId) return;
    const target = nodes.find((n) =>
      ((n.data as Record<string, unknown>).title as string ?? '').toLowerCase() ===
      aiSuggestion.relatedNodeTitle!.toLowerCase()
    );
    if (!target) {
      toast.warning('Related node not found on canvas');
      return;
    }
    onAddEdge(selectedNodeId, target.id, aiSuggestion.suggestion.slice(0, 40));
    toast.success('Connection added');
    clearAISuggestion();
  };

  const handleCreateNode = () => {
    if (!aiSuggestion?.newNodeSuggestion || !selectedNodeId) return;
    const { title, content, type } = aiSuggestion.newNodeSuggestion;
    onAddNode(type, title, content, selectedNodeId);
    toast.success('Node created');
    clearAISuggestion();
  };

  const show = (isAILoading || aiSuggestion) && selectedNode;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 8 }}
          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
          style={{
            position: 'absolute',
            left: bubblePos.x,
            top: bubblePos.y,
            width: '280px',
            borderRadius: '16px',
            padding: '16px',
            zIndex: 1000,
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            background: 'rgba(28, 27, 25, 0.85)',
            border: '1px solid rgba(250,185,131,0.2)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{
                fontSize: '10px',
                fontFamily: 'Space Grotesk, sans-serif',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: '#fab983',
                fontWeight: 600,
              }}>Atelier AI</span>
              <span style={{
                fontSize: '9px',
                padding: '2px 6px',
                borderRadius: '4px',
                background: 'rgba(250,185,131,0.1)',
                color: '#9d8e86',
                fontFamily: 'Space Grotesk, sans-serif',
              }}>claude-haiku</span>
            </div>
            <button
              onClick={clearAISuggestion}
              style={{
                background: 'none', border: 'none', color: '#9d8e86',
                cursor: 'pointer', padding: '2px', display: 'flex',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>close</span>
            </button>
          </div>

          {/* Body */}
          {isAILoading ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 0' }}>
              <div style={{
                width: '14px', height: '14px',
                border: '2px solid #fab983', borderTopColor: 'transparent',
                borderRadius: '50%', animation: 'spin 1s linear infinite',
              }} />
              <span style={{ fontSize: '13px', color: '#9d8e86', fontStyle: 'italic' }}>Thinking...</span>
            </div>
          ) : aiSuggestion ? (
            <>
              <p style={{
                fontFamily: 'Newsreader, serif',
                fontStyle: 'italic',
                fontSize: '14px',
                color: '#d6c3b6',
                lineHeight: 1.6,
                margin: '0 0 14px',
              }}>
                &ldquo;{aiSuggestion.suggestion}&rdquo;
              </p>

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {aiSuggestion.relatedNodeTitle && (
                  <button
                    onClick={handleConnect}
                    style={{
                      padding: '5px 10px', borderRadius: '8px',
                      border: '1px solid rgba(250,185,131,0.25)',
                      background: 'none', color: '#fab983',
                      fontSize: '11px', cursor: 'pointer',
                      transition: 'all 200ms',
                      display: 'flex', alignItems: 'center', gap: '4px',
                      fontFamily: 'Manrope, sans-serif',
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(250,185,131,0.08)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'none'; }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>link</span>
                    Add Connection
                  </button>
                )}
                {aiSuggestion.newNodeSuggestion && (
                  <button
                    onClick={handleCreateNode}
                    style={{
                      padding: '5px 10px', borderRadius: '8px',
                      border: '1px solid rgba(250,185,131,0.25)',
                      background: 'none', color: '#fab983',
                      fontSize: '11px', cursor: 'pointer',
                      transition: 'all 200ms',
                      display: 'flex', alignItems: 'center', gap: '4px',
                      fontFamily: 'Manrope, sans-serif',
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(250,185,131,0.08)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'none'; }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>add_circle</span>
                    Create Node
                  </button>
                )}
                <button
                  onClick={clearAISuggestion}
                  style={{
                    padding: '5px 10px', borderRadius: '8px',
                    border: 'none', background: 'none',
                    color: '#9d8e86', fontSize: '11px', cursor: 'pointer',
                    fontFamily: 'Manrope, sans-serif',
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = '#e5e2e0'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = '#9d8e86'; }}
                >
                  Dismiss
                </button>
              </div>
            </>
          ) : null}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
