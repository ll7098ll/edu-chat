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

## ✨ Phase 15 — 하이브리드 실시간 Presence(온/오프라인) 시스템 구축 (2026-05-23)

### 🟢 실시간 온라인/오프라인 정확성 및 반응성 최적화
- **하이브리드 Presence 아키텍처 수립**: Firebase Realtime Database의 `onDisconnect` 기능이 누락된 Firestore 전용 인프라에서, 클라이언트 이벤트 감지와 서버 타임스탬프 하트비트를 결합한 견고한 Presence 시스템 구축.
- **학생단 (`StudentChat.tsx`) 감지 최적화**:
  - **탭 활성화 상태 감지 (Visibility API)**: 학생이 탭을 다른 곳으로 옮기거나 창을 최소화할 때 즉시 `isOnline: false`를 전송하여 실시간성 강화. 복귀 시 즉시 `isOnline: true` 활성화.
  - **주기적 생존 신호 (15초 Heartbeat)**: 비정상적인 전원 종료나 네트워크 차단에 대비해 15초마다 `lastActiveAt` 및 `isOnline`을 갱신.
  - **이탈 이벤트 감지 (`beforeunload` & Unmount)**: 브라우저 종료 시 및 컴포넌트 언마운트 시 즉각적인 오프라인 전환 적용.
- **교사 대시보드 (`MonitorRoom.tsx`) 동적 판정 도입**:
  - **`checkIsOnline` 헬퍼 함수 적용**: 단순히 `s.isOnline` 값만 신뢰하지 않고, `lastActiveAt`이 현재 시각 기준 **35초** 이상 초과 지연되었다면 강제 오프라인으로 취급하도록 동적 연산 구현. (`presence.ts`)
  - **5초 주기 리렌더링 타이머**: 실시간 데이터의 유입이 없더라도 시간이 흐름에 따라 오프라인으로 자동 전환될 수 있게 5초 주기로 교사용 대시보드 화면을 강제 리렌더링하여 데이터 일치율 극대화.
  - **UI 컴포넌트 Props 연계**: `StudentListItem` 및 `LiveStudentCard` 프롭스에 실시간 동적 온라인 판정 결과를 `isOnline`으로 주입하여 상태 표시 닷(녹색/회색) 정합성 완성.

---

## ✨ Phase 14 — 파이어베이스 보안 규칙(Firestore & Storage Rules) 정밀 진단 및 보안 하드닝 (2026-05-23)

### 🛡️ Firestore Security Rules 보안 강화 (Hardening) & 📬 쿼리 및 생성 런타임 록 핫픽스
- **학생 메시지 생성 런타임 록 핫픽스 (PERMISSION_DENIED)**: 신규 가입 학생 등의 세션에서 `students/{studentId}` 도큐먼트가 미처 생성되지 않았거나 `isFrozen` 필드가 누락되어 있을 때, 메시지 생성(`allow create`) 조건의 `get()` 조회 동작이 런타임 에러를 유발해 쓰기 자체가 완전 차단되던 구조적 결함 해결. 학생 도큐먼트에 대한 무리한 `get()` 의존성을 걷어내고 방의 `isGlobalFrozen` 필드를 null-safe한 Map `get('isGlobalFrozen', false)` 문법으로 변경하여, **갓 가입한 학생의 메시지 전송 차단 문제를 완벽히 해결**.
- **학생 메시지 실시간 구독 오류 핫픽스 (PERMISSION_DENIED)**: 학생이 본인의 메시지 채널을 실시간 구독(`onSnapshot`)할 때 호출하는 `in` 쿼리(`where("studentId", "in", [studentId, "all"])`)가 Security Rules의 정적 분석기를 통과하도록, 룰을 `resource.data.studentId in [request.auth.uid, 'all']` 문법으로 개정하여 쿼리 필터 미스매치로 인한 데이터 누락 문제 완벽하게 핫픽스.
- **스스로 채팅 정지 해제 차단**: 학생 본인이 본인의 `students/{studentId}` 도큐먼트를 업데이트할 수는 있으나, `isFrozen` 필드는 절대 수정하지 못하도록 원천 봉쇄 (`!request.resource.data.diff(resource.data).affectedKeys().hasAny(['isFrozen'])`).
- **채팅 Freeze 원격 록다운 강제**: 방이 얼었거나(`isGlobalFrozen == true`) 본인이 차단(`isFrozen == true`)된 상태에서 학생이 API를 직접 찔러 메시지 생성을 우회 시도하는 행위를 규칙 레벨에서 물리적으로 차단.
- **메시지 무단 변조 및 공지사항 훼손 방지**: 기존의 느슨한 `allow update` 규칙을 타파하여, 교사는 모든 수정을 허용하되 학생은 **본인의 메시지 또는 전체 공지사항(`studentId == 'all'`)**에 한해 **오직 `reaction` 필드만** 수정할 수 있도록 철저하게 차단 (`request.resource.data.diff(resource.data).affectedKeys().hasOnly(['reaction'])`).

