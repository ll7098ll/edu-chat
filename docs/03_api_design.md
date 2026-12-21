<p align="center">
  <a href="../README.md">🏠 메인</a> •
  <a href="./01_architecture.md">📐 아키텍처</a> •
  <a href="./02_data_model.md">🗄️ 데이터모델</a> •
  <a href="./03_api_design.md">⚡ API</a> •
  <a href="./04_ui_design.md">🎨 UI/UX</a> •
  <a href="./05_ai_prompts.md">🤖 프롬프트</a> •
  <a href="./06_security.md">🔐 보안</a> •
  <a href="./07_design_patterns.md">🧩 디자인패턴</a> •
  <a href="./08_deployment.md">🚀 배포</a>
</p>
<p align="center">
  <a href="./09_feature_spec.md">📑 기능명세</a> •
  <a href="./10_development_log.md">🪵 개발로그</a> •
  <a href="./11_teacher_dashboard_guide.md">📊 대시보드</a> •
  <a href="./12_troubleshooting.md">🛠️ 트러블슈팅</a> •
  <a href="./13_architecture_optimization_analysis.md">📈 동기화분석</a> •
  <a href="./14_optimization_walkthrough.md">🏁 개선실증</a> •
  <a href="./changelog.md">📋 변경이력</a>
</p>

---

# ⚡ 03. API 및 Cloud Functions 설계

> Gemini AI SDK 호출 패턴, Cloud Functions 트리거, 에러 핸들링을 설명합니다.

---

## 🤖 Firebase AI Logic — 클라이언트 사이드

### SDK 구성

EduChat은 클라이언트에 Gemini API 키를 노출하지 않고 **Firebase AI Logic (`firebase/ai`, `GoogleAIBackend`)**을 통해 스트리밍 대화와 JSON 생성을 호출합니다. 실제 호출은 `AIEngineAdapter` 인터페이스(`src/lib/ai/aiAdapter.ts`)와 `GeminiAdapter`(`src/lib/ai/geminiAdapter.ts`)로 추상화되어 있습니다.

```typescript
// src/lib/ai.ts — Singleton Factory 패턴
import { getAI as getFirebaseAI, GoogleAIBackend, type AI } from "firebase/ai";
import { app } from "./firebase";

let _aiInstance: AI | null = null;

export function getAI(): AI {
  if (!_aiInstance) {
    _aiInstance = getFirebaseAI(app, { backend: new GoogleAIBackend() });
  }
  return _aiInstance;
}

export const GEMINI_MODEL = import.meta.env.VITE_GEMINI_MODEL || "gemini-3.5-flash-lite";

export const DEFAULT_GENERATE_CONFIG = {
  temperature: 0.7,
  maxOutputTokens: 300,
} as const;
```

### 호출 플로우

```mermaid
sequenceDiagram
    participant Store as 🐻 chatStore
    participant Adapter as 🤖 GeminiAdapter
    participant Gemini as ✨ Firebase AI Logic (Gemini)

    Store->>Store: 1. 대화 히스토리 구성
    Note over Store: messages → { role, parts } 변환<br/>system 메시지 → [SYSTEM MESSAGE] 래핑
    
    Store->>Adapter: 2. getAIAdapter().generateStream(...)
    Adapter->>Adapter: 3. getGenerativeModel(getAI(), { model, systemInstruction, generationConfig })
    
    Adapter->>Gemini: 4. model.generateContentStream({ contents })
    
    loop 스트리밍 응답
        Gemini-->>Adapter: chunk.text()
        Adapter-->>Store: onChunk(chunkText)
        Store->>Store: set({ streamingContent })
    end
    
    Store->>Store: 5. [NEEDS_HELP] 태그 감지 → 제거
    Store->>Store: 6. Firestore에 완성된 응답 저장
```

### API 호출 코드 (`src/lib/ai/geminiAdapter.ts`)

```typescript
// 핵심 호출 부분
const ai = getAI();
const model = getGenerativeModel(ai, {
  model: GEMINI_MODEL,              // 기본값: "gemini-3.5-flash-lite"
  systemInstruction: systemPrompt,  // 교사가 설정한 시스템 프롬프트
  generationConfig: { ...DEFAULT_GENERATE_CONFIG },
});

const result = await model.generateContentStream({ contents: formattedContents });

let fullText = "";
for await (const chunk of result.stream) {
  const chunkText = chunk.text();
  if (chunkText) {
    fullText += chunkText;
    onChunk(chunkText);             // UI 실시간 업데이트
  }
}
```

### 대화 히스토리 구성

