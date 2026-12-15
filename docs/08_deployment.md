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

# 🚀 08. 배포 가이드

> Firebase Hosting 배포, 환경 설정, 트러블슈팅을 안내합니다.

---

## 📋 사전 요구사항

| 도구 | 설치 | 확인 |
|:---|:---|:---|
| Node.js v22+ | [nodejs.org](https://nodejs.org) | `node --version` |
| Firebase CLI | `npm i -g firebase-tools` | `firebase --version` |

> Firebase 콘솔에서 **Firebase AI Logic (Gemini Developer API)**을 활성화해야 클라이언트 스트리밍 대화가 동작합니다. (선택) App Check 사용 시 `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY`를 설정합니다.

---

## 🚀 배포 단계

```bash
# 1. 정적 분석 및 프로덕션 빌드 (GitHub Actions CI와 동일)
npm run lint
npm run build

# 2. 전체 배포 (Hosting · Firestore Rules · Cloud Functions v2)
firebase deploy

# 3. 개별 배포
firebase deploy --only hosting
firebase deploy --only firestore:rules
firebase deploy --only functions
```

`firebase.json`에는 `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` HTTP 보안 헤더와 `/assets/**` 장기 캐싱(`immutable`)이 포함되어 있습니다.

---

## 🔍 트러블슈팅

| 증상 | 원인 | 해결 |
|:---|:---|:---|
| AI 호출 권한/초기화 오류 | Firebase AI Logic 미활성화 또는 App Check 토큰 불일치 | Firebase 콘솔에서 AI Logic 활성화 및 `VITE_GEMINI_MODEL` 확인 |
| `429 Resource Exhausted` | 할당량 초과 | 대기 또는 Blaze 요금제 한도 확인 |
| 빈 화면 (배포 후) | SPA 리라이트 미설정 | `firebase.json` rewrites 확인 |
| Firestore 권한 오류 | Rules 미배포 | `firebase deploy --only firestore:rules` |
| 이미지 첨부 실패 | 압축 후 Data URL 450,000자 초과 또는 비이미지 파일 | 더 작은 래스터 이미지 선택 (`imageCompressor.ts` 자동 압축) |

---

### 🧭 문서 네비게이터

| 이전 단계 | 홈 | 다음 단계 |
| :---: | :---: | :---: |
| [⬅️ 07_design_patterns.md](./07_design_patterns.md) | [🏠 README.md](../README.md) | [➡️ 09_feature_spec.md](./09_feature_spec.md) |
