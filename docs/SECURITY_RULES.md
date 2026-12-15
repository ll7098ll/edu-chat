# Firebase 보안 규칙 강화 안내 (`edu-chat`)

## 변경 내용

1. **채팅 이미지 Firestore 압축 저장 전환 및 규칙 검증 (`firestore.rules`)**
   - 채팅 이미지 저장 경로를 Firebase Storage에서 클라이언트 Canvas JPEG 압축(`src/lib/imageCompressor.ts`, `<= 400KB`) 기반 **Cloud Firestore `messages.imageUrl`**로 이전하고 `firebase.json`에서 Storage 구성을 제거했습니다.
   - `firestore.rules`에서 `imageUrl`이 래스터 이미지 Base64 Data URL(`image/jpeg|jpg|png|webp|gif`, `<= 450,000`자) 또는 `http(s)` URL(`<= 2,000`자)인지 검증하여 SVG 등 위험 포맷과 과대 문서 쓰기를 차단합니다. (레거시 `storage.rules` 역시 `allow read: if request.auth != null`로 유지)
2. **Firestore `rooms` 컬렉션 비인증 읽기/통계 수정 차단**
   - 학생이 6자리 방 코드를 입력할 때(`RoomRepository.findByCode`) 쿼리 전에 익명 인증(`signInAnonymously`)을 먼저 획득하도록 보완하고, `rooms`의 `read` 및 `stats` 업데이트에 `request.auth != null`을 강제했습니다.
3. **Firebase Hosting HTTP 보안 헤더 & Firebase AI Logic 전환**
   - `firebase.json`에 `HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`를 적용하고, 클라이언트 Gemini API 키 노출을 없애기 위해 `firebase/ai`(Firebase AI Logic) + App Check(선택) 구조로 전환했습니다.

## 배포 명령어

```bash
firebase deploy --only firestore:rules,hosting
```
