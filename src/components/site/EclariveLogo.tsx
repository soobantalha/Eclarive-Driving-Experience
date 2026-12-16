import React, { useId } from 'react';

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
  const uid = useId().replace(/:/g, '');
  const iconSize = size === 'sm' ? 28 : size === 'md' ? 36 : size === 'lg' ? 50 : 66;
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
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <defs>
          <linearGradient id={`ec-bg-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1B202B" />
            <stop offset="100%" stopColor="#080A0F" />
          </linearGradient>
          <linearGradient id={`ec-arc-${uid}`} x1="10" y1="48" x2="54" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6387FF" />
            <stop offset="52%" stopColor="#8CE4EC" />
            <stop offset="100%" stopColor="#D4BC91" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="15" fill={`url(#ec-bg-${uid})`} />
        <rect
          x="1.2"
          y="1.2"
          width="61.6"
          height="61.6"
          rx="13.8"
          stroke={`url(#ec-arc-${uid})`}
          strokeOpacity="0.45"
          strokeWidth="1.4"
        />
        <path
          d="M12 42C21 27 43 27 52 42"
          stroke={`url(#ec-arc-${uid})`}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M19 47C26 37 38 37 45 47"
          stroke="#D4BC91"
          strokeOpacity="0.7"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path d="M32 13L40.5 27L32 23.2L23.5 27L32 13Z" fill={`url(#ec-arc-${uid})`} />
      </svg>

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
              V1.0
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
