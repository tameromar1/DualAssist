import React from 'react';

interface GlowButtonProps {
  children: React.ReactNode;
  variant?: 'purple' | 'green' | 'teal' | 'subtle' | 'red' | 'primary';
  className?: string;
  style?: React.CSSProperties;
  /** border-radius to match the wrapped button. Default '8px'. Use '50%' for circles, '9999px' for pills. */
  borderRadius?: string;
  /** Force glow visible without hover — for state-based effects (correct/wrong quiz, always-on buttons) */
  forceShow?: boolean;
}

const GlowButton: React.FC<GlowButtonProps> = ({
  children,
  variant = 'purple',
  className,
  style,
  borderRadius = '8px',
  forceShow = false,
}) => {
  // The clip shell needs +2px radius to be slightly larger than the button
  const clipRadius =
    borderRadius === '50%' ? '50%' : `calc(${borderRadius} + 2px)`;

  return (
    <div
      className={`glow-btn-root glow-btn-${variant}${forceShow ? ' glow-btn-force' : ''}${className ? ` ${className}` : ''}`}
      style={{ borderRadius, ...style }}
    >
      {/* Overflow-hidden clip shell — contains spinning gradient layers */}
      <div className="glow-btn-clip" style={{ borderRadius: clipRadius }}>
        <div className="glow-btn-layer glow-btn-layer-1" />
        <div className="glow-btn-layer glow-btn-layer-2" />
      </div>

      {/* Content — z-index 1 above the glow */}
      <div className="glow-btn-content">
        {children}
      </div>
    </div>
  );
};

export default GlowButton;
