<div align="center">

![Edu-Chat Banner](./docs/assets/banner.svg)

# Edu-Chat

**초·중등 교실 안전 가드레일과 수식(KaTeX)·시각화·교사 관제를 통합한 AI 학습 대화 플랫폼**  
*Classroom-Safe AI Learning Chat Platform with KaTeX, Guardrails & Teacher Controls*

![React](https://img.shields.io/badge/React-19_TypeScript-3178C6?style=flat-square&logo=react&logoColor=61DAFB) ![Functions](https://img.shields.io/badge/Functions-Firebase_v7_Proxy-DD2C00?style=flat-square&logo=firebase&logoColor=white) ![AI_Tutor](https://img.shields.io/badge/AI_Tutor-Gemini_%26_KaTeX-0284C7?style=flat-square) [![CI](https://github.com/ll7098ll/edu-chat/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ll7098ll/edu-chat/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-0284C7?style=flat-square)](./LICENSE)

[✨ 핵심 기능](#-핵심-기능) · [🔄 아키텍처](#-아키텍처-및-워크플로) · [🚀 빠른 시작](#-빠른-시작) · [📁 프로젝트 구조](#-프로젝트-구조) · [📚 상세 문서](#-문서-인덱스-documentation-hub)

</div>

---

## ✨ 핵심 기능

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/assets/icons/f1.svg" width="32" align="left" hspace="10" alt="교실 안전 가드레일 &amp; 소크라테스식 AI 튜터" />
      <strong>교실 안전 가드레일 &amp; 소크라테스식 AI 튜터</strong><br/><br/>
      정답을 바로 알려주기보다 단계적 발문으로 사고를 이끄는 교육용 프롬프트와 안전 필터링을 적용했습니다.
    </td>
    <td width="50%" valign="top">
      <img src="./docs/assets/icons/f2.svg" width="32" align="left" hspace="10" alt="KaTeX 수식 · 마크다운 · Recharts 학습 시각화" />
      <strong>KaTeX 수식 · 마크다운 · Recharts 학습 시각화</strong><br/><br/>
      수학·과학 개념 설명에 필수적인 LaTeX 수식(<code>katex</code>)과 데이터 차트를 대화창 안에서 선명하게 렌더링합니다.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/assets/icons/f3.svg" width="32" align="left" hspace="10" alt="Firebase AI Logic &amp; Cloud Functions 보안 아키텍처" />
      <strong>Firebase AI Logic &amp; Cloud Functions 보안 계층</strong><br/><br/>
      클라이언트에 Gemini API 키를 노출하지 않고 <code>firebase/ai</code>(Firebase AI Logic)와 App Check, <code>functions/</code> 서버리스 계층으로 안전하게 추론·분석합니다.
    </td>
    <td width="50%" valign="top">
      <img src="./docs/assets/icons/f4.svg" width="32" align="left" hspace="10" alt="Zustand 상태 관리 &amp; 풍부한 운영 문서" />
      <strong>Zustand 상태 관리 &amp; 풍부한 운영 문서</strong><br/><br/>
      실시간 대화 세션 관리, 교사 학급 모니터링 뷰, 16종 이상의 아키텍처·보안·운영 문서를 체계적으로 갖추고 있습니다.
    </td>
  </tr>
</table>

---

## 🔄 아키텍처 및 워크플로

<div align="center">

![Edu-Chat Architecture & Workflow](./docs/assets/architecture.svg)

</div>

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

## 🎭 교사 · 학생 세부 기능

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
│  🖼️ 이미지 첨부         │  사진·스크린샷 JPEG 압축 후 멀티모달 질문 │
│  💡 힌트 요청           │  막힐 때 AI에게 힌트 요청                │
│  🆘 도움 요청           │  교사에게 도움 필요 신호 전송             │
│  📈 학습 진행률         │  학습목표 달성도 실시간 확인              │
└─────────────────────────────────────────────────────────────┘
```

---

## 🧩 시스템 설계 상세

```mermaid
graph TB
    subgraph Client["🖥️ Client (React SPA)"]
        TUI["👨‍🏫 교사 대시보드"]
        SUI["👩‍🎓 학생 채팅<br/>(Canvas JPEG 이미지 압축)"]
    end

    subgraph Firebase["☁️ Firebase Platform"]
        Auth["🔐 Firebase Auth<br/>(Google + Anonymous)"]
        AppCheck["🛡️ Firebase App Check<br/>(reCAPTCHA Enterprise, 선택)"]
        FS["🗄️ Cloud Firestore<br/>(실시간 DB · 압축 이미지 Data URL)"]
        Hosting["🌐 Firebase Hosting<br/>(SPA 배포 · HTTP 보안 헤더)"]
        CF["⚡ Cloud Functions v2 (Node 22)<br/>(목표 분석 · 문맥 감시 · 세션 리포트)"]
    end

    subgraph AI["🤖 AI Engine"]
        AILogic["✨ Firebase AI Logic<br/>(firebase/ai · gemini-3.5-flash-lite)"]
        ServerGenAI["⚡ Google GenAI SDK<br/>(@google/genai · gemini-2.5-flash)"]
    end

    TUI -->|Google 로그인| Auth
    SUI -->|익명 로그인| Auth
    Client -.->|토큰 검증| AppCheck
    TUI -->|방 CRUD, 모니터링| FS
    SUI -->|메시지·압축 이미지 저장/구독| FS
    SUI -->|스트리밍 대화| AILogic
    CF -->|학습목표·문맥 안전 분석| ServerGenAI
    CF -->|세션 리포트 집계| FS
    Hosting -->|정적 배포| Client
```

### 데이터 흐름

```mermaid
sequenceDiagram
    participant S as 👩‍🎓 학생
    participant C as 💻 클라이언트
    participant F as 🗄️ Firestore
    participant G as 🤖 Firebase AI Logic (Gemini)
    participant T as 👨‍🏫 교사

    S->>C: 메시지 (+ 선택 이미지) 입력
    C->>C: 1단계: 금칙어 필터링 & 이미지 JPEG 압축
    alt 금칙어 감지
        C-->>S: ⚠️ 경고 메시지
    else 통과
        C->>F: 학생 메시지 (+ 압축 이미지 Data URL) 저장
        F-->>T: 실시간 모니터링 업데이트
        C->>G: Firebase AI Logic 스트리밍 호출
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
| 📦 Node.js | `v22+` | 프론트엔드 빌드 및 Cloud Functions v2 런타임 |
| 📋 npm | `v10+` | 패키지 매니저 |
| 🔥 Firebase CLI | `v13+` | 배포 도구 |
| 🔑 Google 계정 | — | Firebase 프로젝트 및 Firebase AI Logic 활성화 |

### 1️⃣ 클론 및 설치

```bash
# 저장소 클론
git clone https://github.com/ll7098ll/edu-chat.git
cd edu-chat

# 의존성 설치
npm install
```

### 2️⃣ 환경 변수 설정

프로젝트 루트에 `.env` 파일을 생성합니다 (클라이언트에 Gemini API 키를 넣지 않고 **Firebase AI Logic**을 사용합니다):

```env
# Firebase 설정
VITE_FIREBASE_API_KEY="your-firebase-api-key"
VITE_FIREBASE_AUTH_DOMAIN="your-project.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="your-project-id"
VITE_FIREBASE_STORAGE_BUCKET="your-project.firebasestorage.app"
VITE_FIREBASE_MESSAGING_SENDER_ID="your-sender-id"
VITE_FIREBASE_APP_ID="your-app-id"

# (선택) Gemini 모델 오버라이드 — 기본값: gemini-3.5-flash-lite
VITE_GEMINI_MODEL="gemini-3.5-flash-lite"

# (선택) Firebase App Check (reCAPTCHA Enterprise 사이트 키)
VITE_RECAPTCHA_ENTERPRISE_SITE_KEY="your-recaptcha-enterprise-site-key"
```

### 3️⃣ 개발 서버 실행

```bash
npm run dev
```

브라우저에서 `http://localhost:5173` 접속

### 4️⃣ 린트 · 프로덕션 빌드 & 배포

```bash
# 정적 분석 및 빌드
npm run lint
npm run build

# Firebase 배포 (Hosting · Firestore Rules · Cloud Functions)
firebase deploy
```

---

## 🛠️ 기술 스택

### 프론트엔드

| 기술 | 버전 | 용도 |
|:---|:---:|:---|
| ⚛️ React | `19.2` | UI 프레임워크 |
| 📘 TypeScript | `6.0` | 타입 안전성 |
| ⚡ Vite | `8.4` | 빌드 도구 + HMR + Rolldown 번들 분할 |
| 🎨 Tailwind CSS | `4.2` | 유틸리티 CSS |
| 🧩 shadcn/ui & Base UI | `1.4` | UI 컴포넌트 프리미티브 |
| 🐻 Zustand | `5.0` | 전역 상태 관리 |
| 🧭 React Router | `7.14` | SPA 라우팅 |
| 📊 Recharts & d3-cloud | `3.11` | 데이터 시각화 차트 · 워드클라우드 |
| 📝 react-markdown & KaTeX | `10.1` | 마크다운 및 LaTeX 수식 렌더링 |
| 📸 qr.js | `0.0` | 커스텀 QR코드 생성 (React 19 호환) |
| 🔔 Sonner | `2.0` | 토스트 알림 |

### 백엔드 & 인프라

| 기술 | 용도 |
|:---|:---|
| 🔥 Firebase Auth | 인증 (Google + Anonymous) |
| 🗄️ Cloud Firestore | 실시간 NoSQL 데이터베이스 · 압축 이미지 Data URL 저장 · 멀티탭 오프라인 캐싱 |
| 🛡️ Firebase App Check | reCAPTCHA Enterprise 기반 클라이언트 무결성 보호 (선택) |
| 🌐 Firebase Hosting / Netlify | SPA 정적 배포 · HTTP 보안 헤더(`HSTS`, `X-Frame-Options` 등) 및 에셋 캐싱 |
| ⚡ Cloud Functions v2 (Node 22) | 학습목표 분석(`analyzeGoals`), 문맥 감시(`contextModeration`), 세션 리포트(`sessionReport`) |

### AI & 분석

| 기술 | 모델 | 용도 |
|:---|:---:|:---|
| 🤖 Firebase AI Logic (`firebase/ai`) | `gemini-3.5-flash-lite` (기본, `VITE_GEMINI_MODEL`로 변경 가능) | 클라이언트 API 키 노출 없는 소크라테스식 AI 튜터 스트리밍 |
| ⚡ `@google/genai` (Functions v2) | 서버사이드 분석 | Cloud Functions 목표 달성도·문맥 안전·리포트 생성 |
| 📄 jsPDF | `4.2` | PDF 리포트 생성 |

---

## 📁 프로젝트 구조

```
edu-chat/
├── 📄 .github/workflows/ci.yml      # GitHub Actions 린트 · 빌드 검증 CI
├── 📄 firebase.json                 # Firebase Hosting(보안 헤더·캐싱) · Firestore · Functions 설정
├── 📄 firestore.rules               # Firestore 보안 규칙 (압축 이미지 Data URL 크기/형식 검증 포함)
├── 📄 storage.rules                 # (레거시) 기존 Storage 보안 규칙
├── 📄 netlify.toml                  # Netlify 배포 설정
├── 📄 package.json                  # 의존성 및 스크립트
├── 📄 vite.config.ts                # Vite 8 + Rolldown 번들 코드 분할 설정
├── 📄 tsconfig.json                 # TypeScript 설정
│
├── 📂 src/                          # ── 소스 코드 루트 ──
│   ├── 📄 main.tsx                  # 앱 진입점
│   ├── 📄 App.tsx                   # 라우팅 + Provider 구성
│   ├── 📄 index.css                 # 전역 스타일 + 동적 OKLCH 테마 토큰
│   ├── 📄 shadcn-tailwind.css       # shadcn/ui Tailwind 스타일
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
│   │   ├── 📂 chat/                 #   채팅 말풍선, AI 아바타, 추천 칩, 마이크로 로드맵
│   │   ├── 📂 dashboard/            #   LiveStudentCard, BentoGrid, WordCloud, StatsOverview
│   │   ├── 📂 effects/              #   AuroraBackground, CircularProgress, ConfettiEffect
│   │   ├── 📂 ui/                   #   shadcn/ui + Base UI 기반 컴포넌트
│   │   └── 📂 shared/               #   Navbar, LoadingSpinner, RoleGuard, QRCodeSVG, ShareDialog
│   │
│   ├── 📂 stores/                   # ── Zustand 전역 상태 ──
│   │   ├── 📄 authStore.ts          #   인증 상태 + 로그인/로그아웃
│   │   ├── 📄 roomStore.ts          #   방 CRUD + 학생 관리
│   │   └── 📄 chatStore.ts          #   AI 채팅 + 메시지·이미지 압축 전송 관리
│   │
│   ├── 📂 repositories/             # ── Repository 패턴 (데이터 접근) ──
│   │   ├── 📄 messageRepository.ts  #   메시지 CRUD + 실시간 구독
│   │   └── 📄 roomRepository.ts     #   방 + 학생 CRUD + 구독
│   │
│   ├── 📂 lib/                      # ── 유틸리티 & 설정 ──
│   │   ├── 📂 ai/                   #   AI 어댑터 인터페이스(aiAdapter.ts) & GeminiAdapter
│   │   ├── 📄 firebase.ts           #   Firebase 초기화 (App/AppCheck/Auth/Firestore 멀티탭 캐싱)
│   │   ├── 📄 ai.ts                 #   Firebase AI Logic Singleton Factory (`gemini-3.5-flash-lite`)
│   │   ├── 📄 imageCompressor.ts    #   Firestore 저장용 Canvas JPEG 이미지 압축 (`<= 400KB`)
│   │   ├── 📄 prompts.ts            #   시스템 프롬프트 빌더 (7종 페르소나 Strategy 패턴)
│   │   ├── 📄 bannedWords.ts        #   금칙어 필터링 + 룸코드 생성
│   │   ├── 📄 roomDraft.ts          #   방 생성 임시저장 (localStorage)
│   │   ├── 📄 goalEvaluator.ts      #   학습목표 도달도 평가 유틸리티
│   │   ├── 📄 sentimentAnalyzer.ts  #   감정 상태 분석 유틸리티
│   │   ├── 📄 sessionSummary.ts     #   세션 요약 생성 유틸리티
│   │   ├── 📄 theme.ts              #   교실별 OKLCH 동적 테마 적용
│   │   └── 📄 utils.ts              #   기타 유틸리티
│   │
│   ├── 📂 providers/                # ── React Context Provider ──
│   │   └── 📄 AuthProvider.tsx      #   인증 초기화 보장 Provider
│   │
│   └── 📂 types/                    # ── TypeScript 타입 정의 ──
│       └── 📄 index.ts              #   전체 도메인 타입 (Room, Student, Message...)
│
├── 📂 functions/                    # ── Cloud Functions v2 (Node 22) ──
│   ├── 📂 src/                      #   analyzeGoals.ts, contextModeration.ts, sessionReport.ts
│   ├── 📄 package.json              #   Functions 의존성 (`@google/genai`, `firebase-functions` v7)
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

## 📑 문서 인덱스 (Documentation Hub)

EduChat의 아키텍처 설계, 보안 규칙, 사용자 경험 및 동기화 최적화 내역을 포함한 세부 가이드북입니다. 
아래 카드 테이블을 통해 필요한 문서를 한눈에 탐색할 수 있습니다.

### 🏛️ 1. 아키텍처 & 설계 (System Design)
> 플랫폼의 뼈대와 핵심 동작 원리, 데이터 구조 및 디자인 패턴을 다룹니다.

| 문서명 | 아이콘/키워드 | 핵심 주제 |
| :--- | :---: | :--- |
| **[01. 시스템 아키텍처](./docs/01_architecture.md)** | 📐 `Architecture` | 클라이언트 레이어 계층, 비동기 데이터 흐름, Mermaid 설계도 |
| **[02. 데이터 모델](./docs/02_data_model.md)** | 🗄️ `Data Schema` | Firestore 컬렉션 스키마, 인덱스 구성, 데이터 비정규화 전략 |
| **[03. API 및 서버 설계](./docs/03_api_design.md)** | ⚡ `API & Functions` | Firebase AI Logic(`gemini-3.5-flash-lite`) 및 Cloud Functions v2(Node 22) 서버리스 구조 설계 |
| **[07. 핵심 디자인 패턴](./docs/07_design_patterns.md)** | 🧩 `Design Patterns` | Repository, Strategy, Singleton, Observer 등 디자인 패턴 실증 |

---

### 🛡️ 2. 보안 & 콘텐츠 검증 (Security & Safety)
> 교육 플랫폼으로서의 신뢰성과 학생 프라이버시, AI의 안전한 대화를 지키는 장치입니다.

| 문서명 | 아이콘/키워드 | 핵심 주제 |
| :--- | :---: | :--- |
| **[05. AI 프롬프트 설계](./docs/05_ai_prompts.md)** | 🤖 `Tutor Prompts` | 7종 페르소나별 시스템 프롬프트 및 Socratic 대화 제약 설계 |
| **[06. 보안 계층 설계](./docs/06_security.md)** | 🔐 `DB & Auth Security` | Firestore Security Rules(이미지 Data URL 검증), App Check, 금칙어 2단계 필터링 |

---

### 👨‍🏫 3. 사용자 가이드 & 상세 구현 (User Guides & Implementation)
> 실제 현장에서 교사와 학생이 마주하는 UI 디자인 및 기능 활용 상세서입니다.

| 문서명 | 아이콘/키워드 | 핵심 주제 |
| :--- | :---: | :--- |
| **[04. UI/UX 디자인](./docs/04_ui_design.md)** | 🎨 `Design Tokens` | shadcn/ui 기반 컴포넌트 계층, 테마 색상 및 페이지 와이어프레임 |
| **[09. 세부 기능 명세서](./docs/09_feature_spec.md)** | 📑 `Specs` | 힌트 요청, SOS 도움 요청, 실시간 동기화 등 세부 로직 명세 |
| **[11. 교사 대시보드 가이드](./docs/11_teacher_dashboard_guide.md)** | 📊 `Teacher Manual` | Live Grid 모니터링, 채팅 제어, AI 요약 및 PDF 내보내기 가이드 |

---

### 📈 4. 성능 개선 & 트러블슈팅 (Performance & DevOps)
> 성능 한계를 돌파한 리팩토링 사례와 배포 프로세스, 문제 해결 과정의 실증 기록입니다.

| 문서명 | 아이콘/키워드 | 핵심 주제 |
| :--- | :---: | :--- |
| **[08. 배포 가이드](./docs/08_deployment.md)** | 🚀 `Deployment` | Firebase Hosting(보안 헤더·캐싱) & Netlify 연동, CI/CD 인프라 |
| **[12. 트러블슈팅 가이드](./docs/12_troubleshooting.md)** | 🛠️ `Troubleshoot` | React 19 호환 문제, 마크다운 렌더링 충돌, 에러 순화 대응기 |
| **[13. 동기화/성능 분석 보고서](./docs/13_architecture_optimization_analysis.md)** | 📈 `Performance Audit` | 데이터 꼬임 현상 원인 규명, 개인정보 SNIFFING 리스크 진단 |
| **[14. 동기화/성능 개선 실증 보고서](./docs/14_optimization_walkthrough.md)** | 🏁 `Walkthrough` | 슬라이딩 윈도우, 트랜잭션 Batch, 쿼리 격리 리팩토링 실증 |

---

### 🪵 5. 히스토리 & 개발 일지 (Logs & Changelog)
> EduChat이 완성되기까지의 생생한 개발 역사와 의사결정의 발자취입니다.

| 문서명 | 아이콘/키워드 | 핵심 주제 |
| :--- | :---: | :--- |
| **[10. 상세 개발 로그](./docs/10_development_log.md)** | 🪵 `Dev Log` | 일자별 트러블슈팅 상세기록 및 실시간 모니터링 고도화 과정 |
| **[변경 이력 (Changelog)](./docs/changelog.md)** | 📋 `Versions` | 초기 구축부터 Firebase AI Logic · Firestore 이미지 저장 전환까지 전체 릴리즈 히스토리 |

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

이 프로젝트는 교육 목적으로 개발되었으며 [MIT 라이선스](./LICENSE)에 따라 배포됩니다.

---

<p align="center">
  <strong>Powered by Google Gemini & Firebase</strong><br/>
  <sub>© 2026 EduChat. Built with ❤️ for Education.</sub>
</p>
