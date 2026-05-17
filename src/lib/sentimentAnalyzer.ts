import type { SentimentLevel } from "@/types";

/**
 * 감성 및 혼란도 분석기 (Sentiment & Confusion Analyzer)
 *
 * 학생의 메시지 텍스트를 분석하여 감정 상태를 측정합니다.
 * 규칙 기반으로 빠르게 분석하며, 별도의 AI 호출이 필요 없습니다.
 */

// 혼란/좌절을 나타내는 한국어 키워드 패턴
const FRUSTRATED_PATTERNS = [
  /모르겠/,
  /이해.*안/,
  /안.*이해/,
  /어렵/,
  /너무.*힘들/,
  /힘들/,
  /포기/,
  /짜증/,
  /뭔.*소리/,
  /뭔.*말/,
  /왜.*안/,
  /안.*되/,
  /못.*하겠/,
  /할.*수.*없/,
  /진짜.*모르/,
  /도저히/,
  /헷갈/,
  /아무리.*해도/,
  /어떻게.*해/,
  /도움/,
  /sos/i,
  /help/i,
];

const CONFUSED_PATTERNS = [
  /뭐가.*다른/,
  /차이.*뭐/,
  /이게.*뭐/,
  /무슨.*뜻/,
  /무슨.*의미/,
  /\?{2,}/,
  /왜.*그런/,
  /잘.*모르/,
  /확실.*않/,
  /맞는.*건가/,
  /좀.*더.*설명/,
  /다시.*설명/,
  /이해.*못/,
  /혼란/,
  /헷갈려/,
  /뭔지.*모르/,
  /아직.*이해/,
];

const POSITIVE_PATTERNS = [
  /알겠/,
  /이해.*했/,
  /이해.*됐/,
  /아하/,
  /오.*그렇구나/,
  /감사/,
  /고마워/,
  /대박/,
  /신기/,
  /재미/,
  /좋아/,
  /잘.*알겠/,
  /완벽/,
  /맞다/,
  /그렇구나/,
  /확실.*이해/,
];

/**
 * 단일 메시지의 감정 상태를 분석합니다.
 */
export function analyzeSingleMessage(text: string): SentimentLevel {
  const normalizedText = text.toLowerCase().trim();

  // 좌절 패턴 체크 (가장 높은 우선순위)
  const frustrationScore = FRUSTRATED_PATTERNS.filter((p) =>
    p.test(normalizedText)
  ).length;
  if (frustrationScore >= 2) return "frustrated";

  // 혼란 패턴 체크
  const confusionScore = CONFUSED_PATTERNS.filter((p) =>
    p.test(normalizedText)
  ).length;
  if (confusionScore >= 2) return "confused";
  if (frustrationScore >= 1) return "confused";

  // 긍정 패턴 체크
  const positiveScore = POSITIVE_PATTERNS.filter((p) =>
    p.test(normalizedText)
  ).length;
  if (positiveScore >= 1) return "positive";

  return "neutral";
}

/**
 * 최근 N개 메시지의 감정 흐름을 종합 분석합니다.
 * 최근 메시지에 더 높은 가중치를 부여합니다.
 */
export function analyzeMessageHistory(
  messages: string[],
  recentCount = 5
): SentimentLevel {
  if (messages.length === 0) return "neutral";

  const recent = messages.slice(-recentCount);
  const sentiments = recent.map(analyzeSingleMessage);

  // 가중치: 최근 메시지일수록 높은 가중치
  const weights = recent.map((_, i) => 1 + i * 0.5);
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const scores: Record<SentimentLevel, number> = {
    frustrated: 0,
    confused: 0,
    neutral: 0,
    positive: 0,
  };

  sentiments.forEach((s, i) => {
    scores[s] += weights[i];
  });

  // 정규화
  for (const key of Object.keys(scores) as SentimentLevel[]) {
    scores[key] /= totalWeight;
  }

  // 좌절이 30% 이상이면 frustrated
  if (scores.frustrated >= 0.3) return "frustrated";
  // 혼란이 40% 이상이면 confused
  if (scores.confused >= 0.4) return "confused";
  // 좌절+혼란이 50% 이상이면 confused
  if (scores.frustrated + scores.confused >= 0.5) return "confused";
  // 긍정이 50% 이상이면 positive
  if (scores.positive >= 0.5) return "positive";

  return "neutral";
}

/**
 * 감정 레벨에 해당하는 라벨과 색상을 반환합니다.
 */
export function getSentimentInfo(sentiment?: SentimentLevel): {
  label: string;
  emoji: string;
  color: string;
  bgColor: string;
  borderColor: string;
} {
  switch (sentiment) {
    case "frustrated":
      return {
        label: "좌절",
        emoji: "😰",
        color: "text-red-500",
        bgColor: "bg-red-500/10",
        borderColor: "border-red-500/30",
      };
    case "confused":
      return {
        label: "혼란",
        emoji: "😕",
        color: "text-amber-500",
        bgColor: "bg-amber-500/10",
        borderColor: "border-amber-500/30",
      };
    case "positive":
      return {
        label: "이해",
        emoji: "😊",
        color: "text-green-500",
        bgColor: "bg-green-500/10",
        borderColor: "border-green-500/30",
      };
    default:
      return {
        label: "보통",
        emoji: "😐",
        color: "text-gray-400",
        bgColor: "bg-gray-400/10",
        borderColor: "border-gray-400/30",
      };
  }
}
