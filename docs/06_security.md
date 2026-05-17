[⬅️ 메인으로 돌아가기](../README.md)

# 🔐 06. 보안 설계

> 인증 전략, Firestore/Storage Rules, 금칙어 필터링, 비용 보호를 설명합니다.

---

## 🔑 인증 전략

```mermaid
graph LR
    subgraph Teacher["👨‍🏫 교사"]
        TG["Google Sign-In<br/><small>신뢰성 있는 식별<br/>추가 비밀번호 불필요</small>"]
    end

    subgraph Student["👩‍🎓 학생"]
        SA["Anonymous Sign-In<br/><small>진입 장벽 제로<br/>코드+닉네임만으로 참여</small>"]
    end

    TG -->|"로그인 시"| TD["teachers/{uid} 문서 생성"]
    SA -->|"입장 시"| SD["rooms/{roomId}/students/{uid} 생성"]
```

| 역할 | 인증 방식 | 이유 | 데이터 |
|:---:|:---|:---|:---|
| 👨‍🏫 교사 | Firebase Auth — Google Sign-In | 신뢰성 있는 교사 식별 | `teachers/{uid}` 자동 생성 |
| 👩‍🎓 학생 | Firebase Auth — Anonymous Sign-In | 진입 장벽 최소화 | `students/{uid}` 입장 시 생성 |

---

## 🛡️ Firestore Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // ⛔ 기본: 모든 접근 차단
    match /{document=**} {
      allow read, write: if false;
    }

    // 👨‍🏫 교사 정보 — 본인만 읽기/쓰기
    match /teachers/{teacherId} {
      allow read, write: if request.auth != null 
                         && request.auth.uid == teacherId;
    }

    // 🏫 채팅방
    match /rooms/{roomId} {
      allow read: if true;                    // 누구나 방 코드로 조회 가능
      allow create: if request.auth != null;  // 인증된 사용자만 생성
      allow update, delete: if request.auth != null 
                            && request.auth.uid == resource.data.teacherId;

      // 👩‍🎓 학생 — 누구나 입장/업데이트, 삭제는 교사만
      match /students/{studentId} {
        allow read, create, update: if true;
        allow delete: if request.auth != null 
          && request.auth.uid == get(/databases/$(database)/documents/rooms/$(roomId)).data.teacherId;
      }

      // 💬 메시지 — 읽기/생성 가능, 수정/삭제 불가 (보존 원칙)
      match /messages/{messageId} {
        allow read, create: if true;
        allow update, delete: if false;       // ⚠️ 메시지 불변성 보장
      }
    }
  }
}
```

### Rules 설계 원칙

| 원칙 | 구현 |
|:---|:---|
| 🔒 **기본 차단** | `match /{document=**} { allow: false }` |
| 🏛️ **교사 전용** | `request.auth.uid == teacherId` |
| 🚪 **학생 개방** | 코드로 방 조회 허용, 익명 입장 허용 |
| 📝 **메시지 불변** | 생성만 허용, 수정/삭제 차단 |

---

## 📦 Storage Security Rules

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /chat_images/{roomId}/{studentId}/{imageId} {
      allow read: if true;
      allow write: if request.resource.size < 5 * 1024 * 1024     // 5MB 제한
                   && request.resource.contentType.matches('image/.*');  // 이미지만
    }
  }
}
```

| 규칙 | 값 | 이유 |
|:---|:---:|:---|
| 📏 **파일 크기** | < 5MB | 대역폭 / 비용 제한 |
| 📸 **파일 타입** | `image/*` | 이미지만 허용 (보안) |
| 🌐 **읽기** | 모두 허용 | 채팅에서 이미지 표시 |

---

## 🚨 금칙어 2단계 필터링

```mermaid
graph TB
    A["💬 학생 메시지 입력"] --> B["🔍 1단계: 클라이언트 키워드 매칭"]
    
    B -->|"❌ 감지"| C["즉시 차단<br/>⚠️ 경고 메시지 표시<br/>Firestore에 flaggedWord 저장"]
    
    B -->|"✅ 통과"| D["Firestore 저장 + AI 응답"]
    
    D --> E["🤖 2단계: Cloud Function AI 문맥 분석<br/>(비동기)"]
    
    E -->|"❌ 유해"| F["flaggedWord 업데이트<br/>👨‍🏫 교사 알림"]
    E -->|"✅ 안전"| G["정상 처리 완료"]

    style B fill:#f59e0b,color:#000
    style E fill:#8b5cf6,color:#fff
    style C fill:#ef4444,color:#fff
    style F fill:#ef4444,color:#fff
    style G fill:#10b981,color:#fff
```

### 1단계: 클라이언트 키워드 매칭

```typescript
// src/lib/bannedWords.ts
const DEFAULT_BANNED_WORDS = [
  "시발", "씨발", "ㅅㅂ", "ㅆㅂ", "개새끼", "ㄱㅅㄲ",
  "병신", "ㅂㅅ", "미친놈", "미친년", "꺼져", "닥쳐",
  "죽어", "자살", "지랄", "ㅈㄹ",
];

// 공백/특수문자 제거 후 매칭 (우회 시도 방어)
const normalized = message.replace(/[\s~!@#$%^&*()...]/g, "");
```

- ⚡ **즉시 실행** (클라이언트)
- 🔤 공백/특수문자 제거 정규화
- 📋 기본 목록 + 교사 커스텀 목록 결합

### 2단계: AI 문맥 분석

- 🤖 Cloud Function에서 비동기 실행
- 📝 문맥 기반 판단 (단어만으로 판단 불가한 경우)
- 📊 카테고리 분류: 욕설/폭력/차별/기타

---

## 💰 비용 보호 전략

| 항목 | 한도 | 보호 방법 |
|:---|:---|:---|
| 🤖 Gemini API | 무료 15 RPM | 경량 모델 (Flash Lite) + MINIMAL thinking |
| 🗄️ Firestore | 읽기/쓰기 일일 한도 | onSnapshot으로 읽기 최소화 |
| 📦 Storage | 5GB 무료 | 이미지 5MB 제한 |
| ⚡ Functions | 동시 실행 제한 | 매 5번째 응답마다만 분석 |
| 💵 전체 | Firebase 예산 알림 | 예산 초과 시 이메일 알림 설정 권장 |

---

### 🧭 다른 문서 둘러보기

- ⬅️ 이전 문서: [05_ai_prompts.md](./05_ai_prompts.md)
- ➡️ 다음 문서: [07_design_patterns.md](./07_design_patterns.md)
- 🏠 [메인 문서로 돌아가기](../README.md)
