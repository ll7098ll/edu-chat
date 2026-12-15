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

# 🗄️ 02. Firestore 데이터 모델

> EduChat의 Cloud Firestore 컬렉션 구조, 스키마, 인덱스 설계를 설명합니다.

---

## 📊 컬렉션 관계도

```mermaid
erDiagram
    TEACHERS ||--o{ ROOMS : "creates"
    ROOMS ||--o{ STUDENTS : "has"
    ROOMS ||--o{ MESSAGES : "contains"
    ROOMS ||--o{ ANNOUNCEMENTS : "has"
    STUDENTS ||--o{ MESSAGES : "sends"

    TEACHERS {
        string uid PK "Firebase Auth UID"
        string displayName "표시 이름"
        string email "이메일"
        string photoURL "프로필 사진 URL"
        timestamp createdAt "가입일"
        object settings "기본 설정"
    }

    ROOMS {
        string id PK "자동 생성 ID"
        string roomCode UK "6자리 입장 코드"
        string title "수업 주제"
        string subject "과목"
        string gradeLevel "학년"
        string teacherId FK "교사 UID"
        string teacherName "교사 이름 (비정규화)"
        array learningGoals "학습 목표 배열"
        array bannedWords "금칙어 목록"
        string systemPrompt "AI 시스템 프롬프트"
        string persona "AI 페르소나"
        string status "active / paused / ended"
        object settings "방 설정"
        object stats "통계 (비정규화)"
        timestamp createdAt "생성일"
        timestamp endedAt "종료일"
    }

    STUDENTS {
        string id PK "Firebase Anonymous UID"
        string nickname "학생 닉네임"
        timestamp joinedAt "입장 시각"
        timestamp lastActiveAt "마지막 활동"
        boolean isOnline "접속 상태"
        boolean needsHelp "도움 요청 상태"
        boolean flagged "금칙어 플래그"
        map goalProgress "목표별 달성률"
        object stats "활동 통계"
    }

    MESSAGES {
        string id PK "자동 생성 ID"
        string studentId FK "학생 UID 또는 all"
        string role "student / assistant / system"
        string type "quiz / system (선택)"
        string content "메시지 본문"
        string imageUrl "첨부 이미지 URL (선택)"
        timestamp timestamp "전송 시각"
        string flaggedWord "감지된 금칙어 (선택)"
        boolean isHint "힌트 응답 여부 (선택)"
        object metadata "메타데이터 (선택)"
    }

    ANNOUNCEMENTS {
        string id PK "자동 생성 ID"
        string content "공지 내용"
        string type "notice / quiz"
        timestamp timestamp "전송 시각"
    }
```

---

## 📋 컬렉션 스키마 상세

### 1️⃣ `teachers` 컬렉션

> 교사 프로필 및 기본 설정을 저장합니다.

| 필드 | 타입 | 필수 | 설명 |
|:---|:---:|:---:|:---|
| `uid` | `string` | ✅ | Firebase Auth UID (문서 ID) |
| `displayName` | `string` | ✅ | Google 계정 표시 이름 |
| `email` | `string` | ✅ | Google 이메일 |
| `photoURL` | `string \| null` | ❌ | 프로필 사진 URL |
| `createdAt` | `Timestamp` | ✅ | 최초 가입 시각 |
| `settings.defaultBannedWords` | `string[]` | ✅ | 기본 금칙어 목록 |
| `settings.notificationSound` | `boolean` | ✅ | 알림 사운드 활성화 |

```typescript
// src/types/index.ts
interface Teacher {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  createdAt: Timestamp;
  settings: {
    defaultBannedWords: string[];
    notificationSound: boolean;
  };
}
```

---

### 2️⃣ `rooms` 컬렉션

> 채팅방의 모든 설정, 상태, 통계를 담는 핵심 컬렉션입니다.

