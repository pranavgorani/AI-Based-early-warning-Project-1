import React from 'react';

interface TerravionLogoProps {
  size?: number;
  showText?: boolean;
  subtitle?: string;
  className?: string;
}

/**
 * Original minimal geometric SVG emblem for TERRAVION AI:
 * Combines protective shield contour, layered Himalayan mountain peaks,
 * topographic elevation contour lines, telemetry signal waves, and AI node.
 */
export const TerravionLogo: React.FC<TerravionLogoProps> = ({
  size = 40,
  showText = true,
  subtitle = 'Geospatial AI & Disaster Intelligence',
  className = ''
}) => {
  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="TERRAVION AI Geometric Logo"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="terravionShieldBg" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#EFF6FF" />
            <stop offset="100%" stopColor="#E0F2FE" />
          </linearGradient>
          <linearGradient id="terravionAccent" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#089DAD" />
          </linearGradient>
        </defs>

        {/* Protective Shield Geometry */}
        <path
          d="M32 4L54 12.5V30.5C54 44.8 44.4 55.2 32 60C19.6 55.2 10 44.8 10 30.5V12.5L32 4Z"
          fill="url(#terravionShieldBg)"
          stroke="url(#terravionAccent)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Topographic Contour Lines */}
        <path
          d="M15 39.5C21.5 35.5 27.5 36.2 32 39C36.8 41.8 43 41.2 49 37.5"
          stroke="#089DAD"
          strokeWidth="1.5"
          strokeOpacity="0.45"
          strokeLinecap="round"
        />
        <path
          d="M17.5 45.5C23 42.5 28 43.2 32 45.2C36.2 47.2 41.5 46.8 46.5 44"
          stroke="#2563EB"
          strokeWidth="1.4"
          strokeOpacity="0.35"
          strokeLinecap="round"
        />

        {/* Mountain Peaks Silhouette */}
        <path
          d="M15.5 36.5L26.5 20.5L34 31L40.5 22.5L48.5 36.5H15.5Z"
          fill="#FFFFFF"
          stroke="#14243A"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Ridge Crest Highlight */}
        <path
          d="M26.5 20.5L29.5 29.5L34 31"
          stroke="#2563EB"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Signal Waves & AI Neural Node */}
        <circle cx="32" cy="14" r="2.6" fill="#089DAD" />
        <path
          d="M25.5 13.5C27.2 11.2 29.5 10 32 10C34.5 10 36.8 11.2 38.5 13.5"
          stroke="#2563EB"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M22.2 11.5C24.8 8.3 28.2 6.8 32 6.8C35.8 6.8 39.2 8.3 41.8 11.5"
          stroke="#089DAD"
          strokeWidth="1.3"
          strokeOpacity="0.65"
          strokeLinecap="round"
        />
        {/* Neural Connector Lines */}
        <line x1="32" y1="16.6" x2="26.5" y2="20.5" stroke="#089DAD" strokeWidth="1.2" strokeDasharray="1.5 1.5" />
        <line x1="32" y1="16.6" x2="40.5" y2="22.5" stroke="#089DAD" strokeWidth="1.2" strokeDasharray="1.5 1.5" />
      </svg>

      {showText && (
        <div className="leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="font-['Space_Grotesk'] font-bold tracking-tight text-[#14243A] text-base sm:text-lg">
              TERRAVION
            </span>
            <span className="text-[10px] font-bold tracking-wider px-1.5 py-0.5 rounded-md bg-[#2563EB] text-white font-['JetBrains_Mono']">
              AI
            </span>
          </div>
          {subtitle && (
            <p className="text-[11px] text-[#64748B] font-medium truncate max-w-[240px]">
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
