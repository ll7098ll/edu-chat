import type { PersonaType } from "@/lib/prompts";
import { PERSONA_AVATARS, DEFAULT_AVATAR } from "./personaConfig";

interface AIAvatarProps {
  persona?: PersonaType | string;
  size?: "sm" | "md" | "lg";
  /** Show thinking animation */
  isThinking?: boolean;
  className?: string;
}

const sizeMap = {
  sm: "h-7 w-7",
  md: "h-9 w-9",
  lg: "h-12 w-12",
};

const iconSizeMap = {
  sm: "h-3.5 w-3.5",
  md: "h-4.5 w-4.5",
  lg: "h-6 w-6",
};

/**
 * AI Tutor avatar with persona-specific styling.
 * Displays a gradient icon with optional thinking pulse.
 */
export function AIAvatar({
  persona = "socratic",
  size = "md",
  isThinking = false,
  className = "",
}: AIAvatarProps) {
  const config = PERSONA_AVATARS[persona] ?? DEFAULT_AVATAR;
  const Icon = config.icon;

  return (
    <div
      className={`
        relative shrink-0 rounded-xl bg-gradient-to-br ${config.bg}
        flex items-center justify-center shadow-lg
        ${sizeMap[size]}
        ${isThinking ? "animate-pulse-glow" : ""}
        ${className}
      `}
      title={config.label}
      role="img"
      aria-label={`AI 튜터: ${config.label}`}
    >
      <Icon className={`text-white ${iconSizeMap[size]}`} />

      {/* Thinking ripple indicator */}
      {isThinking && (
        <span className="absolute inset-0 rounded-xl animate-glow-ring" aria-hidden />
      )}
    </div>
  );
}
