[⬅️ 메인으로 돌아가기](../README.md)

# 🚀 08. 배포 가이드

> Firebase Hosting 배포, 환경 설정, 트러블슈팅을 안내합니다.

---

## 📋 사전 요구사항

| 도구 | 설치 | 확인 |
|:---|:---|:---|
| Node.js v20+ | [nodejs.org](https://nodejs.org) | `node --version` |
| Firebase CLI | `npm i -g firebase-tools` | `firebase --version` |

---

## 🚀 배포 단계

```bash
# 1. 빌드
npm run build

# 2. 전체 배포
firebase deploy

# 3. 개별 배포
firebase deploy --only hosting
firebase deploy --only firestore:rules
firebase deploy --only storage
firebase deploy --only functions
```

---

## 🔍 트러블슈팅

| 증상 | 원인 | 해결 |
|:---|:---|:---|
| `403 Forbidden` | API 키 무효 | Google AI Studio에서 키 재발급 |
| `429 Resource Exhausted` | 할당량 초과 | 대기 또는 유료 전환 |
| 빈 화면 (배포 후) | SPA 리라이트 미설정 | `firebase.json` rewrites 확인 |
| Firestore 권한 오류 | Rules 미배포 | `firebase deploy --only firestore:rules` |
| 이미지 업로드 실패 | Storage Rules 미배포 | `firebase deploy --only storage` |

---

### 🧭 다른 문서 둘러보기

- ⬅️ 이전 문서: [07_design_patterns.md](./07_design_patterns.md)
- ➡️ 다음 문서: [09_feature_spec.md](./09_feature_spec.md)
- 🏠 [메인 문서로 돌아가기](../README.md)
