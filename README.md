<p align="center">
  <img src="https://img.shields.io/badge/React-19.2-61DAFB?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8.0-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Firebase-12.12-FFCA28?style=for-the-badge&logo=firebase&logoColor=black" alt="Firebase" />
  <img src="https://img.shields.io/badge/Gemini_3.1_Flash_Lite-4285F4?style=for-the-badge&logo=google&logoColor=white" alt="Gemini" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.2-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind" />
</p>

<h1 align="center">🎓 EduChat — AI 소크라테스식 교육 챗봇</h1>

<p align="center">
  <strong>교사가 수업을 설계하고, 학생이 AI 튜터와 대화하며 스스로 답을 발견하는<br/>실시간 교육 플랫폼</strong>
</p>

<p align="center">
  <a href="#-핵심-가치">핵심 가치</a> •
  <a href="#-주요-기능">주요 기능</a> •
  <a href="#-시스템-아키텍처">아키텍처</a> •
  <a href="#-빠른-시작">빠른 시작</a> •
  <a href="#-기술-스택">기술 스택</a> •
  <a href="#-프로젝트-구조">프로젝트 구조</a> •
  <a href="#-문서">문서</a>
</p>

---

## 🎯 핵심 가치

| 가치 | 설명 |
|:---:|:---|
| 🚪 **진입 장벽 제로** | 학생은 로그인 없이 **6자리 코드 / 링크 / QR코드**만으로 즉시 입장 |
| 🤔 **답을 주지 않는 AI** | 소크라테스식 질문법으로 학생이 **스스로 답을 발견**하도록 유도 |
| 👁️ **실시간 모니터링** | 교사가 전체·개별 학생 대화를 **실시간으로 확인** |
| 📊 **학습 데이터 분석** | 학습목표 도달도, 참여도, 키워드를 **자동 분석** |
| 🛡️ **안전한 학습 환경** | 2단계 금칙어 필터링 + AI 문맥 분석으로 **유해 콘텐츠 차단** |
| 🎭 **7종 AI 페르소나** | 산파법 소크라테스 · 조사학습 보조 · 프로젝트 매니저 등 **수업 목적에 맞게 선택** |

---

## ✨ 주요 기능

### 👨‍🏫 교사 기능

```
┌─────────────────────────────────────────────────────────────┐
│  📋 채팅방 생성         │  주제, 과목, 학년, 학습목표 설정        │
│  🎭 AI 페르소나 설정     │  7종 중 선택 (산파법/조사/프로젝트 등)  │
│  📡 실시간 다중 모니터링 │  **Live Grid** 바둑판 형태 채팅 카드 뷰  │
│  📊 학습 분석 대시보드   │  목표 달성도, 참여도, 전체 통계 실시간   │
│  🚨 알림 시스템         │  금칙어 감지, 도움 요청 실시간 알림       │
│  📝 돌발 퀴즈           │  실시간 퀴즈 브로드캐스트                │
│  📄 세션 리포트         │  PDF 다운로드, 학생별 상세 분석           │
│  📤 QR/링크 공유        │  QR코드 + 링크복사 + 6자리 코드복사      │
└─────────────────────────────────────────────────────────────┘
```

#### 🎭 AI 페르소나 7종

| 이모지 | 이름 | 핵심 역할 |
|:---:|:---|:---|
| 🏛️ | **소크라테스 봇** | 산파법 AI — 절대 정답을 말하지 않고 질문으로만 유도 |
| 🤔 | **소크라테스 라이트** | 차분한 질문 중심 유도 (기본값) |
| 🤗 | **다정한 선생님** | 칭찬·격려 위주의 따뜻한 어투 |
| 📏 | **엄격한 튜터** | 감정 최소, 정확·간결한 학문적 피드백 |
| 🔍 | **조사학습 보조** | 검색 키워드·출처 검증·요약 프레임 가이드 |
| 📋 | **프로젝트 매니저** | 단계별 접근·브레인스토밍·역할분담 촉진 |
| 🧭 | **탐구학습 탐험가** | 사실→개념→원리(일반화) 도출 유도 |

### 👩‍🎓 학생 기능

```
┌─────────────────────────────────────────────────────────────┐
│  🚀 즉시 입장           │  코드 입력 → 닉네임 → 바로 학습 시작     │
│  💬 AI 튜터 대화        │  소크라테스식 1:1 대화로 깊은 학습        │
│  🖼️ 이미지 첨부         │  사진·스크린샷 첨부 멀티모달 질문         │
│  💡 힌트 요청           │  막힐 때 AI에게 힌트 요청                │
│  🆘 도움 요청           │  교사에게 도움 필요 신호 전송             │
│  📈 학습 진행률         │  학습목표 달성도 실시간 확인              │
└─────────────────────────────────────────────────────────────┘
```