```mermaid
graph LR
    subgraph Input["📥 입력 (Message[])"]
        M1["role: student<br/>content: '삼각형은...'"]
        M2["role: assistant<br/>content: '좋은 관점이에요!'"]
        M3["role: system<br/>content: '경고 메시지'"]
    end

    subgraph Output["📤 출력 (Gemini 포맷)"]
        O1["role: user<br/>parts: [{text: '삼각형은...'}]"]
        O2["role: model<br/>parts: [{text: '좋은 관점이에요!'}]"]
        O3["role: user<br/>parts: [{text: '[SYSTEM MESSAGE]: 경고'}]"]
    end

    M1 -->|변환| O1
    M2 -->|변환| O2
    M3 -->|래핑| O3

    style Input fill:#1e3a5f,color:#bfdbfe
    style Output fill:#064e3b,color:#d1fae5
```

| EduChat role | Gemini role | 변환 규칙 |
|:---:|:---:|:---|
| `student` | `user` | 그대로 전달 |
| `assistant` | `model` | 그대로 전달 |
| `system` | `user` | `[SYSTEM MESSAGE / INSTRUCTION TO AI]:` 접두사 래핑 |

### 멀티모달 (이미지 첨부) 지원

```typescript
// 이미지가 포함된 경우 parts 구성
const newMessageParts = [];

if (content) {
  newMessageParts.push({ text: content });
}

if (base64Data && mimeType) {
  newMessageParts.push({ 
    inlineData: { data: base64Data, mimeType }  // Base64 인코딩된 이미지
  });
}

conversationHistory.push({
  role: "user",
  parts: newMessageParts.length > 0 
    ? newMessageParts 
    : [{ text: "[Image attached without text]" }],
});
```

---

## 📤 QR코드 / 링크 공유 API

### `buildJoinUrl()` — 입장 URL 생성

> `src/stores/roomStore.ts`에 정의된 유틸리티 함수

```typescript
export function buildJoinUrl(roomCode: string): string {
  return `${window.location.origin}/join/${roomCode}`;
}
```

### ShareDialog 데이터 흐름

```mermaid
sequenceDiagram
    participant T as 👨‍🏫 교사
    participant D as ShareDialog
    participant QR as react-qr-code
    participant CB as Clipboard API

    T->>D: 공유 버튼 클릭
    D->>D: buildJoinUrl(room.roomCode)
    D->>QR: QR코드 렌더링 (joinUrl, 180px, Level M)
    D->>D: 입장 코드 표시 (room.roomCode)
    D->>D: 입장 링크 표시 (joinUrl)
    
    T->>CB: 📋 복사 버튼 클릭
    CB-->>D: ✅ 복사 성공
    D->>D: Check 아이콘 표시 (2초)
```

### 공유 진입점

| 위치 | 트리거 | 설명 |
|:---|:---|:---|
| 방 카드 | 호버 시 나타나는 `공유` 버튼 | `RoomCard` 컴포넌트 내부 |
| 드롭다운 메뉴 | `공유하기` 항목 클릭 | `DropdownMenuItem` |
| 모니터링 페이지 | 상단 `공유` 탭 | `MonitorRoom` 컴포넌트 |

### 클립보드 복사 로직

```typescript
const copyToClipboard = async (text: string, type: "link" | "code") => {
  try {
    await navigator.clipboard.writeText(text);   // 모던 브라우저
  } catch {
    // Fallback: textarea 생성 → execCommand('copy')
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }
  setCopied(type);
  setTimeout(() => setCopied(null), 2000);  // 2초 후 리셋
};
```

---

## ⚡ Cloud Functions v2

### 함수 목록

| # | 함수 | 트리거 | 입력 | 출력 |
|:---:|:---|:---|:---|:---|
| 1 | `analyzeLearningGoals` | `onDocumentCreated` (`rooms/{roomId}/messages/{messageId}`) | 학생 메시지 + 최근 5개 대화 (`@google/genai`, `gemini-2.5-flash`) | `students/{id}.goalProgress` 업데이트 |
| 2 | `contextModeration` | `onDocumentCreated` (`rooms/{roomId}/messages/{messageId}`) | 학생 메시지 문맥 안전 검사 (`@google/genai`, `gemini-2.5-flash`) | 유해 시 학생 `flagged` 표시 및 알림 생성 |
| 3 | `generateSessionReport` | `onDocumentUpdated` (`rooms/{roomId}`) | 방 `status` → `'ended'` 시 전체 학생·메시지 통계 집계 | `rooms/{id}/reports` 문서 생성 |

### 1️⃣ `analyzeLearningGoals`

