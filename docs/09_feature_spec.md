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

# 🧩 09. 세부 기능 명세서 (Feature Specifications)

> EduChat 플랫폼의 핵심적인 사용자 상호작용 및 세부 기능 명세를 다룹니다. 시스템이 지원하는 주요 동작의 조건과 예외 처리(Fallback) 로직을 포함합니다.

---

## 1. 🎓 학생 채팅 (Student Chat) 기능

학생이 AI 튜터와 대화하는 기본 인터페이스입니다.

| 기능명 | Trigger / 조건 | Action / 동작 설명 | UI / 상태 피드백 |
|:---:|:---|:---|:---|
| **실시간 스트리밍** | 학생이 메시지를 전송할 때 | Gemini API의 스트림 모드를 활용해 AI의 답변을 청크(Chunk) 단위로 렌더링합니다. | 마지막 텍스트 블록에 깜빡이는 커서(`▌`) 효과 렌더링. |
| **마크다운 렌더링** | 수식(`$$`), 코드 블록, 볼드체 등 | `react-markdown` 및 `remark-math`를 통해 LaTeX 수식 및 코드 하이라이팅 지원. | 줄바꿈, 텍스트 스타일링, 코드 블록 UI 적용. |
| **멀티모달 이미지** | 📷 파일 첨부 아이콘 클릭 | 이미지를 Base64 형태로 인코딩하여 사용자 텍스트와 함께 프롬프트에 포함해 전송. | 입력창 위에 이미지 썸네일 표시, X 버튼으로 제거 가능. |
| **💡 힌트 요청** | 전구 아이콘 버튼 클릭 | *"이 문제에 대한 힌트를 줘"* 라는 프롬프트를 전송하여, 정답을 주지 않고 방향성만 제시받음. | `[HINT_REQUEST]` 플래그가 전송되며 교사 모니터링 대시보드에 노출. |
| **🆘 도움 요청** | SOS 구조 아이콘 클릭 | 교사에게 명시적으로 도움을 요청하는 신호를 보냅니다. | 시스템 알림이 발생하며, 교사 화면에서 학생 상태가 ⚠️ 로 변경됨. |

---

## 2. 👨‍🏫 교사 대시보드 (Teacher Dashboard)

교사가 전체 수업을 설계하고 모니터링하는 공간입니다.

### 2.1 채팅방 생성 스텝 (Create Room)
- **Step 1 (기본 정보)**: 수업 주제, 과목, 학년 설정.
- **Step 2 (학습 목표)**: 학생이 달성해야 할 세부 목표 설정 (동적 추가/삭제 지원).
- **Step 3 (페르소나)**: 7종의 AI 튜터 페르소나 중 하나를 선택. (예: 🏛️ 소크라테스 봇, 🔍 조사학습 보조 등)
- **Step 4 (최종 확인)**: 모든 설정을 점검한 후 `Room` 문서를 Firestore에 생성.

### 2.2 실시간 브로드캐스팅 (Broadcasting)
| 기능 | 목적 | 노출 형태 (UI) |
|:---:|:---|:---|
| **📢 공지사항 전송** | 수업 중 지시사항, 링크 배포 등 | **에메랄드(Emerald)** 배경색 모달 창 및 텍스트 렌더링. |
| **📝 돌발 퀴즈 전송** | 실시간 이해도 점검 | **인디고(Indigo)** 배경색 모달 창 및 텍스트 렌더링. |

> **Note**: 두 기능 모두 마크다운(Markdown)을 완벽하게 지원하므로 강조 텍스트, 하이퍼링크 삽입이 가능합니다.

---

## 3. 🚨 예외 처리 및 폴백 (Fallbacks)

시스템 안정성과 UX를 보장하기 위해 구축된 예외 처리 로직입니다.

### 3.1 AI API 연결 끊김 방어
- **상황**: 일시적인 네트워크 오류, API Rate Limit (429), 또는 서비스 가용성 문제 (503).
- **로직**: 시스템에서 `{"error": ...}` 형태의 JSON 응답을 캡처하면, 클라이언트 UI 단에서 이를 감지(`cleanContent.includes("AI 오류:")`)합니다.
- **폴백 UI**: 날것의 에러 텍스트 대신, 귀여운 사용자 친화적 문구로 전환됩니다.
  > *"⚠️ 앗, AI 선생님과 연결이 잠시 끊어졌어요. 조금 뒤에 다시 시도해 주세요! 🥲"*

### 3.2 금칙어 및 유해 콘텐츠 차단
- **상황**: 학생이 비속어, 욕설, 유해 키워드를 입력했을 경우.
- **1차 차단**: `bannedWords.ts`에 정의된 500여 개의 정규식/단어 필터링.
- **2차 차단**: 메시지가 AI로 넘어가기 전, Gemini가 자체 Safety Settings(`BLOCK_LOW_AND_ABOVE`)에 의해 응답을 거부.
- **폴백 UI**:
  > *"⚠️ 부적절한 단어가 감지되어 메시지가 전송되지 않았습니다."* (교사 알림 패널에 즉시 보고됨)

---

### 🧭 문서 네비게이터

| 이전 단계 | 홈 | 다음 단계 |
| :---: | :---: | :---: |
| [⬅️ 08_deployment.md](./08_deployment.md) | [🏠 README.md](../README.md) | [➡️ 10_development_log.md](./10_development_log.md) |
