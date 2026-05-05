'use client';

import { useState, useEffect, useRef } from 'react';

/**
 * Animates a numeric value from 0 to `target` over `duration` milliseconds.
 *
 * Uses an ease-out cubic easing function: t => 1 - (1 - t)^3
 *
 * Respects `prefers-reduced-motion`: if the user has enabled reduced motion,
 * the hook returns `target` immediately without scheduling any animation frame.
 *
 * Resets and re-animates whenever `target` changes.
 *
 * @param target - The final numeric value to animate to
 * @param duration - Animation duration in milliseconds (default: 600)
 * @returns The current animated value
 */
export function useCountUp(target: number, duration = 600): number {
  const [current, setCurrent] = useState(target);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);

  useEffect(() => {
    // Check reduced-motion preference
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setCurrent(target);
      return;
    }

    // Cancel any in-progress animation
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }

    startTimeRef.current = null;
    const startValue = 0;

    const animate = (timestamp: number) => {
      if (startTimeRef.current === null) {
        startTimeRef.current = timestamp;
      }

      const elapsed = timestamp - startTimeRef.current;
      const progress = Math.min(elapsed / duration, 1);

      // Ease-out cubic: t => 1 - (1 - t)^3
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = startValue + (target - startValue) * eased;

      setCurrent(value);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        setCurrent(target);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [target, duration]);

  return current;
}