> 매 5번째 AI 응답마다 학습목표 달성도를 분석합니다 (비용 최적화).

```mermaid
graph LR
    A["📨 새 메시지 생성<br/>(onDocumentCreated)"] --> B{"role === 'assistant'<br/>AND count % 5 === 0?"}
    B -->|Yes| C["🤖 Gemini에 분석 요청<br/>(최근 10개 메시지)"]
    B -->|No| D["⏭️ Skip"]
    C --> E["📊 goalProgress 업데이트<br/>(0~100 점수)"]
```

```typescript
interface GoalAnalysisResult {
  goalId: string;
  progress: number;        // 0-100
  evidence: string;        // "학생이 삼각형의 내각의 합을 정확히 설명함"
}
```

### 2️⃣ `generateSessionReport`

> 수업 종료 시 전체 세션 요약 보고서를 자동 생성합니다.

```mermaid
graph LR
    A["🔚 room.status → 'ended'<br/>(onDocumentUpdated)"] --> B["📊 전체 데이터 수집<br/>(학생, 메시지, 통계)"]
    B --> C["🤖 Gemini에 분석 요청"]
    C --> D["📄 report 문서 저장"]
    D --> E["👨‍🏫 교사 PDF 다운로드"]
```

```typescript
interface SessionReport {
  summary: string;                    // 수업 요약 (3-5문장)
  totalStudents: number;
  totalMessages: number;
  avgGoalProgress: number;            // 평균 달성률
  studentHighlights: {
    studentId: string;
    nickname: string;
    goalProgress: Record<string, number>;
    participationLevel: "high" | "medium" | "low";
    keyInsights: string;
  }[];
  commonMisconceptions: string[];     // 공통 오개념
  recommendations: string[];         // 후속 수업 추천
}
```

### 3️⃣ `checkBannedWordsAI`

> 2단계 금칙어 검사 — 1단계(키워드) 통과 후 AI 문맥 분석을 수행합니다.

```mermaid
graph LR
    A["💬 학생 메시지"] --> B["🔍 1단계: 키워드 매칭<br/>(클라이언트)"]
    B -->|감지| C["❌ 즉시 차단"]
    B -->|통과| D["🤖 2단계: AI 문맥 분석<br/>(Cloud Function)"]
    D -->|유해| E["⚠️ flaggedWord 업데이트<br/>+ 교사 알림"]
    D -->|안전| F["✅ 정상 처리"]
```

---

## 🚨 에러 핸들링 전략

### API 에러 분류

| HTTP 상태 | 의미 | 사용자 메시지 | 대응 |
|:---:|:---|:---|:---|
| `403` | 권한 거부 | "API 권한 거부: API 키를 확인해주세요" | API 키 갱신 필요 |
| `429` | 할당량 초과 | "API 할당량 초과: 무료 제공량 소진" | 대기 또는 유료 전환 |
| `500+` | 서버 오류 | "AI 오류: {error.message}" | 재시도 |
| 기타 | 네트워크 등 | "AI 응답 중 오류 발생. 재시도해주세요" | UI 에러 표시 |

### 에러 복구 플로우

```mermaid
graph TB
    A["⚠️ API 에러 발생"] --> B["에러 메시지 생성"]
    B --> C["1. Zustand state 업데이트<br/>(isStreaming: false, error: errMsg)"]
    C --> D["2. Firestore에 시스템 메시지 저장<br/>(MessageRepository.addSystemMessage)"]
    D --> E["3. 교사 대시보드에<br/>에러 표시 (실시간)"]
```

```typescript
// chatStore.ts — 에러 핸들링
catch (error) {
  console.error("Gemini API error:", error);
  let errMsg = "AI 응답 중 오류가 발생했습니다.";
  
  if ((error as any).status === 403) {
    errMsg = "API 권한 거부 (403): API 키를 확인해주세요.";
  } else if ((error as any).status === 429) {
    errMsg = "API 할당량 초과 (429): 무료 제공량이 소진되었습니다.";
  } else if (error instanceof Error) {
    errMsg = `AI 오류: ${error.message}`;
  }

  set({ isStreaming: false, streamingContent: "", error: errMsg });
  await MessageRepository.addSystemMessage(roomId, studentId, `⚠️ ${errMsg}`);
}
```

---

### 🧭 문서 네비게이터

| 이전 단계 | 홈 | 다음 단계 |
| :---: | :---: | :---: |
| [⬅️ 02_data_model.md](./02_data_model.md) | [🏠 README.md](../README.md) | [➡️ 04_ui_design.md](./04_ui_design.md) |
