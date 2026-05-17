import { useEffect, useState, useRef } from "react";

interface CountUpAnimationProps {
  /** Target number to count up to */
  end: number;
  /** Starting number (default 0) */
  start?: number;
  /** Duration in ms */
  duration?: number;
  /** Suffix text (e.g. "명", "%", "개") */
  suffix?: string;
  /** Prefix text (e.g. "약") */
  prefix?: string;
  /** Decimal places */
  decimals?: number;
  className?: string;
}

/**
 * Animated count-up number with intersection observer.
 * Only starts counting when the element enters the viewport.
 */
export function CountUpAnimation({
  end,
  start = 0,
  duration = 1500,
  suffix = "",
  prefix = "",
  decimals = 0,
  className = "",
}: CountUpAnimationProps) {
  const [count, setCount] = useState(start);
  const [hasStarted, setHasStarted] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasStarted) {
          setHasStarted(true);
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasStarted]);

  useEffect(() => {
    if (!hasStarted) return;

    const startTime = performance.now();
    const diff = end - start;

    function tick(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(start + diff * eased);

      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    }

    requestAnimationFrame(tick);
  }, [hasStarted, start, end, duration]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {count.toFixed(decimals)}
      {suffix}
    </span>
  );
}