---

## 🏗️ 시스템 아키텍처

```mermaid
graph TB
    subgraph Client["🖥️ Client (React SPA)"]
        TUI["👨‍🏫 교사 대시보드"]
        SUI["👩‍🎓 학생 채팅"]
    end

    subgraph Firebase["☁️ Firebase Platform"]
        Auth["🔐 Firebase Auth<br/>(Google + Anonymous)"]
        FS["🗄️ Cloud Firestore<br/>(실시간 DB)"]
        Storage["📦 Firebase Storage<br/>(이미지 저장)"]
        Hosting["🌐 Firebase Hosting<br/>(SPA 배포)"]
        CF["⚡ Cloud Functions v2<br/>(서버 로직)"]
    end

    subgraph AI["🤖 AI Engine"]
        Gemini["✨ Gemini 3.1 Flash Lite<br/>(@google/genai SDK)"]
    end

    TUI -->|Google 로그인| Auth
    SUI -->|익명 로그인| Auth
    TUI -->|방 CRUD, 모니터링| FS
    SUI -->|메시지 저장/구독| FS
    SUI -->|이미지 업로드| Storage
    SUI -->|스트리밍 대화| Gemini
    CF -->|학습목표 분석| Gemini
    CF -->|세션 리포트| FS
    Hosting -->|정적 배포| Client
```

### 데이터 흐름

```mermaid
sequenceDiagram
    participant S as 👩‍🎓 학생
    participant C as 💻 클라이언트
    participant F as 🗄️ Firestore
    participant G as 🤖 Gemini AI
    participant T as 👨‍🏫 교사

    S->>C: 메시지 입력
    C->>C: 1단계: 금칙어 필터링
    alt 금칙어 감지
        C-->>S: ⚠️ 경고 메시지
    else 통과
        C->>F: 학생 메시지 저장
        F-->>T: 실시간 모니터링 업데이트
        C->>G: Gemini API 스트리밍 호출
        G-->>C: AI 응답 스트리밍
        C-->>S: AI 응답 실시간 렌더링
        C->>F: AI 응답 저장
        F-->>T: 대시보드 업데이트
    end
```

---

## 🚀 빠른 시작

### 사전 요구사항

| 도구 | 최소 버전 | 용도 |
|:---:|:---:|:---|
| 📦 Node.js | `v20+` | 런타임 |
| 📋 npm | `v10+` | 패키지 매니저 |
| 🔥 Firebase CLI | `v13+` | 배포 도구 |
| 🔑 Google 계정 | — | Firebase 프로젝트 접근 |

### 1️⃣ 클론 및 설치

```bash
# 저장소 클론
git clone https://github.com/your-username/edu-chat.git
cd edu-chat

# 의존성 설치
npm install
```

### 2️⃣ 환경 변수 설정

프로젝트 루트에 `.env` 파일을 생성합니다:

```env
# Firebase 설정
VITE_FIREBASE_API_KEY="your-firebase-api-key"
VITE_FIREBASE_AUTH_DOMAIN="your-project.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="your-project-id"
VITE_FIREBASE_STORAGE_BUCKET="your-project.firebasestorage.app"
VITE_FIREBASE_MESSAGING_SENDER_ID="your-sender-id"
VITE_FIREBASE_APP_ID="your-app-id"
VITE_FIREBASE_MEASUREMENT_ID="your-measurement-id"

# Gemini AI
VITE_GEMINI_API_KEY="your-gemini-api-key"
```

> 💡 **Tip**: `.env.example` 파일을 참고하세요.

### 3️⃣ 개발 서버 실행

```bash
npm run dev
```

브라우저에서 `http://localhost:5173` 접속

### 4️⃣ 프로덕션 빌드 & 배포

```bash
# 빌드
npm run build

# Firebase 배포
firebase deploy
```

---

## 🛠️ 기술 스택

### 프론트엔드

| 기술 | 버전 | 용도 |
|:---|:---:|:---|
| ⚛️ React | `19.2` | UI 프레임워크 |
| 📘 TypeScript | `6.0` | 타입 안전성 |
| ⚡ Vite | `8.0` | 빌드 도구 + HMR |
| 🎨 Tailwind CSS | `4.2` | 유틸리티 CSS |
| 🧩 shadcn/ui | `4.6` | UI 컴포넌트 라이브러리 |
| 🐻 Zustand | `5.0` | 전역 상태 관리 |
| 🧭 React Router | `7.14` | SPA 라우팅 |
| 📊 Recharts | `3.8` | 데이터 시각화 차트 |
| 📝 react-markdown | `10.1` | 마크다운 렌더링 |
| 📸 qr.js | `0.0` | 커스텀 QR코드 생성 (React 19 호환) |
| 🔔 Sonner | `2.0` | 토스트 알림 |

