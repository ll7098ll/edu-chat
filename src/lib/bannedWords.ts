// 기본 한국어 금칙어 목록 (경량 버전)
const DEFAULT_BANNED_WORDS = [
  "시발", "씨발", "ㅅㅂ", "ㅆㅂ", "개새끼", "ㄱㅅㄲ", "새끼", "좆",
  "병신", "ㅂㅅ", "미친놈", "미친년", "꺼져", "닥쳐", "미친",
  "죽어", "자살", "지랄", "ㅈㄹ", "염병", "창녀", "씨방새",
  "애자", "호구", "존나", "ㅈㄴ", "썅", "개소리",
];

/**
 * 1단계 클라이언트 금칙어 필터링 (키워드 매칭)
 * 변형 우회(공백, 특수문자 삽입)도 기본 처리
 */
export function checkBannedWords(
  message: string,
  customBannedWords: string[] = []
): { isBanned: boolean; matchedWord: string | null } {
  const allWords = [...DEFAULT_BANNED_WORDS, ...customBannedWords];

  // 공백, 특수문자 제거한 정규화 버전
  const normalized = message.replace(/[\s~!@#$%^&*()_+\-=.,<>?/\\|;:'"[\]{}·•※★☆]/g, "");

  for (const word of allWords) {
    const normalizedWord = word.replace(/[\s~!@#$%^&*()_+\-=.,<>?/\\|;:'"[\]{}·•※★☆]/g, "");
    if (normalized.includes(normalizedWord)) {
      return { isBanned: true, matchedWord: word };
    }
  }

  return { isBanned: false, matchedWord: null };
}

/**
 * 6자리 랜덤 룸코드 생성 (숫자+대문자, 혼동 문자 제외)
 */
export function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 0,O,I,1 제외
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}
