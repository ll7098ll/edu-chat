import { getAI as getFirebaseAI, GoogleAIBackend, type AI } from "firebase/ai";
import { app } from "./firebase";
import { GeminiAdapter } from "./ai/geminiAdapter";
import type { AIEngineAdapter } from "./ai/aiAdapter";

/**
 * Singleton Factory — Firebase AI Logic 인스턴스
 *
 * 클라이언트 번들에 Gemini API 키를 노출하지 않고 Firebase AI Logic 백엔드를 통해 호출합니다.
 */
let _aiInstance: AI | null = null;
let _adapterInstance: AIEngineAdapter | null = null;

export function getAI(): AI {
  if (!_aiInstance) {
    _aiInstance = getFirebaseAI(app, { backend: new GoogleAIBackend() });
  }
  return _aiInstance;
}

export function getAIAdapter(): AIEngineAdapter {
  if (!_adapterInstance) {
    _adapterInstance = new GeminiAdapter();
  }
  return _adapterInstance;
}

/** 테스트 등 특수 상황에서 인스턴스를 초기화할 때 사용 */
export function resetAI(): void {
  _aiInstance = null;
  _adapterInstance = null;
}

/** 현재 Gemini 모델 이름 상수 (환경 변수로 오버라이드 가능) */
export const GEMINI_MODEL = import.meta.env.VITE_GEMINI_MODEL || "gemini-3.5-flash-lite";

/** 기본 생성 설정 */
export const DEFAULT_GENERATE_CONFIG = {
  temperature: 0.7,
  maxOutputTokens: 300,
} as const;

