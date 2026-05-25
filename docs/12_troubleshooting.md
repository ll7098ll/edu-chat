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

# 🛠️ 트러블슈팅 가이드 (Troubleshooting Guide)

이 문서는 EduChat 운영 과정에서 발생할 수 있는 일반적인 문제와 그에 대한 해결책, 그리고 시스템에 내장된 예외 처리(Fallback) 로직을 설명합니다.

---

## 1. 🤖 AI API 연동 오류 및 응답 지연

### 문제 증상
- AI가 응답을 생성하지 않고 로딩 인디케이터만 돌아가거나 아무런 응답 텍스트가 반환되지 않는 경우
- 콘솔에 `429 Too Many Requests` 또는 `503 Service Unavailable` 등의 에러가 찍히는 경우

### 내장된 예외 처리 (Fallback) 로직
- 시스템은 예기치 않은 오류 발생 시, 복잡한 JSON 응답 에러를 노출하지 않고 사용자 친화적인 메시지로 변환합니다.
- `AI 오류:`라는 문자열이 메시지 스트림에 포함될 경우, UI 단(`ChatBubble`, `LiveStudentCard`)에서 이를 감지하여 다음과 같은 귀여운 폴백 메시지로 대체합니다.
  - **"⚠️ 앗, AI 선생님과 연결이 잠시 끊어졌어요. 조금 뒤에 다시 시도해 주세요! 🥲"**

### 해결 방안
- 선생님은 즉시 전체 공지 메시지를 보내 학생들을 안심시킬 수 있습니다.
- 일정 시간 대기 후 다시 시도하면 `Gemini AI API` 서버의 상태가 정상화됩니다.

---

## 2. 📄 마크다운(Markdown) 렌더링 문제

### 문제 증상
- 교사가 보낸 공지사항이나 퀴즈가 학생 및 교사의 대화 기록 창에서 마크다운 문법(예: `**굵은 글씨**`) 그대로 텍스트로 노출되는 경우

### 시스템 조치 완료 사항
- 과거에는 메시지 발송 시 `**[선생님의 공지]**` 와 같은 Prefix를 하드코딩하여 덧붙이면서 React Markdown 플러그인 설정과 충돌이 발생했습니다.
- **현재 해결됨**: Prefix 문자열을 제거하고, `msg.type` 필드를 `"notice"` 및 `"quiz"`로 명확히 분리하여 `ReactMarkdown` 컴포넌트를 통해 안전하게 렌더링합니다. 교사 대시보드 미리보기 및 학생 챗봇 UI 모두에 패치되었습니다.

---

## 3. 🖥️ UI 요소 겹침 (Layout Z-Index 충돌)

### 문제 증상
- 우측 상단의 `알림 센터(Notification Center)` 팝업을 열었을 때, 상단 내비게이션 헤더 등 플로팅 요소에 의해 가려지는 현상.
- 전역 알림(Toaster) 메시지가 다른 헤더 요소 위를 덮거나 너무 상단에 위치해 화면을 방해하는 현상.

### 해결 및 구조 설계 가이드
- **팝업 컴포넌트(Z-Index)**: 모달 및 드롭다운의 `z-index`는 Tailwind CSS 설정 시 `z-50` 이상으로 통일하여 헤더(`z-40`)보다 무조건 상위에 위치하도록 구성했습니다.
- **Toaster 위치 변경**: 사용자의 메인 시야를 방해하지 않기 위해 `App.tsx`에서 Toaster의 기본 위치를 `bottom-right`로 영구 고정했습니다.

---

## 4. 🗄️ Firestore 권한 에러 (Firebase Rules)

### 문제 증상
- 학생이 입장(Join) 화면에서 `code`를 입력하고 접속하려 할 때 멈추거나 콘솔에 `Missing or insufficient permissions` 에러가 발생하는 경우.

### 원인 및 해결 방안
- Firebase 인증(Anonymous Auth)이 제대로 활성화되지 않았거나 `firestore.rules`에서 읽기/쓰기 권한이 제한되었기 때문입니다.
- Firebase 콘솔에서 **Authentication > Sign-in method** 메뉴로 이동하여 **익명(Anonymous)** 로그인을 반드시 활성화해야 합니다.
- 또한 `.env` 파일의 Firebase 관련 환경 변수들이 제대로 설정되었는지 확인하세요.

---

---

## 5. 📄 PDF 내보내기 시 한글 깨짐 및 빈 폰트 블록 (Korean Blank Blocks)

