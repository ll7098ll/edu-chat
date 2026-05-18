import type { ReactNode } from "react";

interface BentoGridProps {
  children: ReactNode;
  className?: string;
}

/**
 * Responsive bento grid layout container.
 * Children should use grid-span utilities (col-span-1, col-span-2 etc.)
 */
export function BentoGrid({ children, className = "" }: BentoGridProps) {
  return (
    <div
      className={`
        grid gap-4
        grid-cols-1
        sm:grid-cols-2
        lg:grid-cols-3
        auto-rows-auto
        ${className}
      `}
    >
      {children}
    </div>
  );
}

interface BentoCardProps {
  children: ReactNode;
  /** Span 2 columns on large screens */
  span?: 1 | 2 | 3;
  className?: string;
  onClick?: () => void;
  /** Active state indicator (e.g. for live rooms) */
  isActive?: boolean;
}

/**
 * Individual bento card with hover effects and optional active glow.
 */
export function BentoCard({
  children,
  span = 1,
  className = "",
  onClick,
  isActive = false,
}: BentoCardProps) {
  const spanClass =
    span === 2 ? "sm:col-span-2" : span === 3 ? "sm:col-span-2 lg:col-span-3" : "";

  return (
    <div
      onClick={onClick}
      className={`
        group relative overflow-hidden
        rounded-2xl border border-border/50
        bg-card/80 backdrop-blur-sm
        p-5
        transition-all duration-300
        hover:shadow-xl hover:shadow-primary/5
        ${onClick ? "hover:-translate-y-1" : ""} hover:border-primary/20
        ${onClick ? "cursor-pointer" : ""}
        ${isActive ? "ring-1 ring-primary/30 shadow-lg shadow-primary/10" : ""}
        ${spanClass}
        ${className}
      `}
    >
      {/* Active glow */}
      {isActive && (
        <div
          className="absolute -top-10 -right-10 h-24 w-24 rounded-full opacity-15 pointer-events-none animate-pulse-glow"
          style={{
            background: "radial-gradient(circle, oklch(0.65 0.27 264) 0%, transparent 70%)",
          }}
          aria-hidden
        />
      )}

      {children}
    </div>
  );
}
