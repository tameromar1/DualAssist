import React from 'react';

interface AnimatedGlowingSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const AnimatedGlowingSearchBar: React.FC<AnimatedGlowingSearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Search chats',
}) => {
  return (
    <div
      className="agsb-root"
      style={{
        position: 'relative',
        width: '100%',
        height: '42px',
        borderRadius: '10px',
      }}
    >
      {/* Clipping shell for glow layers — overflow hidden here clips the spinners
          without affecting the input's backdrop-filter (they are siblings) */}
      <div
        style={{
          position: 'absolute',
          inset: '-2px',
          borderRadius: '12px',
          overflow: 'hidden',
          zIndex: 0,
          pointerEvents: 'none',
        }}
      >
        <div className="agsb-glow-1" />
        <div className="agsb-glow-2" />
        <div className="agsb-glow-3" />
      </div>

      {/* Input container — sits above the glow */}
      <div
        className="agsb-container"
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          height: '100%',
          borderRadius: '10px',
          background: 'rgba(255, 255, 255, 0.06)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '0 10px',
          boxSizing: 'border-box',
          transition: 'border-color 0.3s, background 0.3s, box-shadow 0.3s',
        }}
      >
        {/* Search icon */}
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          className="agsb-icon"
          style={{
            flexShrink: 0,
            color: 'rgba(255,255,255,0.35)',
            transition: 'color 0.3s',
          }}
        >
          <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2" />
          <path d="m21 21-4.35-4.35" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          style={{
            flex: 1,
            height: '100%',
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: '#fff',
            fontSize: '13px',
            lineHeight: 1,
          }}
        />
      </div>
    </div>
  );
};

export default AnimatedGlowingSearchBar;
