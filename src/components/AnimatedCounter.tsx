import React, { useEffect, useRef, useState } from 'react';

interface Props {
  value: number;
  formatter: (n: number) => string;
  durationMs?: number;
  className?: string;
}

/**
 * Smoothly animates numeric transitions (profit, sales, milestones) using requestAnimationFrame.
 * Automatically renders immediately when prefers-reduced-motion is enabled.
 */
export const AnimatedCounter: React.FC<Props> = ({
  value,
  formatter,
  durationMs = 450,
  className = '',
}) => {
  const [displayValue, setDisplayValue] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const from = prevRef.current;
    const to = value;
    prevRef.current = to;

    if (from === to) {
      setDisplayValue(to);
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion || durationMs <= 0) {
      setDisplayValue(to);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = from + (to - from) * eased;
      setDisplayValue(progress >= 1 ? to : Math.round(current));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs]);

  return <span className={className}>{formatter(displayValue)}</span>;
};
