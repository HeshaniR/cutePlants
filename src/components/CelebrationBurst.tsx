import React, { useEffect, useState } from 'react';

interface Props {
  triggerKey: number;
}

const PARTICLES = [
  { left: '8%', delay: '0ms', drift: '28px', color: '#2D7A53', shape: 'leaf' },
  { left: '16%', delay: '80ms', drift: '-22px', color: '#C86D51', shape: 'petal' },
  { left: '24%', delay: '40ms', drift: '36px', color: '#8CD4A9', shape: 'leaf' },
  { left: '32%', delay: '140ms', drift: '-30px', color: '#F59E84', shape: 'sparkle' },
  { left: '40%', delay: '20ms', drift: '18px', color: '#1F5A3D', shape: 'leaf' },
  { left: '48%', delay: '100ms', drift: '-16px', color: '#FDE68A', shape: 'sparkle' },
  { left: '56%', delay: '60ms', drift: '26px', color: '#6EC292', shape: 'leaf' },
  { left: '64%', delay: '160ms', drift: '-28px', color: '#C86D51', shape: 'petal' },
  { left: '72%', delay: '30ms', drift: '22px', color: '#8CD4A9', shape: 'leaf' },
  { left: '80%', delay: '120ms', drift: '-24px', color: '#FDE68A', shape: 'sparkle' },
  { left: '88%', delay: '50ms', drift: '16px', color: '#2D7A53', shape: 'leaf' },
  { left: '93%', delay: '110ms', drift: '-20px', color: '#F59E84', shape: 'petal' },
];

/**
 * Lightweight, CSP-safe botanical leaf & petal celebration burst
 * triggered when recording a plant sale or settling a helper payout.
 */
export const CelebrationBurst: React.FC<Props> = ({ triggerKey }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (triggerKey <= 0) return;
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 1850);
    return () => window.clearTimeout(timer);
  }, [triggerKey]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      data-testid="celebration-burst"
      className="fixed inset-0 z-50 pointer-events-none overflow-hidden"
    >
      {PARTICLES.map((p, idx) => (
        <div
          key={`${triggerKey}_${idx}`}
          className="absolute top-0 animate-cute-petal"
          style={
            {
              left: p.left,
              animationDelay: p.delay,
              '--drift': p.drift,
            } as React.CSSProperties
          }
        >
          {p.shape === 'leaf' ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M12 2 C6 8 5 16 12 22 C19 16 18 8 12 2 Z" fill={p.color} />
            </svg>
          ) : p.shape === 'petal' ? (
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="7" fill={p.color} />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2 L14.5 9.5 L22 12 L14.5 14.5 L12 22 L9.5 14.5 L2 12 L9.5 9.5 Z"
                fill={p.color}
              />
            </svg>
          )}
        </div>
      ))}
    </div>
  );
};
