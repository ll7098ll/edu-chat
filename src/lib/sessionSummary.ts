import { getAI, GEMINI_MODEL } from "@/lib/ai";
import type { Message, Student, LearningGoal, StudentSessionSummary } from "@/types";

/**
 * AI 세션 요약 생성기 (Session Summary Generator)
 *
 * 수업 종료 후 각 학생의 대화 내역을 바탕으로
 * "주요 질문 내용", "취약점", "도달한 학습 목표" 등을 요약합니다.
 */

const SUMMARY_PROMPT = `당신은 교육 전문가입니다. 학생과 AI 튜터의 대화 기록을 분석하여 교사를 위한 간결한 학생별 세션 요약 리포트를 작성합니다.

【응답 형식】
반드시 아래 JSON 형식으로만 응답하세요. 다른 텍스트는 포함하지 마세요.
{
  "mainQuestions": "학생이 주로 질문한 내용 (1~2줄 요약)",
  "weakPoints": "학생이 어려워하거나 이해하지 못한 부분 (1~2줄)",
  "achievedGoals": "달성한 학습 목표 요약 (1~2줄)",
  "overallAssessment": "전반적인 학습 태도 및 성취도 한줄 평가"
}`;

/**
 * 단일 학생의 세션 요약을 생성합니다.
 */
export async function generateStudentSummary(
  student: Student,
  messages: Message[],
  learningGoals: LearningGoal[]
): Promise<StudentSessionSummary | null> {
  const studentMessages = messages.filter(
    (m) => m.studentId === student.id && m.role !== "system"
  );

  if (studentMessages.length < 2) return null;

  const recentMessages = studentMessages.slice(-30);
  const conversationText = recentMessages
    .map(
      (m) =>
        `[${m.role === "student" ? "학생" : "AI"}]: ${m.content.slice(0, 200)}`
    )
    .join("\n");

  const goalsText =
    learningGoals.length > 0
      ? learningGoals.map((g) => `- ${g.text}`).join("\n")
      : "설정된 학습 목표 없음";

  const goalProgressText = Object.entries(student.goalProgress || {})
    .map(([goalId, progress]) => {
      const goal = learningGoals.find((g) => g.id === goalId);
      return `- ${goal?.text ?? goalId}: ${progress}%`;
    })
    .join("\n");

  const userPrompt = `【학생 정보】
닉네임: ${student.nickname}
메시지 수: ${student.stats?.messageCount ?? 0}
힌트 요청 수: ${student.stats?.hintCount ?? 0}

【학습 목표】
${goalsText}

【현재 달성도】
${goalProgressText || "아직 평가 없음"}

【대화 내역 (최근)】
${conversationText}

위 정보를 바탕으로 교사를 위한 세션 요약을 JSON으로 작성하세요.`;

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
          parts: [{ text: SUMMARY_PROMPT + "\n\n" + userPrompt }],
        },
      ],
    });

    const text = response.text?.trim();
    if (!text) return null;

    const parsed = JSON.parse(text);

    return {
      studentId: student.id,
      nickname: student.nickname,
      mainQuestions: parsed.mainQuestions || "정보 없음",
      weakPoints: parsed.weakPoints || "정보 없음",
      achievedGoals: parsed.achievedGoals || "정보 없음",
      overallAssessment: parsed.overallAssessment || "정보 없음",
    };
  } catch (err) {
    console.warn(`[SessionSummary] ${student.nickname} 요약 생성 실패:`, err);
    return null;
  }
}

/**
 * 전체 학생의 세션 요약을 생성합니다 (병렬 처리).
 */
export async function generateAllSummaries(
  students: Student[],
  allMessages: Message[],
  learningGoals: LearningGoal[]
): Promise<StudentSessionSummary[]> {
  const promises = students.map((student) =>
    generateStudentSummary(student, allMessages, learningGoals)
  );

  const results = await Promise.allSettled(promises);
  return results
    .filter(
      (r): r is PromiseFulfilledResult<StudentSessionSummary | null> =>
        r.status === "fulfilled" && r.value !== null
    )
    .map((r) => r.value!);
}