| 필드 | 타입 | 필수 | 설명 |
|:---|:---:|:---:|:---|
| `id` | `string` | ✅ | Firestore 자동 생성 ID |
| `roomCode` | `string` | ✅ | 6자리 영숫자 입장 코드 (unique) |
| `title` | `string` | ✅ | 수업 주제 |
| `subject` | `string` | ✅ | 과목명 |
| `gradeLevel` | `string` | ✅ | 학년 |
| `teacherId` | `string` | ✅ | 교사 Firebase Auth UID |
| `teacherName` | `string` | ✅ | 교사 이름 (**비정규화**) |
| `learningGoals` | `LearningGoal[]` | ✅ | 학습 목표 배열 |
| `bannedWords` | `string[]` | ✅ | 금칙어 목록 |
| `systemPrompt` | `string` | ✅ | AI 시스템 프롬프트 (자동 생성) |
| `persona` | `PersonaType` | ❌ | AI 페르소나 (`socraticFull` / `socratic` / `friendly` / `strict` / `research` / `project` / `conceptExplorer`) |
| `status` | `string` | ✅ | 방 상태 (`active` / `paused` / `ended`) |
| `settings.timerMinutes` | `number \| null` | ✅ | 타이머 (null=비활성) |
| `settings.allowHints` | `boolean` | ✅ | 힌트 허용 여부 |
| `settings.maxStudents` | `number` | ✅ | 최대 학생 수 |
| `stats.totalStudents` | `number` | ✅ | 총 참여 학생 수 |
| `stats.totalMessages` | `number` | ✅ | 총 메시지 수 |
| `stats.activeStudents` | `number` | ✅ | 현재 접속 학생 수 |
| `createdAt` | `Timestamp` | ✅ | 생성 시각 |
| `endedAt` | `Timestamp \| null` | ❌ | 종료 시각 |

```typescript
interface Room {
  id: string;
  roomCode: string;            // "A3K7P2" (혼동 문자 0,O,I,1 제외)
  title: string;
  subject: string;
  gradeLevel: string;
  teacherId: string;
  teacherName: string;         // 비정규화 — 목록에서 추가 조회 방지
  learningGoals: LearningGoal[];
  bannedWords: string[];
  systemPrompt: string;        // buildSystemPrompt()로 자동 생성
  status: "active" | "paused" | "ended";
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

interface LearningGoal {
  id: string;                  // UUID
  text: string;                // "삼각형의 내각의 합을 설명할 수 있다"
  description?: string;        // 상세 설명 (선택)
}
```

---

### 3️⃣ `rooms/{roomId}/students` 서브컬렉션

> 채팅방에 참여한 학생 정보를 저장합니다.

| 필드 | 타입 | 필수 | 설명 |
|:---|:---:|:---:|:---|
| `id` | `string` | ✅ | Firebase Anonymous UID (문서 ID) |
| `nickname` | `string` | ✅ | 학생이 입력한 닉네임 |
| `joinedAt` | `Timestamp` | ✅ | 입장 시각 |
| `lastActiveAt` | `Timestamp` | ✅ | 마지막 활동 시각 |
| `isOnline` | `boolean` | ✅ | 현재 접속 상태 |
| `needsHelp` | `boolean` | ✅ | 도움 요청 상태 (AI 또는 수동) |
| `flagged` | `boolean` | ✅ | 금칙어 감지 이력 |
| `goalProgress` | `Record<string, number>` | ✅ | 목표별 달성률 (`{goalId: 0~100}`). **70%** 이상 시 '달성'으로 간주. |
| `stats.messageCount` | `number` | ✅ | 보낸 메시지 수 |
| `stats.hintCount` | `number` | ✅ | 힌트 사용 횟수 |

```typescript
interface Student {
  id: string;
  nickname: string;
  joinedAt: Timestamp;
  lastActiveAt: Timestamp;
  isOnline: boolean;
  needsHelp: boolean;
  flagged: boolean;
  goalProgress: Record<string, number>;  // { "goal-uuid-1": 75, "goal-uuid-2": 30 }
  stats: {
    messageCount: number;
    hintCount: number;
  };
}
```

---

### 4️⃣ `rooms/{roomId}/messages` 서브컬렉션

> 모든 채팅 메시지 (학생, AI, 시스템)를 시간순으로 저장합니다.

| 필드 | 타입 | 필수 | 설명 |
|:---|:---:|:---:|:---|
| `id` | `string` | ✅ | 자동 생성 ID |
| `studentId` | `string` | ✅ | 해당 학생 UID 또는 `"all"` (퀴즈) |
| `role` | `string` | ✅ | `student` / `assistant` / `system` |
| `type` | `string` | ❌ | `quiz` / `system` (시스템 메시지용) |
| `content` | `string` | ✅ | 메시지 본문 (마크다운 지원) |
| `imageUrl` | `string` | ❌ | Firestore 저장용 압축 JPEG Data URL (`<= 450,000`자) 또는 `http(s)` 이미지 URL |
| `timestamp` | `Timestamp` | ✅ | 전송 시각 |
| `flaggedWord` | `string` | ❌ | 감지된 금칙어 |
| `isHint` | `boolean` | ❌ | 힌트 요청에 대한 응답인지 |
| `metadata.tokensUsed` | `number` | ❌ | 사용된 토큰 수 |
| `metadata.goalRelevance` | `string[]` | ❌ | 관련 학습목표 ID |
| `metadata.needsHelpDetected` | `boolean` | ❌ | AI가 좌절 감지함 |

