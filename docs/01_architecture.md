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

# 📐 01. 시스템 아키텍처

> EduChat의 전체 시스템 구조와 설계 원칙을 설명합니다.

---

## 🏗️ 전체 아키텍처 개요

EduChat은 **Firebase 기반 서버리스 아키텍처**로 구축된 실시간 교육 플랫폼입니다.

```mermaid
graph TB
    subgraph Clients["🖥️ 클라이언트 (React SPA on Firebase Hosting)"]
        direction LR
        TD["👨‍🏫 교사 대시보드<br/><small>방 생성 · 모니터링 · 분석</small>"]
        SC["👩‍🎓 학생 채팅<br/><small>AI 튜터 대화 · 이미지 첨부</small>"]
    end

    subgraph FirebaseServices["☁️ Firebase Platform"]
        direction TB
        Auth["🔐 Firebase Auth<br/><small>Google Sign-In<br/>Anonymous Sign-In</small>"]
        AppCheck["🛡️ Firebase App Check<br/><small>reCAPTCHA Enterprise (선택)</small>"]
        Firestore["🗄️ Cloud Firestore<br/><small>rooms / students / messages<br/>압축 이미지 Data URL · 실시간 onSnapshot</small>"]
        Hosting["🌐 Firebase Hosting<br/><small>SPA 정적 배포<br/>HTTP 보안 헤더 · CDN 캐싱</small>"]
        Functions["⚡ Cloud Functions v2 (Node 22)<br/><small>학습목표 분석 · 문맥 감시<br/>세션 리포트 생성</small>"]
    end

    subgraph AIEngine["🤖 AI Engine"]
        Gemini["✨ Firebase AI Logic<br/><small>firebase/ai (GoogleAIBackend)<br/>gemini-3.5-flash-lite<br/>스트리밍 응답</small>"]
    end

    TD -->|"Google 로그인"| Auth
    SC -->|"익명 로그인"| Auth
    Clients -.->|"토큰 검증"| AppCheck
    TD <-->|"방 CRUD · 학생 목록<br/>onSnapshot 실시간"| Firestore
    SC <-->|"메시지·압축 이미지 읽기/쓰기<br/>onSnapshot 실시간"| Firestore
    SC -->|"generateContentStream<br/>스트리밍 대화"| Gemini
    Functions -->|"Firestore 트리거"| Firestore
    Functions -->|"분석 요청"| Gemini
    Hosting -.-|"SPA 서빙"| Clients

    style Clients fill:#1e1b4b,color:#e0e7ff,stroke:#6366f1
    style FirebaseServices fill:#1c1917,color:#fef3c7,stroke:#f59e0b
    style AIEngine fill:#0c2340,color:#bfdbfe,stroke:#3b82f6
```

---

## 🔄 핵심 데이터 흐름

### 📨 학생 채팅 플로우

학생이 메시지를 보내고 AI 응답을 받는 전체 과정입니다.

```mermaid
sequenceDiagram
    autonumber
    participant S as 👩‍🎓 학생
    participant BW as 🛡️ 금칙어 필터
    participant FS as 🗄️ Firestore
    participant AI as 🤖 Firebase AI Logic (Gemini)
    participant T as 👨‍🏫 교사 대시보드

    S->>BW: 메시지 + (선택) 이미지 전송
    
    Note over BW: 1단계: 클라이언트<br/>키워드 매칭 필터링
    
    alt ❌ 금칙어 감지
        BW-->>S: ⚠️ "부적절한 표현이 감지되었습니다"
        BW->>FS: 시스템 경고 메시지 저장
        FS-->>T: 🚨 금칙어 알림 (실시간)
    else ✅ 통과
        opt 📷 이미지 첨부 시
            S->>S: Canvas JPEG 압축 (imageCompressor.ts, <= 400KB Data URL)
            S->>S: Base64 inlineData 준비 (Gemini 멀티모달용)
        end
        
        S->>FS: 학생 메시지 저장
        S->>FS: 학생 통계 업데이트 (messageCount++)
        FS-->>T: 📨 새 메시지 알림 (실시간)
        
        Note over S,AI: 대화 히스토리 + 시스템 프롬프트 구성
        
        S->>AI: generateContentStream() 호출
        
        loop 스트리밍 응답
            AI-->>S: chunk.text (실시간)
            S->>S: UI 실시간 렌더링
        end
        
        Note over S: [NEEDS_HELP] 태그 감지 → 제거
        
        S->>FS: AI 응답 저장
        FS-->>T: 📊 대시보드 업데이트 (실시간)
        
        opt 🆘 NEEDS_HELP 감지 시
            S->>FS: student.needsHelp = true
            FS-->>T: 🆘 도움 요청 알림
        end
    end
```

