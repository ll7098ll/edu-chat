# Firebase 보안 규칙 강화 안내 (`edu-chat`)

## 변경 내용

1. **Storage 학생 채팅 이미지(`chat_images/…`) 비인증 공개 읽기 차단**
   - `storage.rules`의 `allow read: if true`를 `allow read: if request.auth != null`로 변경하여 비인증 외부 접근을 차단했습니다.
   - 앱 내부에서는 업로드 직후 인증된 세션으로 `getDownloadURL`을 호출하므로 기존 채팅 이미지 표시는 그대로 동작합니다.
2. **Firestore `rooms` 컬렉션 비인증 읽기/통계 수정 차단**
   - 학생이 6자리 방 코드를 입력할 때(`RoomRepository.findByCode`) 쿼리 전에 익명 인증(`signInAnonymously`)을 먼저 획득하도록 보완하고, `rooms`의 `read` 및 `stats` 업데이트에 `request.auth != null`을 강제했습니다.

## 배포 명령어

```bash
firebase deploy --only firestore:rules,storage
```