### 백엔드 & 인프라

| 기술 | 용도 |
|:---|:---|
| 🔥 Firebase Auth | 인증 (Google + Anonymous) |
| 🗄️ Cloud Firestore | 실시간 NoSQL 데이터베이스 |
| 📦 Firebase Storage | 이미지 파일 저장 |
| 🌐 Netlify / Firebase | SPA 정적 배포 |
| ⚡ Cloud Functions v2 | 서버사이드 로직 |

### AI & 분석

| 기술 | 모델 | 용도 |
|:---|:---:|:---|
| 🤖 `@google/genai` SDK | `gemini-3.1-flash-lite` | 소크라테스식 AI 튜터 |
| 🧠 Thinking Config | `MINIMAL` | 경량 추론 모드 |
| 📄 html2canvas + jspdf | — | PDF 리포트 생성 |

---

## 📁 프로젝트 구조

```
edu-chat/
├── 📄 .env                          # 환경 변수 (API 키 등)
├── 📄 firebase.json                 # Firebase 배포 설정
├── 📄 firestore.rules               # Firestore 보안 규칙
├── 📄 storage.rules                 # Storage 보안 규칙
├── 📄 package.json                  # 의존성 및 스크립트
├── 📄 vite.config.ts                # Vite 빌드 설정
├── 📄 tsconfig.json                 # TypeScript 설정
│
├── 📂 src/                          # ── 소스 코드 루트 ──
│   ├── 📄 main.tsx                  # 앱 진입점
│   ├── 📄 App.tsx                   # 라우팅 + Provider 구성
│   ├── 📄 index.css                 # 전역 스타일 + 디자인 토큰
│   ├── 📄 App.css                   # 앱 전용 스타일
│   │
│   ├── 📂 pages/                    # ── 페이지 컴포넌트 (라우트 1:1) ──
│   │   ├── 📄 Landing.tsx           #   / — 랜딩 페이지
│   │   ├── 📄 TeacherLogin.tsx      #   /login — 교사 Google 로그인
│   │   ├── 📄 TeacherDashboard.tsx  #   /dashboard — 교사 대시보드
│   │   ├── 📄 CreateRoom.tsx        #   /create-room — 채팅방 생성
│   │   ├── 📄 MonitorRoom.tsx       #   /monitor/:roomId — 실시간 모니터링
│   │   ├── 📄 StudentJoin.tsx       #   /join/:code — 학생 입장
│   │   └── 📄 StudentChat.tsx       #   /chat/:roomId — 학생 AI 채팅
│   │
│   ├── 📂 components/               # ── 재사용 컴포넌트 ──
│   │   ├── 📂 ui/                   #   shadcn/ui 기반 (17개)
│   │   │   ├── button, card, dialog, input, badge, tabs ...
│   │   │   └── chart, progress, scroll-area, tooltip ...
│   │   └── 📂 shared/               #   앱 공통 컴포넌트
│   │       ├── 📄 Navbar.tsx        #     상단 내비게이션 바
│   │       ├── 📄 LoadingSpinner.tsx #    로딩 인디케이터
│   │       └── 📄 RoleGuard.tsx     #     역할 기반 접근 제어
│   │
│   ├── 📂 stores/                   # ── Zustand 전역 상태 ──
│   │   ├── 📄 authStore.ts          #   인증 상태 + 로그인/로그아웃
│   │   ├── 📄 roomStore.ts          #   방 CRUD + 학생 관리
│   │   └── 📄 chatStore.ts          #   AI 채팅 + 메시지 관리
│   │
│   ├── 📂 repositories/             # ── Repository 패턴 (데이터 접근) ──
│   │   ├── 📄 messageRepository.ts  #   메시지 CRUD + 실시간 구독
│   │   └── 📄 roomRepository.ts     #   방 + 학생 CRUD + 구독
│   │
│   ├── 📂 lib/                      # ── 유틸리티 & 설정 ──
│   │   ├── 📄 firebase.ts           #   Firebase 초기화 (App/Auth/DB/Storage)
│   │   ├── 📄 ai.ts                 #   Gemini AI Singleton Factory
│   │   ├── 📄 prompts.ts            #   시스템 프롬프트 빌더 (Strategy 패턴)
│   │   ├── 📄 bannedWords.ts        #   금칙어 필터링 + 룸코드 생성
│   │   ├── 📄 roomDraft.ts          #   방 생성 임시저장 (localStorage)
│   │   └── 📄 utils.ts              #   기타 유틸리티
│   │
│   ├── 📂 providers/                # ── React Context Provider ──
│   │   └── 📄 AuthProvider.tsx      #   인증 초기화 보장 Provider
│   │
│   └── 📂 types/                    # ── TypeScript 타입 정의 ──
│       └── 📄 index.ts              #   전체 도메인 타입 (Room, Student, Message...)
│
├── 📂 functions/                    # ── Cloud Functions v2 ──
│   ├── 📂 src/                      #   서버 로직 소스
│   ├── 📄 package.json              #   Functions 의존성
│   └── 📄 tsconfig.json             #   Functions TS 설정
│
├── 📂 docs/                         # ── 프로젝트 문서 ──
│   ├── 📄 README.md                 #   문서 인덱스
│   ├── 📄 01_architecture.md        #   시스템 아키텍처
│   ├── 📄 02_data_model.md          #   Firestore 데이터 모델
│   ├── 📄 03_api_design.md          #   API 및 Cloud Functions
│   ├── 📄 04_ui_design.md           #   UI/UX 설계
│   ├── 📄 05_ai_prompts.md          #   AI 프롬프트 설계
│   ├── 📄 06_security.md            #   보안 설계
│   ├── 📄 07_design_patterns.md     #   디자인 패턴 가이드
│   ├── 📄 08_deployment.md          #   배포 가이드
│   └── 📄 changelog.md              #   변경 이력
│
└── 📂 dist/                         # 프로덕션 빌드 출력
```

