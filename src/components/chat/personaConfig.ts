import { GraduationCap, Search, ClipboardList, Compass, Smile, BookOpen, Building2 } from "lucide-react";

/** Persona → avatar config mapping */
export const PERSONA_AVATARS: Record<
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

export const DEFAULT_AVATAR = PERSONA_AVATARS.socratic;

export function getPersonaConfig(persona: string) {
  return PERSONA_AVATARS[persona] ?? DEFAULT_AVATAR;
}