### 👨‍🏫 교사 모니터링 플로우

```mermaid
sequenceDiagram
    autonumber
    participant T as 👨‍🏫 교사
    participant FS as 🗄️ Firestore
    participant CF as ⚡ Cloud Function

    T->>FS: onSnapshot 리스너 등록<br/>(rooms, students, messages)
    
    loop 실시간 업데이트
        FS-->>T: 새 메시지 → 대시보드 갱신
        FS-->>T: 학생 상태 변경 → 목록 갱신
        FS-->>T: 금칙어/도움 요청 → 알림 팝업
    end

    T->>FS: 📝 돌발 퀴즈 전송
    FS-->>FS: messages에 quiz 타입 저장
    Note over FS: studentId: "all" 로 브로드캐스트

    T->>FS: 🔚 세션 종료 (status → 'ended')
    FS->>CF: onDocumentUpdated 트리거
    CF->>CF: 세션 리포트 생성
    CF->>FS: report 문서 저장
    T->>T: 📄 PDF 다운로드 (html2canvas + jspdf)
```

---

## 🧱 프론트엔드 레이어 아키텍처

EduChat의 프론트엔드는 **4개의 명확한 레이어**로 분리되어 있습니다.

```mermaid
graph TB
    subgraph Layer1["📄 Presentation Layer (Pages)"]
        L["Landing"] 
        TL["TeacherLogin"]
        TD["TeacherDashboard"]
        CR["CreateRoom"]
        MR["MonitorRoom"]
        SJ["StudentJoin"]
        SC["StudentChat"]
    end

    subgraph Layer2["🧩 Component Layer"]
        UI["shadcn/ui<br/><small>Button · Card · Dialog · Input<br/>Badge · Tabs · Chart · Progress<br/>+ 11 more</small>"]
        Shared["Shared<br/><small>Navbar · LoadingSpinner<br/>RoleGuard</small>"]
    end

    subgraph Layer3["🐻 State Layer (Zustand Stores)"]
        AS["authStore<br/><small>user · role · isLoading<br/>loginWithGoogle · loginAsStudent</small>"]
        RS["roomStore<br/><small>rooms · currentRoom · students<br/>createRoom · joinRoom · sendQuiz</small>"]
        CS["chatStore<br/><small>messages · isStreaming<br/>sendMessage · subscribeToMessages</small>"]
    end

    subgraph Layer4["🗄️ Data Layer"]
        Repo["Repositories<br/><small>MessageRepository<br/>RoomRepository<br/>StudentRepository</small>"]
        Lib["Libraries<br/><small>firebase.ts · ai.ts<br/>prompts.ts (7종 페르소나 Strategy)<br/>bannedWords.ts</small>"]
    end

    subgraph External["☁️ External Services"]
        FB["Firebase<br/>(Auth · Firestore · Storage)"]
        GM["Gemini AI"]
    end

    Layer1 --> Layer2
    Layer1 --> Layer3
    Layer3 --> Layer4
    Layer4 --> External

    style Layer1 fill:#312e81,color:#e0e7ff
    style Layer2 fill:#1e3a5f,color:#bfdbfe
    style Layer3 fill:#064e3b,color:#d1fae5
    style Layer4 fill:#78350f,color:#fef3c7
    style External fill:#1f2937,color:#f3f4f6
```

### 레이어별 역할

| 레이어 | 디렉토리 | 역할 | 의존성 방향 |
|:---:|:---|:---|:---:|
| 📄 **Presentation** | `pages/` | 라우트 대응 페이지 컴포넌트, 레이아웃 | ↓ |
| 🧩 **Component** | `components/` | 재사용 가능한 UI 블록 | ↓ |
| 🐻 **State** | `stores/` | 비즈니스 로직, 전역 상태 관리 | ↓ |
| 🗄️ **Data** | `repositories/` + `lib/` | 외부 서비스 접근, 데이터 변환 | ↓ |
| ☁️ **External** | Firebase / Gemini | 인프라 서비스 | — |

> 💡 **원칙**: 각 레이어는 자신보다 **아래 레이어만** 참조합니다. 상위 레이어 참조는 금지됩니다.

