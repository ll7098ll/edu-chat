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

# 🧩 07. 디자인 패턴 가이드

> EduChat에서 사용하는 소프트웨어 디자인 패턴과 적용 사례를 설명합니다.

---

## 📋 패턴 요약

| # | 패턴 | 적용 위치 | 목적 |
|:---:|:---|:---|:---|
| 1 | 🏭 **Singleton Factory** | `src/lib/ai.ts` | AI 인스턴스 1개만 생성·재사용 |
| 2 | 🎭 **Strategy** | `src/lib/prompts.ts` | AI 페르소나 교체 가능한 구조 |
| 3 | 🗄️ **Repository** | `src/repositories/` | 데이터 접근 레이어 분리 |
| 4 | 🔌 **Provider** | `src/providers/AuthProvider.tsx` | 인증 초기화 보장 |
| 5 | 👀 **Observer** | Firestore `onSnapshot` | 실시간 데이터 동기화 |

---

## 1️⃣ Singleton Factory — AI 인스턴스

### 문제
`sendMessage()`가 호출될 때마다 `new GoogleGenAI()`를 생성하면 불필요한 인스턴스가 반복 생성됩니다.

### 해결

```typescript
// src/lib/ai.ts
let _aiInstance: GoogleGenAI | null = null;

export function getAI(): GoogleGenAI {
  if (!_aiInstance) {
    _aiInstance = new GoogleGenAI({ apiKey });  // 최초 1회만 생성
  }
  return _aiInstance;  // 이후 재사용
}
```

```mermaid
graph LR
    A["chatStore.sendMessage()"] -->|"getAI()"| B{"_aiInstance<br/>존재?"}
    B -->|"No (최초)"| C["new GoogleGenAI()"]
    B -->|"Yes"| D["기존 인스턴스 반환"]
    C --> D
```

---

## 2️⃣ Strategy — AI 페르소나 (7종)

### 문제
페르소나별 if-else 분기가 늘어나면 프롬프트 빌더가 복잡해집니다.

### 해결

```typescript
// src/lib/prompts.ts
const PERSONA_STRATEGIES: Record<PersonaType, string> = {
  socraticFull: "산파법 소크라테스 선생님...",    // 절대 정답 금지
  socratic:     "소크라테스식 튜터...",           // 차분한 질문 유도 (기본)
  friendly:     "다정한 선생님...",               // 칭찬과 격려
  strict:       "엄격한 튜터...",                 // 간결한 피드백
  research:     "수석 사서 선생님...",            // 검색·출처·요약 가이드
  project:      "프로젝트 매니저...",             // 단계별 접근·브레인스토밍
  conceptExplorer: "탐험가 선생님...",            // 사실→개념→원리 도출
};

// UI 렌더링용 메타데이터 배열 (별도 export)
export const PERSONA_LIST: PersonaMeta[] = [
  { id: "socraticFull", label: "소크라테스 봇", desc: "산파법 AI", emoji: "🏛️" },
  // ... 총 7개
];

// 사용: 맵 조회 한 줄 (if-else 없음)
const personaText = PERSONA_STRATEGIES[params.persona ?? "socratic"];
```

> 📌 **확장**: 새 페르소나 추가 시 `PERSONA_STRATEGIES` 맵 + `PERSONA_LIST` 배열에 항목만 추가 (OCP)
> 📌 **UI 분리**: `CreateRoom.tsx`에서는 `PERSONA_LIST`를 import하여 2-컬럼 그리드로 렌더링

---

## 3️⃣ Repository — 데이터 접근 분리

### 문제
Store에 Firestore 쿼리가 직접 작성되면 비즈니스 로직과 데이터 접근이 결합됩니다.

### 해결

```mermaid
graph LR
    CS["chatStore<br/><small>(비즈니스 로직)</small>"] --> MR["MessageRepository<br/><small>(데이터 접근)</small>"]
    RS["roomStore<br/><small>(비즈니스 로직)</small>"] --> RR["RoomRepository<br/><small>(데이터 접근)</small>"]
    MR --> FS["Firestore"]
    RR --> FS
```

