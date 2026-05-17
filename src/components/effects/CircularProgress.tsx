interface CircularProgressProps {
  /** Progress value 0-100 */
  value: number;
  /** Diameter in pixels */
  size?: number;
  /** Stroke width in pixels */
  strokeWidth?: number;
  /** Show percentage text inside */
  showLabel?: boolean;
  /** Custom color class (oklch string) */
  color?: string;
  /** Optional label below percentage */
  label?: string;
  className?: string;
}

/**
 * Circular progress indicator with smooth CSS transitions.
 * Used for learning goal progress visualization.
 */
export function CircularProgress({
  value,
  size = 48,
  strokeWidth = 4,
  showLabel = true,
  color,
  label,
  className = "",
}: CircularProgressProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference;

  // Dynamic color based on progress
  const progressColor = color ?? (
    value >= 80 ? "oklch(0.65 0.20 155)" :  // green
    value >= 50 ? "oklch(0.78 0.15 85)" :   // amber
    value >= 25 ? "oklch(0.60 0.18 240)" :  // blue
    "oklch(0.62 0.03 270)"                   // muted
  );

  return (
    <div className={`relative inline-flex flex-col items-center ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="transform -rotate-90"
        role="progressbar"
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? `진행률 ${Math.round(value)}%`}
      >
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted/40"
        />
        {/* Progress arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={progressColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700 ease-out"
        />
      </svg>

      {showLabel && (
        <span
          className="absolute inset-0 flex items-center justify-center text-[10px] font-bold"
          style={{ color: progressColor }}
        >
          {Math.round(value)}
        </span>
      )}

      {label && (
        <span className="mt-1 text-[9px] text-muted-foreground truncate max-w-[60px] text-center">
          {label}
        </span>
      )}
    </div>
  );
}
