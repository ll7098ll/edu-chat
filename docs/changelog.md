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

# 📋 변경 이력 (Changelog)

> EduChat 프로젝트의 개발 히스토리를 Phase별로 기록합니다.

---

## ✨ Phase 12 — 데이터 동기화 최적화, 보안 격리 및 Gemini API 튜닝 (2026-05-23)

### ⚡ 실시간 데이터 동기화 갭 (데이터 꼬임) 수정
- **비동기 갱신 지연 우회**: 비동기 리스너 반영 속도 지연에 영향을 받지 않고 최신 메시지 내역 기반으로 분석이 연동되도록, `sendMessage` 내에서 로컬 최신 결합 배열(`updatedMessages`)을 직접 생성하고 분석 모듈(`evaluateGoalProgress`, `analyzeMessageHistory`)로 즉시 동기 주입하여 꼬임 현상 원천 해결.

### 🔒 학생 대화 정보 격리 및 보안 규칙 강화
- **메시지 서버사이드 필터링**: `MessageRepository.subscribeByStudent` 쿼리를 Firestore `in` 연산자(`studentId in [studentId, "all"]`) 기반으로 개정하여 클라이언트 측 수동 필터링 구조 철폐. 불필요한 트래픽 로드 방지 ($O(N^2)$ Reads 해소) 및 학생 간 대화 도청 여지 완전 차단.
- **Firestore Rules 개정**: 학생 UID와 문서의 소유자 필드를 매치시켜 타인의 메시지 조회 및 쓰기 접근을 클라우드 데이터베이스 수준에서 격리 제어.

### 🛠️ 데이터 트랜잭션 수립 및 무결성 보장
- **원자적 배치 작업 (`writeBatch`) 적용**: 학생의 입장(`joinRoom`)과 퇴장(`leaveRoom`) 처리가 학생 테이블과 전체 방 통계 카운터에 원자적(Atomic)으로 동시 집계되도록 묶어 수치 데이터 불일치 버그 소거.

### 🤖 Gemini API 레이턴시 극대화 및 토큰 요금 절감
- **추론 활성 수준 제어 (`thinkingBudget: 0`)**: Gemini 3.1 Flash/Flash Lite 모델의 내장 추론 가중치 예산을 꺼 응답 딜레이를 500ms 미만으로 압축하고 비용을 크게 삭감.
- **컨텍스트 슬라이딩 윈도우 도입**: 대화가 길어질수록 쿼리 입력 비용이 기하급수적으로 폭증하던 이슈를 최근 12개 대화 기록만 넘기도록 윈도우 슬라이싱을 씌워 응답 처리 속도 상향 및 토큰 비용 고정.

---

## ✨ Phase 11 — 프로덕션 배포 및 대시보드 UI/UX 완성 (2026-05-17)

### 🚀 배포 인프라 및 트러블슈팅
- **Netlify 프로덕션 배포 완료**: Netlify 호스팅 환경으로 전환 및 무중단 배포 파이프라인 정립
- **UI/UX 플로팅 겹침(Z-Index) 해결**: 알림 센터, Toaster 등 주요 다이얼로그 요소들의 Z-Index 체계를 최적화하여 겹침 문제 전면 해결

### 🎛️ 실시간 통제 및 모니터링 세부 기능 강화
- **채팅 얼리기(Freeze) 기능 도입**: 교사가 개별 학생의 채팅을 일시 정지시킬 수 있는 통제 기능 추가
- **실시간 알림 센터 완성**: 우측 상단 드롭다운 형태의 알림 센터 추가 (SOS 도움 요청, 금칙어 감지 등 한눈에 파악)
- **알림 클릭 라우팅 추가**: 알림 패널에서 학생 클릭 시, 해당 학생의 상세 대화 탭으로 자동 스크롤 및 포커스 이동

### 💅 시스템 알림 및 오류 메시지 렌더링 개선
- **마크다운 렌더링 정상화**: 교사의 브로드캐스트 메시지(공지, 퀴즈)에 붙던 하드코딩 Prefix(`[]`)를 제거하고 `ReactMarkdown`을 교사 화면에도 전면 적용
- **테마 세분화**: 퀴즈는 인디고(Indigo), 공지사항은 에메랄드(Emerald) 배경색을 적용하여 빨간 경고창과 명확히 구분
- **AI 오류 메시지 순화**: 원본 JSON 오류 노출을 원천 차단하고 503 에러 발생 시 사용자 친화적인 메시지("⚠️ 앗, AI 선생님과 연결이 잠시 끊어졌어요...")로 치환

---

## ✨ Phase 10 — QR 코드 안정화 및 학습 분석 시각화 고도화 (2026-05-11)