```typescript
// src/repositories/messageRepository.ts
export const MessageRepository = {
  async addStudentMessage(roomId, studentId, content, imageUrl?) { ... },
  async addAssistantMessage(roomId, studentId, content, needsHelp) { ... },
  async addSystemMessage(roomId, studentId, content, flaggedWord?) { ... },
  subscribeByStudent(roomId, studentId, onData) { ... },
  async incrementStudentStats(roomId, studentId) { ... },
  async flagStudentNeedsHelp(roomId, studentId) { ... },
};
```

### 장점
- ✅ 테스트 시 Repository만 mock
- ✅ 쿼리 변경 시 Store 수정 불필요
- ✅ 데이터 소스 교체 용이 (예: REST API로 전환)

---

## 4️⃣ Provider — 인증 초기화 보장

### 문제
인증 상태가 초기화되기 전에 자식 컴포넌트가 렌더링되면 인증 에러가 발생합니다.

### 해결

```typescript
// src/providers/AuthProvider.tsx
export function AuthProvider({ children }) {
  const { initAuth, isInitialized } = useAuthStore();

  useEffect(() => {
    const unsubscribe = initAuth();
    return unsubscribe;
  }, []);

  if (!isInitialized) return <LoadingSpinner />;
  return <>{children}</>;
}
```

```mermaid
graph TB
    A["App 시작"] --> B["AuthProvider 마운트"]
    B --> C["initAuth() 호출"]
    C --> D{"isInitialized?"}
    D -->|"false"| E["⏳ LoadingSpinner 표시"]
    D -->|"true"| F["✅ children 렌더링"]
```

---

## 5️⃣ Observer — Firestore 실시간 동기화

### 구현
Firestore `onSnapshot`을 Zustand Store의 subscription 메서드로 래핑합니다.

```typescript
// roomStore.ts
subscribeToStudents: (roomId) => {
  return onSnapshot(
    collection(db, "rooms", roomId, "students"),
    (snapshot) => {
      const students = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      set({ students });  // Zustand 상태 자동 업데이트
    }
  );
},
```

```mermaid
sequenceDiagram
    participant C as Component
    participant S as Zustand Store
    participant FS as Firestore

    C->>S: subscribeToStudents(roomId)
    S->>FS: onSnapshot(collection)
    FS-->>S: 초기 데이터
    S->>S: set({ students })
    S-->>C: 리렌더링

    Note over FS: 다른 클라이언트에서 변경 발생
    FS-->>S: 변경 데이터 push
    S->>S: set({ students })
    S-->>C: 자동 리렌더링

    C->>S: 컴포넌트 언마운트
    S->>FS: unsubscribe()
```

> 📌 **원칙**: 컴포넌트 언마운트 시 반드시 `unsubscribe()`를 호출하여 메모리 누수를 방지합니다.

---

## 6️⃣ Adapter — AI 엔진 추상화 (Phase 13 도입)

### 문제
`GoogleGenAI` SDK에 직접 의존하면 다른 LLM 공급사(OpenAI, Claude 등)로 교체하거나 테스트용 Mock AI를 주입하기 어렵습니다.

### 해결
중립적인 `AIEngineAdapter` 인터페이스와 `GeminiAdapter` 구현체를 작성하여 비즈니스 로직과 공급사 SDK 간의 결합도를 낮췄습니다.

```typescript
// src/lib/ai/aiAdapter.ts
export interface AIEngineAdapter {
  generateStream(params: GenerateStreamParams): Promise<{ fullText: string }>;
  generateContentJSON(params: GenerateJSONParams): Promise<string>;
}
```

```mermaid
graph LR
    CS["chatStore<br/><small>(비즈니스 로직)</small>"] -->|"AIEngineAdapter"| AD{"AI 엔진 어댑터"}
    AD -->|"GeminiAdapter"| GM["Gemini API"]
    AD -->|"OpenAIAdapter (확장가능)"| OA["OpenAI API"]
```

### 장점
- ✅ 프론트엔드가 특정 클라우드 서비스 공급자에 종속되지 않음 (OCP 준수)
- ✅ 단위 테스트 시 어댑터를 Mocking하여 불필요한 API 호출 차단

---

### 🧭 문서 네비게이터

| 이전 단계 | 홈 | 다음 단계 |
| :---: | :---: | :---: |
| [⬅️ 06_security.md](./06_security.md) | [🏠 README.md](../README.md) | [➡️ 08_deployment.md](./08_deployment.md) |
