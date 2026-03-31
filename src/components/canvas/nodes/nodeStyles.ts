import type React from 'react'

export const nodeBase: React.CSSProperties = {
  background: 'var(--surface-container)',
  borderRadius: '12px',
  padding: '16px',
  minWidth: '220px',
  maxWidth: '320px',
  boxShadow: '0 4px 16px rgba(0,0,0,0.18), 0 0 0 1px var(--card-border)',
  cursor: 'default',
  transition: 'box-shadow 300ms cubic-bezier(0.4,0,0.2,1)',
  position: 'relative',
  overflow: 'visible',
}

export const nodeHover: React.CSSProperties = {
  ...nodeBase,
  boxShadow: '0 2px 8px rgba(0,0,0,0.3), 0 0 0 1px rgba(250,185,131,0.25)',
}

export const nodeSelected: React.CSSProperties = {
  ...nodeBase,
  boxShadow: '0 2px 8px rgba(0,0,0,0.3), 0 0 0 2px rgba(250,185,131,0.5)',
}

export const typeBadge: React.CSSProperties = {
  fontFamily: "'Space Grotesk', sans-serif",
  fontSize: '10px',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.05em',
  color: 'var(--outline)',
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
}

export const nodeTitle: React.CSSProperties = {
  fontFamily: 'Newsreader, serif',
  fontSize: '15px',
  fontWeight: 500,
  color: 'var(--on-surface)',
  marginBottom: '8px',
  lineHeight: 1.3,
}

export const nodeBody: React.CSSProperties = {
  fontFamily: 'Manrope, sans-serif',
  fontSize: '13px',
  color: 'var(--on-surface-variant)',
  lineHeight: 1.5,
}
