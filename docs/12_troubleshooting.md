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

### 🧭 문서 네비게이터

| 이전 단계 | 홈 | 다음 단계 |
| :---: | :---: | :---: |
| [⬅️ 11_teacher_dashboard_guide.md](./11_teacher_dashboard_guide.md) | [🏠 README.md](../README.md) | [➡️ 13_architecture_optimization_analysis.md](./13_architecture_optimization_analysis.md) |