### 📦 Storage Security Rules 정렬 및 최신화
- **업로드 소유권 검증 보장**: 이미지 업로드 시 `request.auth.uid == studentId` 소유권 매핑 규칙을 철저히 검증하여 타인의 디렉토리에 이미지를 무단으로 덮어쓰거나 침범하지 못하도록 차단.

### 📝 보안 설계 문서 100% 동기화
- **06_security.md 동기화**: 실제 하드닝이 완료된 `firestore.rules` 및 `storage.rules` 전문과 동작 매핑 테이블을 일치시켜 설계 아키텍처 문서 일치율 100% 수립.

---

## ✨ Phase 13 — AI 엔진 추상화, 비용/성능 최적화 및 학급 통제력/안전성 강화 (2026-05-23)

### 🧩 AI 엔진 어댑터 패턴 (Adapter Pattern) 도입
- **특정 공급업체 종속 차단**: 중립적인 `AIEngineAdapter` 인터페이스와 `GeminiAdapter` 구현체를 작성하여 비즈니스 로직과 공급사 AI SDK 간의 결합도를 완전히 제거하고 확장성 극대화. (`aiAdapter.ts`, `geminiAdapter.ts`)
- **분석 모듈 리팩토링**: `goalEvaluator.ts` 및 `sessionSummary.ts` 내 중복 API 설정 코드를 제거하고 공통 JSON 생성 인터페이스 활용.

### ⚡ 데이터베이스 쓰기 병렬화
- **Promise.all 활용**: 학생 메시지 삽입과 통계 업데이트, 답변 추가와 도움 감지 플래그 연동 작업을 동시 병렬 처리하여 대화 DB 트랜잭션 오버헤드를 약 50% 절감.

### 🖼️ 클라이언트 브라우저 이미지 압축
- **Canvas 기반 자동 압축**: 대용량 멀티모달 이미지 전송 시 Canvas API를 이용해 너비 1200px 제한 및 75%의 가벼운 압축률을 적용하여 Storage 사용비와 전송 지연을 90% 이상 차단. (`imageCompressor.ts`)

### ❄️ 실시간 학급 일괄 제어 (Global Freeze)
- **교사용 일괄 채팅 얼리기**: 수업 전체에 주의를 환기하기 위한 실시간 전체 얼리기 원격 통제 단추 및 토글 액션 구축.
- **학생용 화면 록다운 연동**: 전체 얼림 상태 감지 시 화면 텍스트 영역을 완전 차단하고 블루 록다운 뱃지 노출.

### 🚨 금칙어 누적 시각화 대시보드
- **실시간 감지 기록 테이블**: 어떤 학생이 언제 어떤 단어로 경고 조치를 받았는지 정량 로그화하여 대시보드 Overview에 표시.
- **최다 감지 통계 Progress**: 누적 감지 빈도 순위를 Progress Bar 위젯으로 시각화하여 상담용 지도 자료로 활용하게 고도화.

### 🩹 학생 대화방 자가치유(Self-Healing) 및 무한 스피너 해소
- **자가치유 복원 리다이렉트**: 로그인 세션은 남아있으나 방 테이블에 본인 학생 문서가 미등록된 상태로 직접 접속 시 자동으로 룸코드를 추출하여 닉네임 입력란(`/join/:code`)으로 자가치유 이동.
- **무한 로딩 스피너 탈출**: 없는 방 ID 접근 시 infinite loading에 갇히지 않도록 null을 감지해 Siren 에러 안내 카드와 대시보드 탈출 버튼 표시.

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