---

## 🗂️ 상태 관리 전략

EduChat은 데이터 특성에 따라 **4가지 상태 관리 방식**을 사용합니다.

```mermaid
graph LR
    subgraph Zustand["🐻 Zustand (전역)"]
        A["authStore<br/>인증 상태"]
        R["roomStore<br/>방 정보"]
        C["chatStore<br/>채팅 상태"]
    end

    subgraph Firestore["🗄️ Firestore (서버)"]
        FS["onSnapshot<br/>실시간 구독"]
    end

    subgraph Local["⚛️ React (로컬)"]
        US["useState<br/>입력값 · 모달"]
        UR["useRef<br/>스크롤 위치"]
    end

    FS -->|"실시간 sync"| Zustand
    Zustand -->|"렌더링"| Local
```

| 상태 유형 | 관리 방식 | 구체적 예시 |
|:---|:---|:---|
| 🌐 **서버 동기화 상태** | Firestore `onSnapshot` → Zustand | 메시지 목록, 학생 목록, 방 정보 |
| 🐻 **전역 앱 상태** | Zustand Store | 인증 사용자, 현재 방, 스트리밍 상태 |
| ⚛️ **로컬 UI 상태** | React `useState` | 입력값, 모달 열림/닫힘, 탭 선택 |
| 📌 **DOM 참조** | React `useRef` | 채팅 스크롤 위치, 타이머 ID |

---

## 🔒 보안 계층 구조

```mermaid
graph TB
    subgraph L1["🔐 Layer 1: Firebase Auth"]
        GA["Google Sign-In<br/>(교사)"]
        AA["Anonymous Sign-In<br/>(학생)"]
    end

    subgraph L2["🛡️ Layer 2: Firestore Rules"]
        RR["역할 기반 접근 제어<br/>(교사 ↔ 학생 분리)"]
    end

    subgraph L3["📦 Layer 3: Storage Rules"]
        SR["파일 타입 · 크기 제한<br/>(이미지만, 5MB 이하)"]
    end

    subgraph L4["🚨 Layer 4: App-Level Filtering"]
        BW["금칙어 2단계 필터링<br/>(키워드 → AI 문맥 분석)"]
    end

    L1 --> L2 --> L3 --> L4

    style L1 fill:#1e40af,color:#dbeafe
    style L2 fill:#065f46,color:#d1fae5
    style L3 fill:#92400e,color:#fef3c7
    style L4 fill:#991b1b,color:#fee2e2
```

| 계층 | 보호 대상 | 구현 방식 |
|:---:|:---|:---|
| 🔐 **인증** | 사용자 식별 | Firebase Auth (Google + Anonymous) · App Check(선택) |
| 🛡️ **접근 제어** | 데이터 읽기/쓰기 | Firestore Security Rules |
| 🖼️ **이미지 보안** | 첨부 이미지 | 클라이언트 Canvas JPEG 재인코딩(`<= 400KB`) + Firestore Data URL 규칙 검증 |
| 🚨 **콘텐츠 안전** | 유해 콘텐츠 | 키워드 + AI 문맥 분석 2단계 |

---

## ⚡ 성능 최적화 전략

| 영역 | 전략 | 상세 |
|:---|:---|:---|
| 🤖 **AI 인스턴스** | Singleton Factory | Firebase AI Logic (`firebase/ai`) 인스턴스·어댑터 1회 생성 후 재사용 |
| 📡 **실시간 동기화** | Firestore `onSnapshot` | 폴링 없이 서버 푸시 + 멀티탭 IndexedDB 오프라인 캐싱 |
| 🌊 **스트리밍 응답** | `generateContentStream` | 전체 응답 대기 없이 chunk 단위 실시간 렌더링 |
| 📦 **코드 분할** | Vite 8 Rolldown | `firebase`, `charts`, `motion`, `markdown` 벤더 청크 분리 + `React.lazy` |
| 💾 **임시 저장** | localStorage | 방 생성 중간 데이터를 브라우저에 저장 |
| 🧠 **응답 경량화** | `gemini-3.5-flash-lite` | 경량 모델 + `maxOutputTokens: 300`으로 빠른 응답 유지 |

---

### 🧭 문서 네비게이터

| 이전 단계 | 홈 | 다음 단계 |
| :---: | :---: | :---: |
| 🚫 첫 번째 문서 | [🏠 README.md](../README.md) | [➡️ 02_data_model.md](./02_data_model.md) |
