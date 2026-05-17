import { useCallback, useEffect, useRef } from "react";
import confetti from "canvas-confetti";

interface ConfettiEffectProps {
  /** Trigger the confetti burst */
  trigger: boolean;
  /** Called when animation completes */
  onComplete?: () => void;
}

/**
 * Fires a canvas-confetti burst when `trigger` flips to true.
 * Great for goal-completion celebrations.
 */
export function ConfettiEffect({ trigger, onComplete }: ConfettiEffectProps) {
  const hasFired = useRef(false);

  const fire = useCallback(() => {
    // Dual-burst from both sides for a richer effect
    const defaults = {
      spread: 60,
      ticks: 100,
      gravity: 1.2,
      decay: 0.94,
      startVelocity: 30,
      colors: [
        "#6366f1", // indigo
        "#8b5cf6", // violet
        "#06b6d4", // cyan
        "#10b981", // emerald
        "#f59e0b", // amber
        "#ec4899", // pink
      ],
    };

    confetti({
      ...defaults,
      particleCount: 40,
      origin: { x: 0.3, y: 0.6 },
      angle: 60,
    });

    confetti({
      ...defaults,
      particleCount: 40,
      origin: { x: 0.7, y: 0.6 },
      angle: 120,
    });

    // Center starburst
    setTimeout(() => {
      confetti({
        ...defaults,
        particleCount: 60,
        spread: 100,
        origin: { x: 0.5, y: 0.5 },
        startVelocity: 40,
      });
    }, 200);

    setTimeout(() => onComplete?.(), 2500);
  }, [onComplete]);

  useEffect(() => {
    if (trigger && !hasFired.current) {
      hasFired.current = true;
      fire();
    }
    if (!trigger) {
      hasFired.current = false;
    }
  }, [trigger, fire]);

  return null; // Confetti renders to its own canvas overlay
}
