import { getAI, GEMINI_MODEL } from "@/lib/ai";
import type { LearningGoal, Message } from "@/types";

/**
 * 학습 목표 달성도 평가기 (Goal Evaluator)
 *
 * AI 응답 후 대화 내역을 기반으로 각 학습 목표별 달성도(0~100)를 평가합니다.
 * 별도의 non-streaming Gemini 호출을 사용하여 메인 대화 흐름에 영향을 주지 않습니다.
 */

const EVALUATION_PROMPT = `당신은 교육 평가 전문가입니다. 학생과 AI 튜터 간의 대화를 분석하여 각 학습 목표의 달성도를 평가해야 합니다.

【평가 기준】
- 0~20%: 해당 목표에 대한 대화가 거의 없거나, 학생이 아직 기초 개념도 파악하지 못함
- 21~40%: 학생이 관련 질문을 시작했지만, 핵심 개념을 정확히 이해하지 못한 상태
- 41~60%: 학생이 핵심 개념의 일부를 이해하고 있으나, 완전하지 않음
- 61~80%: 학생이 핵심 개념을 대부분 이해하고, 자신의 말로 설명할 수 있음
- 81~100%: 학생이 개념을 완전히 이해하고, 응용/적용까지 가능한 상태

【응답 형식】
반드시 JSON 형식으로만 응답하세요. 다른 텍스트는 포함하지 마세요.
각 학습 목표 ID를 키로, 달성도(0~100 정수)를 값으로 하는 객체를 반환하세요.

예시:
{"goal_1": 45, "goal_2": 70, "goal_3": 20}`;

/**
 * 대화 내역을 기반으로 학습 목표별 달성도를 평가합니다.
 * 
 * @returns Record<goalId, progress(0-100)> 또는 실패 시 null
 */
export async function evaluateGoalProgress(
  messages: Message[],
  learningGoals: LearningGoal[]
): Promise<Record<string, number> | null> {
  // 최소 대화가 있어야 평가 가능 (학생 메시지 2개 이상)
  const studentMsgCount = messages.filter((m) => m.role === "student").length;
  if (studentMsgCount < 2 || learningGoals.length === 0) return null;

  // 최근 대화만 추출하여 토큰 절약 (최대 20개 메시지)
  const recentMessages = messages.slice(-20);

  const goalsText = learningGoals
    .map((g) => `- ID: "${g.id}" | 목표: "${g.text}"${g.description ? ` | 설명: "${g.description}"` : ""}`)
    .join("\n");

  const conversationText = recentMessages
    .filter((m) => m.role !== "system")
    .map((m) => `[${m.role === "student" ? "학생" : "AI"}]: ${m.content.slice(0, 300)}`)
    .join("\n");

  const userPrompt = `【학습 목표 목록】
${goalsText}

【대화 내역】
${conversationText}

위 대화를 분석하여 각 학습 목표별 달성도를 JSON으로 평가하세요.`;

  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      config: {
        responseMimeType: "application/json",
      },
      contents: [
        {
          role: "user",
          parts: [{ text: EVALUATION_PROMPT + "\n\n" + userPrompt }],
        },
      ],
    });

    const text = response.text?.trim();
    if (!text) return null;

    // JSON 파싱
    const parsed = JSON.parse(text);

    // 검증: 모든 값이 0~100 범위의 숫자인지 확인
    const result: Record<string, number> = {};
    for (const goal of learningGoals) {
      const val = parsed[goal.id];
      if (typeof val === "number" && val >= 0 && val <= 100) {
        result[goal.id] = Math.round(val);
      } else {
        result[goal.id] = 0;
      }
    }

    return result;
  } catch (err) {
    console.warn("[GoalEvaluator] 평가 실패 (무시됨):", err);
    return null;
  }
}
