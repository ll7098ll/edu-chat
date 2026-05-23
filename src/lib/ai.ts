import { GoogleGenAI } from "@google/genai";
import { GeminiAdapter } from "./ai/geminiAdapter";
import type { AIEngineAdapter } from "./ai/aiAdapter";

/**
 * Singleton Factory — GoogleGenAI 인스턴스
 *
 * sendMessage()가 호출될 때마다 새 인스턴스를 생성하는 문제를 방지합니다.
 * 앱 전체에서 단 하나의 GoogleGenAI 인스턴스를 공유합니다.
 */
let _aiInstance: GoogleGenAI | null = null;
let _adapterInstance: AIEngineAdapter | null = null;

export function getAI(): GoogleGenAI {
  if (!_aiInstance) {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error(
        "[EduChat] Gemini API 키가 설정되지 않았습니다. .env 파일에 VITE_GEMINI_API_KEY를 확인하세요."
      );
    }
    _aiInstance = new GoogleGenAI({ apiKey });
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

/** 현재 Gemini 모델 이름 상수 (한 곳에서 관리) */
export const GEMINI_MODEL = "gemini-3.1-flash-lite" as const;

/** 기본 생성 설정 */
export const DEFAULT_GENERATE_CONFIG = {
  temperature: 0.7,
  maxOutputTokens: 300,
  thinkingConfig: {
    thinkingBudget: 0,
  },
} as const;

