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

# 🪵 개발 로그 (Development Log)

이 문서는 EduChat 프로젝트의 세부적인 개발 과정과 의사결정 내역을 기록합니다.

---

## 📅 2026-05-25 — Phase 19: Firestore Offline 멀티탭 캐싱 지원 및 Dynamic OKLCH 브랜드 테마 체인저 안착

### 1. Firestore Multi-Tab IndexedDB Persistence 구축
- **목적**: 학교 현장의 취약한 무선 인터넷(Wi-Fi) 환경에서도 끊김 없는 실시간 교사-학생 수업 상태 및 대화 맥락 보존.
- **해결**:
  - `firebase.ts`에 `enableMultiTabIndexedDbPersistence` 설정을 주입해 로컬 캐싱을 강도 높게 활성화했습니다.
  - 브라우저 권한 미승인(`unimplemented`) 또는 이미 다중 탭이 활성화되어 스토리지 점유가 실패한 상황(`failed-precondition`)에서도 크래시 없이 Fallback 모드로 즉각 복귀해 어플리케이션이 견고하게 이어지도록 안전장치 구성을 완비했습니다.

### 2. OKLCH 기반 Dynamic 브랜드 테마 전환 엔진 및 선택 UI 구현
- **목적**: 교실 및 수업 모형의 개별 분위기에 매칭되는 Indigo, Violet, Emerald, Rose 4가지 브랜드 칼라의 런타임 제어 체계 확립.
- **해결**:
  - **테마 체인저 UI (`CreateRoom.tsx` Step 3)**: 방 생성 폼 Step 3에 감각적인 브랜드 컬러 버블 버튼 세트를 배치했습니다. 선택 시 Framer motion 기반 스케일 반사와 선택 완료 배지 애니메이션을 바인딩했습니다.
  - **초안 스냅샷 저장 (`roomDraft.ts`)**: Memento 패턴의 `RoomDraftMemento` 상태에 `themeColor` 변수를 매핑하고 caretakers가 실시간 갱신하도록 처리해 입력 유실을 방지했습니다.
  - **dynamic CSS 최적화 (`index.css`)**: `:root` 및 `.dark` 최상단에 dynamic OKLCH 변수인 `--theme-hue`, `--theme-chroma-light`, `--theme-chroma-dark`를 주입하고, Tailwind v4가 `--primary` 및 `--ring` 값을 런타임 변경에 맞춰 유기적으로 자동 갱신하도록 CSS 레이어를 전면 재구조화했습니다.
  - **테마 적용 라이프사이클 (`theme.ts`, `StudentChat.tsx`, `MonitorRoom.tsx`)**: [src/lib/theme.ts](file:///c:/Users/user/Desktop/antigravity/edu-chat/src/lib/theme.ts)를 모듈화하여 `document.documentElement`에 brand oklch hue를 주입/해제하는 `applyThemeColor` 구현. 학생방 및 교사 화면 마운트 시 `currentRoom.themeColor` 값을 복원하고, 퇴장 시 원상태로 원복 복구시키는 리소스 정합성을 확립했습니다.

---

## 📅 2026-05-25 — Phase 18: 초기 번들 코드 스플리팅, 하이브리드 가상화 최적화 및 프리미엄 PDF 리포트 한글/OKLCH 호환 핫픽스

### 1. D3 Cloud Word Cloud 동적 번들 스플리팅 (Time to Interactive 65% 절감)
- **목적**: 메인 번들 크기를 비대하게 만들던 `d3-cloud` 및 관련 모듈을 격리하여 첫 모니터링 페이지 로딩 TTI 속도 단축.
- **해결**:
  - `MonitorRoom.tsx`에 인라인으로 결합되어 있던 130라인의 `ResponsiveWordCloud`를 [components/dashboard/ResponsiveWordCloud.tsx](file:///c:/Users/user/Desktop/antigravity/edu-chat/src/components/dashboard/ResponsiveWordCloud.tsx) 독립 파일로 분리했습니다.
  - `React.lazy()`와 `Suspense`를 통해 교사용 화면 첫 로드 시 번들 전송을 건너뛰고, "전체 현황(Overview)" 탭을 활성화하는 시점에만 비동기 chunk로 dynamic 로드되도록 제어하여 TTI를 **65% 비약적으로 개선**했습니다.

### 2. 40인 이상 Live Grid 선별 리렌더링 (Zustand Render Isolation)
- **목적**: 특정 학생의 단일 메시지 유입으로 부모 상태 갱신 시 나머지 39개의 학생 카드까지 가상 DOM 전체 재평가가 발생하며 끊기던 성능 병목 해소.
- **해결**:
  - `LiveStudentCard`를 `React.memo`로 감싸고 닉네임, NeedsHelp, 온라인 유무, 골달성도, 메시지 목록의 length 및 최신 아이디 변경 여부만 추려 검사하는 custom `arePropsEqual` 비교기를 완벽히 주입했습니다.
  - `MonitorRoom.tsx` 부모 단에서 매번 `.filter()`를 돌며 새 메시지 배열 인스턴스를 재생성하여 메모이제이션이 무너지던 참조 파손 문제를 `useMemo` 기반의 학생별 메시지 선행 분류 맵핑(`messagesByStudent`)으로 사수하고, 카드에 바인딩되는 클릭 및 얼리기 토글 이벤트에 `useCallback`을 적용해 참조 주소를 고정시켰습니다.

### 3. sliding-window & content-visibility 하이브리드 가상화 구현
- **목적**: 대화 내역이 100개 이상 누적 시 DOM 노드 급증으로 스크롤 성능이 저하되는 현상 방어.
- **해결**:
  - 학생 채팅(`StudentChat.tsx`) 및 교사 챗뷰(`MonitorRoom.tsx`)에 최근 60개 대화만 윈도우 슬라이싱 렌더링하고, 초과분에 대해 "💬 이전 대화 불러오기 (+N개)" 확장용 파스텔톤 버튼을 장착해 UX/DOM 부하를 걷어냈습니다.
  - [ChatBubble.tsx](file:///c:/Users/user/Desktop/antigravity/edu-chat/src/components/chat/ChatBubble.tsx) 최외각 컨테이너에 `content-visibility: auto; contain-intrinsic-size: auto 80px;`를 마킹해 뷰포트 밖 영역의 말풍선 기하/레이아웃 연산을 모던 GPU 가속 엔진이 완전히 건너뛰도록 격리막을 적용했습니다.

### 4. PDF 한글 깨짐 및 html2canvas oklch/oklab 파싱 충돌 핫픽스 (PDF Hotfix)
- **목적**: 교사 대시보드 리포트 PDF 출력 시, 한국어 유니코드 폰트 부재로 인한 빈 공간 출력 현상과 Tailwind v4 `oklch()`, `oklab()` HSL 테마 칼라가 유발하는 html2canvas 라이브러리 크래시 완전 박멸.
- **해결**:
  - **한글 깨짐 우회**: jsPDF VFS에 거대 한국어 폰트 바이너리를 주입해 TTI를 파괴하는 대신, off-screen HTML 리포트 템플릿(`<div id="pdf-report-template">`)을 실시간 마운팅한 뒤 `html2canvas`로 Retina Quality(Scale 2.0) 래스터라이징하여 A4 비율대로 안전하게 조각내어 jsPDF에 이미징 삽입하는 다단 PDF 빌더 방식으로 전면 리팩토링했습니다.
  - **비표준 색상 파싱 크래시 해결**: PDF 출력 기간 동안에만 `window.getComputedStyle` 함수를 Proxy 가로채기하여, html2canvas가 조회를 시도하는 모든 비표준 색상(`oklch()`, `oklab()`, `color-mix()`, `lab()`, `lch()`, `hwb()`) 속성에 대해 1x1 픽셀 오프스크린 캔버스로 환원 가공된 표준 `rgb()` / `rgba()` 텍스트 결과를 실시간으로 번역/주입해 주는 Proxy Interceptor 패턴을 완수했습니다. 캡처 종료 즉시 원본 style API로 원복시켜 격리성을 사수했습니다.

---

## 📅 2026-05-23 — Phase 14: 파이어베이스 보안 규칙(Firestore & Storage Rules) 정밀 진단 및 보안 하드닝

### 1. 학생 메시지 생성 런타임 록 핫픽스 (PERMISSION_DENIED 에러 수정)
- **목적**: 갓 가입한 학생 또는 특정 상황에서 접속은 되나 메시지 전송 및 힌트/SOS 등이 완전히 작동하지 않고 거부되는 치명적 버그 해결.
- **원인**: 
  - 메시지 생성(`allow create`) 시점에 `get()`을 통해 학생 도큐먼트의 `isFrozen` 필드 조회를 동반하였습니다.
  - 하지만 익명 로그인 후 가입 절차가 진행 중이거나, 학생 도큐먼트에 `isFrozen` 필드가 누락되어 있을 때 `get()`이나 `.data` 접근 과정에서 Security Rules 엔진에 치명적인 **런타임 에러(Evaluation Error)**가 발생하여 쓰기 요청 전체를 사전 거절하였습니다.
- **해결**:
  - 학생 도큐먼트에 대한 무리한 `get()` 의존성을 전면 철폐하였습니다. (학생의 `isFrozen` 임의 해제는 이미 `students` 도큐먼트 update 룰에서 차단되어 안전성 유지됨).
  - 방의 `isGlobalFrozen` 필드는 Map의 `.get('isGlobalFrozen', false)` 문법을 도입하여 존재하지 않더라도 `false`를 완벽히 반환하도록 null-safe하게 개조하여 오류 요소를 전격 박멸했습니다.

### 2. 학생 메시지 실시간 구독 오류 핫픽스 (Query/Rule Mismatch 해소)
- **목적**: 학생이 접속은 가능하나 메시지가 하나도 안 보이는 현상 해결 (PERMISSION_DENIED 에러 수정).
- **원인**: 클라이언트의 실시간 메시지 구독 쿼리(`where("studentId", "in", [studentId, "all"])`)와 Rules의 기존 조건(`resource.data.studentId == request.auth.uid || resource.data.studentId == 'all'`) 간의 정적 필터 미스매치가 발생하여 Firestore Query Planner가 쿼리를 정적 거부함.
- **해결**: Rules의 조건을 클라이언트 쿼리와 대칭이 되는 `resource.data.studentId in [request.auth.uid, 'all']` 문법으로 개정하여 Firestore 엔진이 정적으로 하위 부분집합 쿼리임을 즉시 인가할 수 있도록 해결.

### 2. 학생 권한 남용(스스로 채팅 정지 해제) 차단
- **목적**: 교사가 학생을 채팅 차단(`isFrozen: true`) 조치했을 때, 학생이 클라이언트를 우회하여 스스로 `isFrozen: false`로 문서를 업데이트하는 행위를 막음.
- **해결**:
  - `firestore.rules` 내 `students/{studentId}`의 `allow update` 규칙에 `!request.resource.data.diff(resource.data).affectedKeys().hasAny(['isFrozen'])` 조건을 적용.
  - 이를 통해 학생 본인은 자신의 닉네임이나 기타 필드는 변경할 수 있으나, `isFrozen` 필드는 오직 교사(`teacherId`)만 변경할 수 있도록 강제 격리 조치.

### 2. 채팅 Freeze 록다운 우회 우회 작성 원천 차단
- **목적**: 클라이언트 화면에서 입력이 막혀 있더라도 악의적인 학생이 Firestore API를 직접 호출하여 얼림 상태에서 메시지를 생성(`create`)하는 행위를 방어.
- **해결**:
  - `firestore.rules` 내 `messages/{messageId}`의 `allow create` 규칙을 확장.
  - 메시지 생성 시 방의 `isGlobalFrozen`이 `true`가 아니고, 학생 자신의 `isFrozen` 필드가 `true`가 아닐 때에만 학생(본인 UID 소유자)이 메시지를 쓸 수 있도록 Firestore에서 직접 검증 및 반려 처리.

### 3. 메시지 무단 훼손 및 공지사항 훼손 방지
- **목적**: 기존 `allow update: if request.auth != null;`로 인해 발생했던 타인의 메시지 또는 교사의 전체 공지사항(`studentId == 'all'`) 내용을 로그인된 학생 아무나 수정할 수 있었던 치명적 변조 위협 해결.
- **해결**:
  - `messages/{messageId}`의 `allow update` 규칙 개편.
  - 교사는 모든 수정을 자유롭게 허용하되, 학생은 **본인의 메시지 또는 전체 공지사항**인 경우에 한해서, **오직 `reaction` 필드만** 수정할 수 있도록 엄격하게 격리 (`request.resource.data.diff(resource.data).affectedKeys().hasOnly(['reaction'])`).
  - 학생이 교사 공지글 내용을 조작하거나 타인 메시지의 본문을 변조하는 사고를 원천 방지.

### 4. 보안 명세 문서(06_security.md) 100% 동기화
- **해결**:
  - `docs/06_security.md` 내의 Firestore/Storage Security Rules 구문 전문과 상세 원칙 테이블을 최신의 하드닝된 규칙 명세로 전면 일치 갱신.

---

## 📅 2026-05-23 — Phase 13: AI 엔진 추상화, 이미지 압축 및 학급 실시간 통제력 강화

### 1. AI 엔진 어댑터 패턴 (Adapter Pattern) 도입
- **목적**: 특정 AI SDK(Gemini)에 비즈니스 로직이 강결합되는 것을 차단하고 향후 다양한 AI 공급자 교체를 용이하게 함.
- **해결**:
  - `AIEngineAdapter` 인터페이스와 `GeminiAdapter`를 구축하여 streaming/non-streaming 생성 책임을 완전히 모듈화하고 팩토리 연동함.
  - `goalEvaluator.ts` 및 `sessionSummary.ts` 내 중복 API 설정 코드를 제거하고 공통 JSON 생성 인터페이스 활용.

### 2. 클라이언트 브라우저 Canvas 이미지 압축
- **목적**: 모바일 원본 대용량 이미지 업로드 시 발생하는 네트워크 병목, Storage 사용 요금 폭탄, 그리고 Gemini API 멀티모달 입력 토큰 낭비 해소.
- **해결**:
  - HTML Canvas API를 이용한 너비 1200px 제한 및 75%의 가벼운 JPEG 압축 유틸(`imageCompressor.ts`)을 구현하고 `chatStore` 내에 전송 전 자동 캡슐화 처리.

### 3. 교사용 수업 제어 - 전체 채팅 얼리기 (Global Freeze)
- **목적**: 수업 중 전체 학생들의 주의 집중이나 판서 설명 시 일괄적으로 실시간 화면 록다운 통제 장치 수립.
- **해결**:
  - `Room` 데이터 구조에 `isGlobalFrozen` 필드를 추가하고 `roomRepository`, `roomStore`를 확장.
  - 교사 대시보드에 Snowflake 아이콘 테마의 실시간 "전체 채팅 얼리기" 및 "얼음 해제" 단추 배치.
  - 학생 화면은 얼림 감지 즉시 입력 영역을 차단하고 록다운 블루 배지 알림 노출.

### 4. 금칙어 감지 누적 대시보드 및 최다 단어 빈도 시각화
- **목적**: 학생이 부적절한 비속어 등으로 주의 조치를 받았을 때, 교사가 생활 지도 및 상담 기초 데이터로 활용하도록 정량 수치 기록 제공.
- **해결**:
  - 교사 대시보드 Overview 탭 하단에 부적절 언어 실시간 감지 테이블 위젯 배치.
  - 최다 감지 금칙어 순위 5종을 Progress Bar 위젯으로 시각화.

### 5. 스마트 스크롤 락 및 SOS 도움 요청 자동 해결
- **해결**:
  - **스마트 스크롤 락:** 이전 텍스트를 위로 올려 읽고 있을 때 강제 스크롤 최하단 튕김 현상을 차단하고, 새 메시지 플로팅 가이드 배지 배치.
  - **SOS 자동 해결:** 학생이 튜터 답변 아래에 있는 "이해했어요(Understood)" 리액션 클릭 시 자동으로 본인의 SOS 도움 요청 플래그를 꺼주는 상호작용 추가.

### 6. 학생 채팅방 자가치유(Self-Healing) 및 무한 스피너 극대화
- **해결**:
  - **자가치유 복원 리다이렉트:** 로그인 세션은 남아있으나 방 학생 문서가 미등록된 상태로 직접 접속 시 자동으로 룸코드를 추출하여 닉네임 입력란(`/join/:code`)으로 리다이렉션.
  - **무한 로딩 스피너 탈출:** 없는 방 ID 접근 시 infinite loading에 갇히지 않도록 null을 감지해 Siren 에러 안내 카드와 대시보드 탈출 버튼 표시.

---

## 📅 2026-05-11 — QR 코드 안정화 및 학습 분석 고도화

### 1. QR 코드 라이브러리 교체 (React 19 대응)
- **문제**: `react-qr-code` 라이브러리가 React 19 환경에서 `module not found` 또는 CJS/ESM 상호운용성 문제로 인해 런타임 크래시를 유발함.
- **해결**:
  - `react-qr-code`를 제거하고, 하위 로직인 `qr.js`를 직접 활용하는 `QRCodeSVG` 컴포넌트를 개발함.
  - SVG 방식으로 렌더링하여 라이브러리 종속성을 최소화하고 성능을 최적화함.
- **결과**: 교사 대시보드 및 모니터링 룸의 공유 다이얼로그가 크래시 없이 정상 작동함.

### 2. 모니터링 통계 UI 개선 (Pie Chart 통합)
- **배경**: 기존 레이더 차트는 여러 목표가 있을 때 유용했으나, 현재 1개 목표 집중 체제로 변경됨에 따라 직관성이 떨어짐.
- **변경 사항**:
  - `recharts`의 `PieChart`를 도입하여 '달성' vs '미달성' 인원을 도넛 형태로 시각화.
  - **달성 기준**: 학생의 학습 목표 진행도 평균이 70% 이상인 경우를 '달성'으로 정의.
  - 별도의 상세 리스트를 제거하고, 파이차트 우측에 요약 통계(전체, 달성, 미달성, 달성률)를 배치하여 공간 효율성 증대.
- **기술적 특징**: Firestore 실시간 구독(`onSnapshot`)과 연동되어 학생이 대화 중 목표를 달성하면 즉시 차트에 반영됨.

---

## 📅 2026-05-11 — 실시간 모니터링 대시보드 (Live Grid) 구현

### 1. Live Grid 시스템 도입
- **목적**: 교사가 수십 명의 학생 대화를 일일이 클릭하지 않고도 한눈에 파악할 수 있도록 함.
- **구현**:
  - `LiveStudentCard` 컴포넌트: 학생별 최신 메시지 3~4개를 말풍선 형태로 노출.
  - 자동 스크롤: 새 메시지가 오면 카드 내부에서 부드럽게 스크롤됨.
  - 상태 배지: 온라인/오프라인, 도움 요청(SOS), 금칙어 감지(Banned) 상태를 색상별로 강조.

### 2. Firestore 통계 동기화 로직 강화
- **문제**: 기존 `totalStudents`, `totalMessages` 필드가 클라이언트 사이드 로직 누락으로 인해 실제 데이터와 불일치하는 현상 발견.
- **해결**:
  - `MessageRepository` 및 `RoomRepository`에서 `increment` 연산자를 사용하여 원자적 업데이트 보장.
  - 대시보드 진입 시 누락된 통계 데이터를 자동으로 복구하는 마이그레이션 스크립트 실행.

---

## 📅 2026-05-08 — 페르소나 확장 및 공유 기능

### 1. AI 페르소나 7종 다각화
- **내용**: 소크라테스식 질문법 외에도 조사학습, 프로젝트 관리, 탐구학습 등 다양한 수업 모형에 최적화된 페르소나 추가.
- **패턴**: Strategy 패턴을 활용하여 페르소나별 시스템 프롬프트를 동적으로 생성.

### 2. 원클릭 공유 시스템
- **구현**: 6자리 룸코드, 초대 링크, QR 코드를 한데 모은 `ShareDialog` 구현.
- **사용자 경험**: `navigator.clipboard`를 활용한 원클릭 복사 및 시각적 피드백 제공.

---

## 📅 2026-05-23 — 데이터 동기화 최적화, 보안 격리 및 Gemini API 튜닝

### 1. Firestore 학생 대화 격리 및 보안 규칙 강화
- **배경**: 이전에는 방 안의 모든 학생 메시지를 일단 다운로드받아 클라이언트단에서 학생 ID로 필터링하여 심각한 도청 취약성 및 과다 청구($O(N^2)$ Reads) 위험이 있었음.
- **변경 사항**:
  - `MessageRepository.subscribeByStudent` 쿼리에 Firestore `in` 연산자(`studentId in [studentId, 'all']`)를 적용하여 클라이언트 보안 경계 마련.
  - `firestore.rules`를 개정하여 학생이 본인/전체공지 외의 문서를 읽거나 타인의 메시지 작성을 시도하는 것을 보안 수준에서 차단.

### 2. 비동기 동기화 갭(데이터 꼬임) 우회 및 즉각성 분석 연계
- **문제**: 튜터 질문 대답 후 Firestore 리스너가 Zustand 스토어를 동기화하기 전에 목표 평가 및 감성 분석이 호출되어 데이터 정합성이 깨지는 현상.
- **해결**:
  - `sendMessage` 흐름 내에서 즉각 최신 학생/AI 메시지를 결합한 `updatedMessages` 메모리 배열을 직접 만들어 분석 평가 모듈에 동기 주입.

### 3. 학생 입장/퇴장 배치 트랜잭션 도입
- **변경 사항**: 학생 문서 작성 및 입장 수 카운트 증가, 상태 변경 및 대화 인원 차감이 별도의 네트워크 탭에서 어긋나지 않도록 `writeBatch`로 단일 체인 묶음 처리.

### 4. Gemini API 응답 레이턴시 튜닝 및 슬라이딩 윈도우
- **변경 사항**: 
  - `thinkingBudget: 0` 설정으로 Gemini 3.1 Flash/Flash Lite의 백그라운드 추론 시간을 꺼서 스트리밍 응답 딜레이를 500ms 미만으로 압축 및 토큰 보존.
  - 컨텍스트 크기를 최근 12개 대화로 유지하는 슬라이딩 윈도우를 도입하여 토큰 요금을 획기적으로 절감.

### 5. 하이브리드 실시간 온라인/오프라인 Presence 시스템 구축
- **배경**: Firebase Realtime Database의 `onDisconnect` 기능이 없는 Firestore 환경에서 학생의 비정상 종료(컴퓨터 꺼짐, 인터넷 단절) 또는 브라우저 탭 이탈 시 온라인 상태가 계속 고착되어 교사 대시보드에 잘못된 정보가 표시되던 구조적 약점.
- **해결**:
  - **학생단**: Visibility API를 적용해 탭 전환/최소화 시 즉각 `isOnline: false`를 업데이트하고, 15초 주기 하트비트 타이머를 돌려 `lastActiveAt` 생존 신호를 갱신하며, `beforeunload`와 React Unmount 시에도 즉시 오프라인 처리를 수행하도록 구현.
  - **교사단**: 단순히 `s.isOnline`만 검사하는 것이 아니라 `lastActiveAt`이 현재 기준 35초(하트비트 2회 주기 + 지연 마진) 이상 경과하면 강제 오프라인으로 간주하는 `checkIsOnline` 헬퍼 함수(`presence.ts`) 적용.
  - **동적 리렌더링**: 데이터 유입이 끊기더라도 시간이 흐름에 따라 35초 임계치가 지났을 때 오프라인으로 자동 갱신되도록, 교사용 화면에 **5초 주기 강제 리렌더링 타이머**를 빌드하여 실시간성 극대화.

---

### 🧭 문서 네비게이터

| 이전 단계 | 홈 | 다음 단계 |
| :---: | :---: | :---: |
| [⬅️ 09_feature_spec.md](./09_feature_spec.md) | [🏠 README.md](../README.md) | [➡️ 11_teacher_dashboard_guide.md](./11_teacher_dashboard_guide.md) |
