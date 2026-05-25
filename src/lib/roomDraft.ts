import type { LearningGoal } from "@/types";
import type { PersonaType } from "@/lib/prompts";

/**
 * Memento 패턴 — CreateRoom 폼 상태 임시저장
 *
 * - Originator : CreateRoom 컴포넌트 (상태 소유자)
 * - Memento    : RoomDraftMemento (저장될 스냅샷)
 * - Caretaker  : RoomDraftCaretaker (저장/복구 책임)
 *
 * 새로고침 또는 실수로 뒤로가기 했을 때 입력 내용을 복구합니다.
 */

// ─── Memento (스냅샷 타입) ────────────────────────────────────────────────────
export interface RoomDraftMemento {
  step: number;
  title: string;
  subject: string;
  gradeLevel: string;
  schoolLevel: string;
  goalText: string;
  lessonFlow: string;
  goals: LearningGoal[];
  bannedWordsInput: string;
  timerMinutes: number | null;
  allowHints: boolean;
  maxStudents: number;
  persona: PersonaType;
  customPrompt: string;
  themeColor?: string;
  savedAt: number; // Unix timestamp — 너무 오래된 초안은 무시
}

const DRAFT_KEY = "edu-chat:room-draft";
const DRAFT_TTL_MS = 1000 * 60 * 60 * 24; // 24시간

// ─── Caretaker ────────────────────────────────────────────────────────────────
export const RoomDraftCaretaker = {
  /** 현재 폼 상태를 localStorage에 저장 */
  save(state: Omit<RoomDraftMemento, "savedAt">): void {
    try {
      const memento: RoomDraftMemento = { ...state, savedAt: Date.now() };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(memento));
    } catch {
      // localStorage 쓰기 실패(용량 초과 등)는 조용히 무시
    }
  },

  /** 저장된 초안을 복구. 없거나 만료됐으면 null 반환 */
  restore(): RoomDraftMemento | null {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return null;

      const memento: RoomDraftMemento = JSON.parse(raw);

      // 24시간 이상 지난 초안은 무효화
      if (Date.now() - memento.savedAt > DRAFT_TTL_MS) {
        this.clear();
        return null;
      }

      return memento;
    } catch {
      return null;
    }
  },

  /** 수업 생성 완료 후 초안 삭제 */
  clear(): void {
    localStorage.removeItem(DRAFT_KEY);
  },

  /** 저장된 초안이 있는지 여부만 확인 */
  hasDraft(): boolean {
    return this.restore() !== null;
  },
};
