import React from 'react';

export type MascotMood = 'happy' | 'celebrate' | 'watered' | 'sleepy';

interface Props {
  mood?: MascotMood;
  size?: number;
  interactive?: boolean;
  onClick?: () => void;
  className?: string;
}

/**
 * "Pip" — CutePlants' interactive smiling potted plant mascot & logo.
 * Pure SVG + CSS keyframes (zero external assets, strict-CSP safe).
 */
export const CuteLogo: React.FC<Props> = ({
  mood = 'happy',
  size = 42,
  interactive = false,
  onClick,
  className = '',
}) => {
  const svg = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`select-none ${mood === 'celebrate' ? 'animate-cute-bounce' : ''} ${
        mood === 'watered' ? 'animate-cute-wiggle' : ''
      }`}
    >
      {/* Soft rounded botanical badge background */}
      <rect width="120" height="120" rx="28" fill="#1F5A3D" />
      <circle cx="92" cy="28" r="16" fill="#2D7A53" opacity="0.55" />

      {/* Sparkles when celebrating or watered */}
      {(mood === 'celebrate' || mood === 'watered') && (
        <g className="animate-cute-twinkle">
          <path d="M24 26 L26.5 32 L32.5 34.5 L26.5 37 L24 43 L21.5 37 L15.5 34.5 L21.5 32 Z" fill="#FDE68A" />
          <circle cx="96" cy="46" r="3.5" fill="#FDE68A" />
          <circle cx="88" cy="22" r="2.5" fill="#FCA5A5" />
        </g>
      )}

      {/* Swaying leaves group */}
      <g className="cute-sway origin-[60px_68px]">
        {/* Left leaf */}
        <path
          d="M60 68 C52 47 34 38 28 46 C22 54 40 66 57 68 Z"
          fill="#8CD4A9"
        />
        {/* Right leaf */}
        <path
          d="M60 68 C68 47 86 38 92 46 C98 54 80 66 63 68 Z"
          fill="#6EC292"
        />
        {/* Center tall sprout */}
        <path
          d="M60 68 C51 44 52 24 60 18 C68 24 69 44 60 68 Z"
          fill="#DDF3E6"
        />
        {/* Tiny cute flower bloom on top */}
        <g transform="translate(60, 22)">
          <circle cx="-4" cy="-2" r="3.5" fill="#F59E84" />
          <circle cx="4" cy="-2" r="3.5" fill="#F59E84" />
          <circle cx="0" cy="-6" r="3.5" fill="#F9B49D" />
          <circle cx="0" cy="-1.5" r="2.6" fill="#FDE68A" />
        </g>
      </g>

      {/* Terracotta pot rim */}
      <rect x="29" y="64" width="62" height="11" rx="5.5" fill="#DC8368" />

      {/* Terracotta pot body */}
      <path
        d="M34 74 H86 L79 103 C78.2 106.5 75.5 108 72 108 H48 C44.5 108 41.8 106.5 41 103 L34 74 Z"
        fill="#C86D51"
      />

      {/* Rosy cheeks */}
      <ellipse cx="45" cy="91" rx="4.5" ry="2.6" fill="#F4A28C" opacity="0.8" />
      <ellipse cx="75" cy="91" rx="4.5" ry="2.6" fill="#F4A28C" opacity="0.8" />

      {/* Cute expressive face based on mood */}
      {mood === 'sleepy' ? (
        <g stroke="#2C1A14" strokeWidth="2.6" strokeLinecap="round">
          <path d="M46 86 Q50 89 54 86" />
          <path d="M66 86 Q70 89 74 86" />
          <path d="M56 93 Q60 95.5 64 93" />
        </g>
      ) : mood === 'watered' ? (
        <g>
          {/* Happy wink */}
          <path d="M46 86 Q50 82 54 86" stroke="#2C1A14" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="70" cy="85.5" r="3" fill="#2C1A14" />
          <circle cx="71" cy="84.5" r="1" fill="#FFFFFF" />
          <path d="M54 91.5 Q60 98 66 91.5" stroke="#2C1A14" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </g>
      ) : mood === 'celebrate' ? (
        <g>
          {/* Joyful curved eyes + big open smile */}
          <path d="M46 86 Q50 81 54 86" stroke="#2C1A14" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M66 86 Q70 81 74 86" stroke="#2C1A14" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M53 91 Q60 99 67 91 Z" fill="#2C1A14" />
          <path d="M56 95 Q60 97.5 64 95" stroke="#F4A28C" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          {/* Default cute bright eyes + smile */}
          <circle cx="50" cy="85.5" r="3" fill="#2C1A14" />
          <circle cx="51" cy="84.4" r="1.1" fill="#FFFFFF" />
          <circle cx="70" cy="85.5" r="3" fill="#2C1A14" />
          <circle cx="71" cy="84.4" r="1.1" fill="#FFFFFF" />
          <path d="M55 92 Q60 96.5 65 92" stroke="#2C1A14" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </g>
      )}
    </svg>
  );

  if (interactive && onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="Tap Pip the CutePlants mascot"
        className={`rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2D7A53] active:scale-90 transition-transform cursor-pointer ${className}`}
      >
        {svg}
      </button>
    );
  }

  return <div className={className}>{svg}</div>;
};
