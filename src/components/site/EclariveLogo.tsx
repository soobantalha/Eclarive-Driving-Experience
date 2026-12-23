import React from 'react';

interface EclariveLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showVersion?: boolean;
  showTagline?: boolean;
  taglineText?: string;
}

export const EclariveLogo: React.FC<EclariveLogoProps> = ({
  size = 'md',
  showVersion = false,
  showTagline = false,
  taglineText = 'BEYOND EVERY HORIZON.',
}) => {
  const iconHeight = size === 'sm' ? 28 : size === 'md' ? 38 : size === 'lg' ? 54 : 76;
  const fontSize =
    size === 'sm'
      ? 17
      : size === 'md'
        ? 21
        : size === 'lg'
          ? 'clamp(28px, 4.6vw, 42px)'
          : 'clamp(36px, 6.4vw, 62px)';

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: size === 'sm' ? 10 : 14 }}>
      <img
        src="/eclarive-logo.png"
        alt="ÉCLARIVE Crest"
        style={{
          height: iconHeight,
          width: 'auto',
          flexShrink: 0,
          objectFit: 'contain',
          filter: 'drop-shadow(0 4px 16px rgba(212, 188, 145, 0.28)) drop-shadow(0 0 8px rgba(140, 228, 236, 0.16))',
          userSelect: 'none',
          pointerEvents: 'none',
        }}
      />

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span
            className="font-display ec-champagne-text"
            style={{
              fontSize,
              fontWeight: 700,
              letterSpacing: size === 'xl' ? '0.2em' : '0.16em',
              lineHeight: 1,
            }}
          >
            ÉCLARIVE
          </span>
          {showVersion && (
            <span
              className="font-display"
              style={{
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: '0.16em',
                padding: '3px 9px',
                borderRadius: 999,
                background: 'rgba(212, 188, 145, 0.12)',
                border: '1px solid rgba(212, 188, 145, 0.38)',
                color: '#D4BC91',
              }}
            >
              V1.1
            </span>
          )}
        </div>
        {showTagline && (
          <span
            className="font-ui"
            style={{
              fontSize: size === 'xl' ? 12.5 : 10.5,
              fontWeight: 600,
              letterSpacing: '0.28em',
              color: '#AEB7C5',
              marginTop: 5,
            }}
          >
            {taglineText}
          </span>
        )}
      </div>
    </div>
  );
};