### 🚀 QR 코드 라이브러리 교체 (React 19 대응)
- **`react-qr-code` 종속성 제거**: React 19의 ESM/CJS 상호운용성 문제로 인한 런타임 크래시 해결
- **`QRCodeSVG` 커스텀 컴포넌트 개발**: 
  - 경량 라이브러리 `qr.js`를 직접 활용하여 SVG 방식의 QR 생성 로직 구현
  - `src/components/shared/QRCodeSVG.tsx` 전역 유틸리티화
  - 라이브러리 의존성을 최소화하여 렌더링 안정성 확보

### 📊 학습 목표 달성 통계 시각화 (Pie Chart)
- **통합 학습 분석 카드**: 기존 레이더 차트와 상세 리스트를 하나로 통합하여 가시성 극대화
- **실시간 도넛 파이차트 도입**:
  - `recharts`의 `PieChart`를 활용하여 '달성' vs '미달성' 인원 비율 시각화
  - **70% 임계치(Threshold) 적용**: 학생별 평균 진행도가 70% 이상일 때 '달성'으로 분류
- **실시간 데이터 바인딩**: Firestore 실시간 구독 데이터를 활용하여 학생의 대화 진행에 따라 차트가 즉시 업데이트

### 🛠️ UI/UX 최적화
- **단일 목표 집중 UI**: 수업 설계 시 학습 목표를 1개로 집중하는 흐름에 맞춰 모니터링 화면의 불필요한 상세 리스트 제거
- **통계 요약 정보 강화**: 전체 학생 수, 달성 인원, 미달성 인원, 달성률을 숫자와 뱃지로 직관적으로 표시

---

## ✨ Phase 9 — UI/UX 개편 & 실시간 모니터링 고도화 (2026-05-11)

### 🎨 모니터링 대시보드 개편 (Live Grid)
- **"실시간 현황" 탭 신설**: 모든 학생의 상태를 바둑판(Grid) 형태로 한눈에 확인
- **`LiveStudentCard` 컴포넌트 추가**:
  - 학생별 최근 3~4개의 대화를 실시간 자동 스크롤 형태로 제공
  - '온라인', '도움 요청', '금칙어 감지' 상태에 따른 시각적 뱃지 및 배경색 강조 처리
- 공유 기능을 별도의 탭에서 버튼형 다이얼로그 호출 방식으로 개선하여 공간 효율성 확보

### 🐛 실시간 통계 버그 수정 & 마이그레이션
- **Firestore 원자적 업데이트 연동**:
  - 방 입장/퇴장 시 `totalStudents` 및 `activeStudents` 실시간 증감(`increment`) 로직 적용
  - 메시지 생성(학생, AI, 시스템) 시 `totalMessages` 실시간 증감 연동 (`MessageRepository`)
- **과거 방 통계 자동 복구 (Migration)**:
  - `TeacherDashboard` 진입 시 과거에 생성되어 통계 필드가 누락된 방들을 감지하고 자동으로 전체 개수를 카운트하여 DB 복구
- `MonitorRoom` Overview 탭의 총 메시지 수를 100% 실시간 동기화되는 `allMessages.length`로 수정

### 🔒 보안 업데이트
- 코드 내 하드코딩된 Gemini API Key 완전 제거
- `VITE_GEMINI_API_KEY` 환경 변수 적용을 통한 보안 강화
- 프로덕션 코드 내 테스트 스크립트 제거

---

## 🔄 Phase 8 — 기능 고도화 & 문서 정비 (2026-05-08)

### ✨ 새 기능

#### 🎭 AI 페르소나 7종 확장
- 기존 3종 (소크라테스 라이트, 다정한 선생님, 엄격한 튜터) 유지
- 새 페르소나 4종 추가:
  - 🏛️ **소크라테스 봇** (`socraticFull`) — 산파법 AI, 절대 정답을 말하지 않음
  - 🔍 **조사학습 보조** (`research`) — 검색 키워드·출처 검증·요약 프레임 가이드
  - 📋 **프로젝트 매니저** (`project`) — 단계별 접근·브레인스토밍·역할분담 촉진
  - 🧭 **탐구학습 탐험가** (`conceptExplorer`) — 사실→개념→원리 도출 유도
- `PERSONA_LIST` 메타데이터 배열 추가 (UI 렌더링용, emoji 포함)
- CreateRoom 페르소나 선택 UI: 3-컬럼 → 2-컬럼 그리드, 이모지 표시

#### 📤 QR코드 / 링크 공유 다이얼로그
- 교사 대시보드에 `ShareDialog` 컴포넌트 추가
- 공유 진입점 2곳:
  - 방 카드 호버 시 나타나는 "공유" 버튼
  - 드롭다운 메뉴의 "공유하기" 항목
- 공유 다이얼로그 구성:
  - 📱 QR코드 자동 생성 (`qr.js`, 180px, Level M)
  - 🔑 6자리 입장 코드 (큰 글씨 + 원클릭 복사)
  - 🔗 입장 링크 (원클릭 복사)
  - ✅ 복사 성공 시 체크 아이콘 피드백 (2초간)