```typescript
interface Message {
  id: string;
  studentId: string;           // "abc123" 또는 "all" (전체 브로드캐스트)
  role: "student" | "assistant" | "system";
  type?: "quiz" | "system";
  content: string;             // 마크다운 지원
  imageUrl?: string;
  timestamp: Timestamp;
  flaggedWord?: string;        // "비속어A" 등
  isHint?: boolean;
  metadata?: {
    tokensUsed?: number;
    goalRelevance?: string[];
    needsHelpDetected?: boolean;
  };
}
```

> 📌 **studentId 규칙**: 
> - 개별 학생 메시지: 해당 학생의 Anonymous UID
> - 전체 브로드캐스트 (퀴즈): `"all"`

---

### 5️⃣ `rooms/{roomId}/announcements` 서브컬렉션

> 교사의 공지사항 및 퀴즈를 저장합니다.

```typescript
interface Announcement {
  id: string;
  content: string;             // 공지 내용
  type: "notice" | "quiz";     // 일반 공지 또는 퀴즈
  timestamp: Timestamp;
}
```

---

## 🔍 인덱스 설계

### 복합 인덱스 (Composite Indexes)

| # | 컬렉션 | 필드 구성 | 정렬 | 용도 |
|:---:|:---|:---|:---:|:---|
| 1 | `rooms` | `teacherId` + `createdAt` | `DESC` | 교사의 방 목록 (최신순) |
| 2 | `rooms` | `roomCode` | — | 입장 코드로 방 검색 |
| 3 | `messages` | `studentId` + `timestamp` | `ASC` | 학생별 대화 히스토리 |
| 4 | `messages` | `flaggedWord` + `timestamp` | `DESC` | 금칙어 감지 로그 |
| 5 | `students` | `isOnline` + `lastActiveAt` | `DESC` | 온라인 학생 목록 |

### 단일 필드 인덱스 (자동)

Firestore가 모든 단일 필드에 대해 자동으로 인덱스를 생성합니다.

---

## 🔄 비정규화 전략

EduChat은 읽기 성능 최적화를 위해 의도적으로 데이터를 비정규화합니다.

```mermaid
graph LR
    subgraph Normalized["정규화 데이터"]
        T["teachers/{uid}<br/>.displayName"]
        S["students (count)"]
        M["messages (count)"]
    end

    subgraph Denormalized["비정규화 복제본"]
        RN["rooms/{id}<br/>.teacherName"]
        RS["rooms/{id}<br/>.stats.totalStudents"]
        RM["rooms/{id}<br/>.stats.totalMessages"]
    end

    T -.->|복제| RN
    S -.->|카운트| RS
    M -.->|카운트| RM

    style Normalized fill:#1e3a5f,color:#bfdbfe
    style Denormalized fill:#064e3b,color:#d1fae5
```

| 비정규화 필드 | 원본 | 이유 | 동기화 방식 |
|:---|:---|:---|:---|
| `Room.teacherName` | `teachers/{uid}.displayName` | 방 목록에서 교사 이름 표시 시 추가 조회 방지 | 방 생성 시 1회 복제 |
| `Room.stats.*` | 학생/메시지 서브컬렉션 카운트 | 대시보드에서 통계 빠르게 조회 | Cloud Function으로 원자적 업데이트 |
| `Message.studentId` | 메시지 내 학생 ID | 교사가 학생별 필터링 가능 | 메시지 생성 시 자동 포함 |

---

## 📐 데이터 흐름 요약

```mermaid
graph TB
    subgraph Write["✍️ 쓰기 경로"]
        W1["교사 → rooms (생성/수정/삭제)"]
        W2["학생 → rooms/{id}/students (입장)"]
        W3["학생 → rooms/{id}/messages (메시지)"]
        W4["AI → rooms/{id}/messages (응답)"]
        W5["교사 → rooms/{id}/messages (퀴즈)"]
    end

    subgraph Read["📖 읽기 경로"]
        R1["교사 대시보드 ← rooms (onSnapshot)"]
        R2["교사 모니터링 ← students (onSnapshot)"]
        R3["교사 모니터링 ← messages (onSnapshot)"]
        R4["학생 채팅 ← messages (onSnapshot, 본인만)"]
    end

    style Write fill:#064e3b,color:#d1fae5
    style Read fill:#1e3a5f,color:#bfdbfe
```

---

### 🧭 문서 네비게이터

| 이전 단계 | 홈 | 다음 단계 |
| :---: | :---: | :---: |
| [⬅️ 01_architecture.md](./01_architecture.md) | [🏠 README.md](../README.md) | [➡️ 03_api_design.md](./03_api_design.md) |