### 문제 증상
- 교사 대시보드(`MonitorRoom.tsx`)에서 PDF 내보내기 버튼을 누르고 보고서를 다운받았을 때, 한글로 작성된 학생의 닉네임, 학습 목표, 그리고 AI 진단 내용 전체가 보이지 않고 빈 공간(Blank Blocks)으로 깨져 나오거나 사각형 블록으로 출력되는 현상.

### 원인
- `jsPDF` 라이브러리의 기본 폰트(`Helvetica`, `Times` 등)는 Latin-1 문자 집합만 제공하므로 CJK(한국어, 중국어, 일본어) 및 유니코드 문자를 출력할 수 없습니다. 
- jsPDF 내부에 수십 MB에 달하는 커스텀 한국어 폰트 바이너리(VFS)를 직접 임베딩하면 초기 JS 로드 파일 용량이 비정상적으로 커져 TTI(Time to Interactive)가 약 2초 이상 지연되는 추가적인 성능 저하가 동반됩니다.

### 해결 및 구조 설계 가이드
- **오프스크린 HTML 템플릿 + html2canvas 다단 렌더링 도입**:
  - 한국어와 CSS 스타일을 브라우저의 기본 폰트 렌더링 엔진으로 완벽하게 처리하기 위해, 화면에 직접 보이지 않고 백그라운드에만 임시 배치되는 오프스크린 HTML 리포트 템플릿(`<div id="pdf-report-template">`)을 장착했습니다.
  - PDF 내보내기 동작 시점에만 이를 렌더링한 후 `html2canvas`로 2배 고해상도(Retina Quality) 래스터라이징하여 Canvas 이미지(`imgData`)를 생성하고, `jsPDF`가 이를 mm 단위 A4 규격에 맞춰 각 페이지 높이마다 가로/세로 비율을 유지하며 멀티 페이지로 자동 조각내어 삽입하게 구현했습니다. 이로써 단 1KB의 추가 폰트 용량 추가 없이 완벽하고 아름다운 한글 출력을 사수했습니다.

---

## 6. 📄 PDF 내보내기 클릭 시 무반응 또는 html2canvas OKLCH/OKLAB 분석 크래시

### 문제 증상
- 교사 대시보드에서 PDF 내보내기 버튼을 클릭했을 때 로딩 알림 토스트("리포트를 고해상도 PDF로 준비하고 있습니다...")만 뜬 후 파일이 저장되지 않고 무반응 상태에 빠지거나, 브라우저 개발자 도구 콘솔에 다음과 같은 크래시 에러가 기록되는 경우:
  - `PDF export failed: Error: Attempting to parse an unsupported color function "oklch"`
  - `PDF export failed: Error: Attempting to parse an unsupported color function "oklab"`

### 원인
- **Tailwind CSS v4**가 테마 및 변수의 기본 색상을 현대식 `oklch()` 및 `oklab()` 기반 함수 컬러로 컴파일하고, 모던 브라우저가 computed style 요청 시 해당 값을 가공 없이 그대로 반환하기 때문입니다.
- `html2canvas` 캡처 엔진의 CSS 분석 모듈은 오직 표준 `rgb()`, `rgba()`, `hsl()`, `hex` 규격만 해석할 수 있어, `oklch` 또는 `oklab`을 만나는 즉시 스타일 파싱 도중 예외를 던지며 자바스크립트 스레드를 정지시켰던 것입니다.

### 해결 및 구조 설계 가이드
- **1x1 오프스크린 캔버스 변환기 & ES6 Proxy computedStyle 가로채기 도입**:
  - `html2canvas`가 엘리먼트 스타일을 조회할 때 브라우저 native 그래픽 엔진을 사용해 표준 색상 값으로 런타임 번역해 주도록 인터셉트 모듈을 구축했습니다.
  - PDF 렌더링 기간 동안에만 `window.getComputedStyle` 함수를 가로채는 **ES6 Proxy**를 동적으로 마킹하여, `html2canvas`가 특정 스타일 및 `getPropertyValue`를 읽을 때 `oklch`, `oklab`, `color-mix` 등 현대적 색상 공간을 native 캔버스 2D 컨텍스트에 덧칠하여 변환된 표준 `rgb()`/`rgba()` 문자열로 변환해 반환합니다.
  - 캡처가 끝나는 `finally` 구문에 `window.getComputedStyle = originalGetComputedStyle`로 완벽 원복하여 앱 전체의 안전성을 철저히 사수했습니다.

---

### 🧭 문서 네비게이터

| 이전 단계 | 홈 | 다음 단계 |
| :---: | :---: | :---: |
| [⬅️ 11_teacher_dashboard_guide.md](./11_teacher_dashboard_guide.md) | [🏠 README.md](../README.md) | [➡️ 13_architecture_optimization_analysis.md](./13_architecture_optimization_analysis.md) |