### 🔧 기술 변경
- `src/lib/prompts.ts` — `PersonaType` 유니온 타입 7종으로 확장
- `src/lib/prompts.ts` — `PERSONA_LIST` export 추가
- `src/pages/CreateRoom.tsx` — `PERSONA_LIST` import, 동적 렌더링
- `src/pages/TeacherDashboard.tsx` — `ShareDialog` 컴포넌트, QR코드 import

### 📚 문서 전면 재작성
- `README.md` — 배지, Mermaid 다이어그램, 기능 테이블, 라우팅 맵 추가
- `docs/README.md` — 문서 인덱스 + 사용자 여정 다이어그램
- `docs/01_architecture.md` — 시스템 구성도, 데이터 흐름, 레이어 아키텍처
- `docs/02_data_model.md` — ER 다이어그램, 스키마 상세, 인덱스, 비정규화
- `docs/03_api_design.md` — Gemini SDK 호출 패턴, Cloud Functions, 에러 핸들링
- `docs/04_ui_design.md` — 7개 페이지 와이어프레임, 공유 다이얼로그, 페르소나 선택 UI
- `docs/05_ai_prompts.md` — 7종 페르소나 상세 (원칙, 대화 예시, 비교표)
- `docs/06_security.md` — 인증, Firestore/Storage Rules, 금칙어 필터링, 비용 보호
- `docs/07_design_patterns.md` — Singleton, Strategy(7종), Repository, Provider, Observer
- `docs/08_deployment.md` — 배포 가이드 + 트러블슈팅

---

## ✅ Phase 7 — 고도화 (2026-05-05)

- 🤖 Gemini SDK `@google/genai` + `gemini-3.1-flash-lite` 마이그레이션
- 🧠 `thinkingConfig: { thinkingLevel: "MINIMAL" }` 경량 추론 모드
- 🖼️ 멀티모달 지원 (이미지 첨부 → Base64 → Gemini 전송)
- 📄 PDF 세션 리포트 (html2canvas + jspdf)
- 🎭 페르소나 Strategy 패턴 도입 (3종)
- 🗄️ Repository 패턴 도입 (MessageRepository, RoomRepository)
- 🏭 Singleton Factory 패턴 (AI 인스턴스)

---

## ✅ Phase 6 — 배포 & 호스팅 (2026-05-04)

- 🌐 Firebase Hosting 배포
- 🔒 Firestore Security Rules 정식 배포
- 📦 Storage Rules 배포 (이미지 5MB 제한)
- ⚡ Cloud Functions v2 배포

---

## ✅ Phase 5 — 학습 분석 & 퀴즈 모드 (2026-05-04)

- 📊 학습목표 달성도 분석 (Cloud Function + Gemini)
- 📝 돌발 퀴즈 브로드캐스트 (`studentId: "all"` messages)
- 📈 Recharts 학습 분석 차트 (Bar/Radar)
- 📄 세션 리포트 생성 + PDF 다운로드

---

## ✅ Phase 4 — 교사 모니터링 대시보드 (2026-05-04)

- 👁️ 실시간 모니터링 화면 (`/monitor/:roomId`)
- 👥 학생 목록 (온라인/오프라인/도움필요 상태)
- 💬 학생별 대화 미리보기
- 🚨 금칙어 감지 · 도움 요청 실시간 알림
- 🔗 QR코드 공유 (MonitorRoom)

---

## ✅ Phase 3 — 채팅방 CRUD & 핵심 채팅 (2026-05-04)

- 🏠 채팅방 CRUD (생성/수정/삭제)
- 💬 AI 튜터 채팅 (스트리밍 응답)
- 🛡️ 금칙어 2단계 필터링 (키워드 + AI 문맥)
- 📷 이미지 첨부 (Firebase Storage)
- 💡 힌트 요청 기능
- 🆘 도움 요청 → 교사 알림

---

## ✅ Phase 2 — 인증 & 라우팅 (2026-05-03)

- 🔐 Firebase Auth (Google + Anonymous)
- 🧭 React Router SPA 라우팅 (7개 페이지)
- 🔌 AuthProvider (인증 초기화 보장)
- 🛡️ RoleGuard (역할 기반 접근 제어)

---

## ✅ Phase 1 — 프로젝트 초기화 (2026-05-03)

- ⚛️ React 19 + TypeScript 6 + Vite 8
- 🎨 Tailwind CSS 4 + shadcn/ui 설치
- 🔥 Firebase 초기화 (Auth, Firestore, Storage)
- 🐻 Zustand 스토어 구조 설계
- 📁 프로젝트 디렉토리 구조 확립

---

### 🧭 문서 네비게이터

| 이전 단계 | 홈 | 다음 단계 |
| :---: | :---: | :---: |
| [⬅️ 14_optimization_walkthrough.md](./14_optimization_walkthrough.md) | [🏠 README.md](../README.md) | 🚫 마지막 문서 |
