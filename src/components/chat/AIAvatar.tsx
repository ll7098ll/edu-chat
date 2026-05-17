import type { PersonaType } from "@/lib/prompts";
import { GraduationCap, Search, ClipboardList, Compass, Smile, BookOpen, Building2 } from "lucide-react";

/** Persona → avatar config mapping */
const PERSONA_AVATARS: Record<
  string,
  { emoji: string; bg: string; icon: typeof GraduationCap; label: string }
> = {
  socratic: {
    emoji: "🤔",
    bg: "from-indigo-500 to-violet-600",
    icon: GraduationCap,
    label: "소크라테스 라이트",
  },
  socraticFull: {
    emoji: "🏛️",
    bg: "from-violet-600 to-purple-700",
    icon: Building2,
    label: "소크라테스 봇",
  },
  friendly: {
    emoji: "🤗",
    bg: "from-amber-400 to-orange-500",
    icon: Smile,
    label: "다정한 선생님",
  },
  strict: {
    emoji: "📏",
    bg: "from-slate-500 to-slate-700",
    icon: BookOpen,
    label: "엄격한 튜터",
  },
  research: {
    emoji: "🔍",
    bg: "from-cyan-500 to-blue-600",
    icon: Search,
    label: "조사학습 보조",
  },
  project: {
    emoji: "📋",
    bg: "from-emerald-500 to-teal-600",
    icon: ClipboardList,
    label: "프로젝트 매니저",
  },
  conceptExplorer: {
    emoji: "🧭",
    bg: "from-rose-500 to-pink-600",
    icon: Compass,
    label: "탐구학습 탐험가",
  },
};

const DEFAULT_AVATAR = PERSONA_AVATARS.socratic;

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

/** Export for reuse in other components */
export function getPersonaConfig(persona: string) {
  return PERSONA_AVATARS[persona] ?? DEFAULT_AVATAR;
}
