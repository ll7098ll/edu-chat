import type { Timestamp } from "firebase/firestore";

// ─── Learning Goal ───
export interface LearningGoal {
  id: string;
  text: string;
  description?: string;
}

// ─── Room ───
export interface Room {
  id: string;
  roomCode: string;
  title: string;
  subject: string;
  gradeLevel: string;
  teacherId: string;
  teacherName: string;
  learningGoals: LearningGoal[];
  bannedWords: string[];
  systemPrompt: string;
  customPrompt?: string;
  persona: "socratic" | "friendly" | "strict" | "research" | "project" | "conceptExplorer" | "socraticFull";
  status: "active" | "paused" | "ended";
  isGlobalFrozen?: boolean;
  themeColor?: "indigo" | "violet" | "emerald" | "rose";
  settings: {
    timerMinutes: number | null;
    allowHints: boolean;
    maxStudents: number;
  };
  stats: {
    totalStudents: number;
    totalMessages: number;
    activeStudents: number;
  };
  createdAt: Timestamp;
  endedAt: Timestamp | null;
}

// ─── Student ───
export type SentimentLevel = "positive" | "neutral" | "confused" | "frustrated";

export interface PraiseBadge {
  badgeId: string;
  label: string;
  emoji: string;
  sentAt: number;
}

export interface Student {
  id: string;
  nickname: string;
  joinedAt: Timestamp;
  lastActiveAt: Timestamp;
  isOnline: boolean;
  needsHelp: boolean;
  isFrozen?: boolean;
  flagged: boolean;
  sentiment?: SentimentLevel;
  goalProgress: Record<string, number>;
  stats: {
    messageCount: number;
    hintCount: number;
  };
  quizAnswer?: string;
  quizAnsweredFor?: string;
  quizSubmittedAt?: Timestamp;
  praiseBadge?: PraiseBadge;
}

// ─── Message ───
export interface Message {
  id: string;
  studentId: string;
  role: "student" | "assistant" | "system" | "teacher";
  type?: "quiz" | "system" | "chat" | string;
  content: string;
  imageUrl?: string;
  timestamp: Timestamp;
  flaggedWord?: string;
  isHint?: boolean;
  metadata?: {
    tokensUsed?: number;
    goalRelevance?: string[];
    needsHelpDetected?: boolean;
  };
  reaction?: "understood" | "confused";
}



// ─── Student Session Summary (AI 자동 요약) ───
export interface StudentSessionSummary {
  studentId: string;
  nickname: string;
  mainQuestions: string;
  weakPoints: string;
  achievedGoals: string;
  overallAssessment: string;
}

// ─── Auth State ───
export type UserRole = "teacher" | "student" | "none";

export interface AuthState {
  user: {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
  } | null;
  role: UserRole;
  isLoading: boolean;
}
