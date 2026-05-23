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

---

### 🧭 문서 네비게이터

| 이전 단계 | 홈 | 다음 단계 |
| :---: | :---: | :---: |
| [⬅️ 09_feature_spec.md](./09_feature_spec.md) | [🏠 README.md](../README.md) | [➡️ 11_teacher_dashboard_guide.md](./11_teacher_dashboard_guide.md) |