---

## 📑 문서

> 모든 상세 문서는 [`docs/`](./docs/) 디렉토리에서 확인할 수 있습니다.

| # | 문서 | 설명 |
|:---:|:---|:---|
| 📐 | [시스템 아키텍처](./docs/01_architecture.md) | 전체 시스템 구조, 데이터 흐름, 컴포넌트 계층 |
| 🗄️ | [데이터 모델](./docs/02_data_model.md) | Firestore 컬렉션 스키마, 인덱스, 비정규화 전략 |
| ⚡ | [API 설계](./docs/03_api_design.md) | Gemini SDK 호출, Cloud Functions 트리거 |
| 🎨 | [UI/UX 설계](./docs/04_ui_design.md) | 디자인 시스템, 페이지 구성, 컴포넌트 계층 |
| 🤖 | [AI 프롬프트 설계](./docs/05_ai_prompts.md) | 시스템 프롬프트, 학습 분석, 안전 필터 |
| 🔐 | [보안 설계](./docs/06_security.md) | 인증, Firestore Rules, 금칙어 필터링 |
| 🧩 | [디자인 패턴](./docs/07_design_patterns.md) | Singleton, Strategy, Repository, Provider 패턴 |
| 🚀 | [배포 가이드](./docs/08_deployment.md) | Netlify/Firebase Hosting 배포, CI/CD 설정 |
| 📑 | [세부 기능 명세서](./docs/09_feature_spec.md) | 상세 기능 명세 및 동작 로직 |
| 🪵 | [상세 개발 로그](./docs/10_development_log.md) | 세션별 상세 개발 로그 및 의사결정 내역 |
| 📊 | [교사 대시보드 가이드](./docs/11_teacher_dashboard_guide.md) | 실시간 모니터링, 채팅 제어 및 세션 리포트 활용 가이드 |
| 🛠️ | [트러블슈팅 가이드](./docs/12_troubleshooting.md) | 마크다운 렌더링, 레이아웃 충돌, AI 에러 처리 가이드 |
| 📋 | [변경 이력](./docs/changelog.md) | 버전별 개발 히스토리 |

---

## 🗺️ 라우팅 맵

```mermaid
graph LR
    Landing["🏠 /<br/>랜딩"]

    Landing -->|교사로 시작| Login["🔐 /login<br/>Google 로그인"]
    Landing -->|학생으로 참여| Join["🚪 /join<br/>코드 입장"]

    Login -->|인증 성공| Dashboard["📋 /dashboard<br/>교사 대시보드"]

    Dashboard -->|새 방 만들기| Create["➕ /create-room<br/>방 생성"]
    Dashboard -->|방 선택| Monitor["👁️ /monitor/:roomId<br/>실시간 모니터링"]

    Create -->|생성 완료| Monitor

    Join -->|코드+닉네임| Chat["💬 /chat/:roomId<br/>AI 튜터 채팅"]

    style Landing fill:#6366f1,color:#fff
    style Login fill:#f59e0b,color:#fff
    style Dashboard fill:#10b981,color:#fff
    style Create fill:#8b5cf6,color:#fff
    style Monitor fill:#ef4444,color:#fff
    style Join fill:#06b6d4,color:#fff
    style Chat fill:#ec4899,color:#fff
```

---

## 📜 라이선스

이 프로젝트는 교육 목적으로 개발되었습니다.

---

<p align="center">
  <strong>Powered by Google Gemini & Firebase</strong><br/>
  <sub>© 2026 EduChat. Built with ❤️ for Education.</sub>
</p>
