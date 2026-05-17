import { useRef, type ReactNode } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

interface AuroraBackgroundProps {
  children: ReactNode;
  className?: string;
  /** Enable parallax scroll effect */
  parallax?: boolean;
}

/**
 * Aurora gradient animated background.
 * Wraps children with a layered, slowly-moving gradient backdrop.
 */
export function AuroraBackground({
  children,
  className = "",
  parallax = false,
}: AuroraBackgroundProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      {/* Aurora layer 1 — large violet blob */}
      <motion.div
        className="pointer-events-none absolute -top-1/3 -right-1/4 h-[600px] w-[600px] rounded-full opacity-30 animate-aurora"
        style={{
          background:
            "radial-gradient(circle, oklch(0.60 0.27 264 / 40%) 0%, transparent 70%)",
          backgroundSize: "300% 300%",
          y: parallax ? y : 0,
        }}
        aria-hidden
      />

      {/* Aurora layer 2 — cyan-teal blob */}
      <motion.div
        className="pointer-events-none absolute top-1/3 -left-1/4 h-[500px] w-[500px] rounded-full opacity-25 animate-aurora"
        style={{
          background:
            "radial-gradient(circle, oklch(0.65 0.20 220 / 35%) 0%, transparent 70%)",
          backgroundSize: "300% 300%",
          animationDelay: "-3s",
          y: parallax ? y : 0,
        }}
        aria-hidden
      />

      {/* Aurora layer 3 — rose accent blob */}
      <motion.div
        className="pointer-events-none absolute bottom-0 right-1/4 h-[400px] w-[400px] rounded-full opacity-20 animate-aurora"
        style={{
          background:
            "radial-gradient(circle, oklch(0.65 0.22 310 / 30%) 0%, transparent 70%)",
          backgroundSize: "300% 300%",
          animationDelay: "-5s",
          y: parallax ? y : 0,
        }}
        aria-hidden
      />

      {/* Noise texture overlay for depth */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.015]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        }}
        aria-hidden
      />

      {/* Content */}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
