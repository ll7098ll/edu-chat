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
      allow read, write: if request.auth != null && request.auth.uid == teacherId;
    }

    // 🏫 채팅방
    match /rooms/{roomId} {
      // 누구나(인증 여부 무관) 방 코드로 조회하여 입장 가능
      allow read: if true;
      // 생성은 교사 권한이 있는 경우(로그인 상태)
      allow create: if request.auth != null;
      // 수정: 방 생성 교사 또는 stats 필드만 업데이트하는 경우 허용
      allow update: if (request.auth != null && request.auth.uid == resource.data.teacherId) || 
                       request.resource.data.diff(resource.data).affectedKeys().hasOnly(['stats']);
      allow delete: if request.auth != null && request.auth.uid == resource.data.teacherId;

      // 👩‍🎓 학생 서브컬렉션
      match /students/{studentId} {
        // 읽기: 인증된 사용자 (교사 또는 해당 학생)
        allow read: if request.auth != null;
        // 생성: 인증된 사용자이며, 자신의 studentId로만 생성 가능
        allow create: if request.auth != null && request.auth.uid == studentId;
        // 수정: 본인(단, isFrozen 필드는 수정 불가) 또는 방 소유 교사만 가능 (불법 채팅 정지 해제 방지)
        allow update: if request.auth != null && (
                        (request.auth.uid == get(/databases/$(database)/documents/rooms/$(roomId)).data.teacherId) ||
                        (request.auth.uid == studentId && 
                         !request.resource.data.diff(resource.data).affectedKeys().hasAny(['isFrozen']))
                      );
        // 삭제: 방 소유 교사만
        allow delete: if request.auth != null && request.auth.uid == get(/databases/$(database)/documents/rooms/$(roomId)).data.teacherId;
      }

      // 💬 메시지 서브컬렉션
      match /messages/{messageId} {
        // 읽기: 본인의 메시지, 공지사항(all), 또는 방을 생성한 교사 본인만 가능 (in 쿼리 정적 필터 매칭 보장)
        allow read: if request.auth != null && (
          resource.data.studentId in [request.auth.uid, 'all'] || 
          request.auth.uid == get(/databases/$(database)/documents/rooms/$(roomId)).data.teacherId
        );
        // 생성: 교사는 언제든 가능하며, 학생은 방의 전체 Freeze 상태가 아닐 때만 가능 (get 런타임 에러 방지용 null-safe 적용)
        allow create: if request.auth != null && (
          request.auth.uid == get(/databases/$(database)/documents/rooms/$(roomId)).data.teacherId ||
          (request.resource.data.studentId == request.auth.uid &&
           get(/databases/$(database)/documents/rooms/$(roomId)).data.get('isGlobalFrozen', false) != true)
        );
        // 수정: 교사는 모든 수정이 가능하며, 학생은 자신의 메시지 또는 공지사항의 'reaction' 필드만 변경 가능 (무단 내용 훼손 완전 차단)
        allow update: if request.auth != null && (
          request.auth.uid == get(/databases/$(database)/documents/rooms/$(roomId)).data.teacherId ||
          (resource.data.studentId in [request.auth.uid, 'all'] &&
           request.resource.data.diff(resource.data).affectedKeys().hasOnly(['reaction']))
        );
        // 삭제 불가 (보존 원칙)
        allow delete: if false;
      }
    }
  }
}
```

### Rules 설계 원칙

| 원칙 | 구현 |
|:---|:---|
| 🔒 **기본 차단** | `match /{document=**} { allow: false }` |
| 🏛️ **교사 전용** | `request.auth.uid == teacherId`를 통한 관리 권한 획득 |
| 🚪 **학생 개방** | 코드로 방 조회 허용, 익명 입장 허용 |
| ❄️ **실시간 록다운** | `isGlobalFrozen` 및 `isFrozen` 필드 조회를 통한 물리적 작성 차단 |
| 🛡️ **상태 수정 격리** | `affectedKeys().hasOnly(['reaction'])` 및 `!hasAny(['isFrozen'])`로 불법 우회 차단 |
| 📝 **메시지 변조 차단** | 학생은 오직 본인/공지 메시지의 reaction만 업데이트 가능 |

---

## 🖼️ 채팅 이미지 압축 및 Firestore 검증 규칙

현재 EduChat은 별도 Firebase Storage 버킷에 업로드하지 않고, `src/lib/imageCompressor.ts`(`compressImageForFirestore`)가 브라우저 Canvas에서 이미지를 JPEG Data URL(`<= 400,000`자)로 재인코딩하여 SVG 등 위험 포맷을 제거한 뒤 Firestore `rooms/{roomId}/messages` 문서의 `imageUrl` 필드에 저장합니다.

`firestore.rules`는 `imageUrl` 필드를 아래 기준으로 강제 검증합니다 (`storage.rules`는 레거시 파일로 유지되며 `firebase.json` 배포 대상에서 제외됨):

| 규칙 | 값 | 이유 |
|:---|:---:|:---|
| 📏 **최대 길이** | Data URL `<= 450,000`자 / HTTP(S) `<= 2,000`자 | Firestore 문서 1MB 제한 보호 및 대역폭 절감 |
| 📸 **허용 형식** | `data:image/(jpeg\|jpg\|png\|webp\|gif);base64,...` | 래스터 이미지만 허용 (SVG/스크립트 삽입 차단) |
| 🔐 **접근 범위** | 인증된 교사(방 소유자) 및 해당 방 익명 학생 | 비인증 외부 접근 차단 |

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
| 🤖 Firebase AI Logic (Gemini) | 모델별 할당량 | `gemini-3.5-flash-lite` 경량 모델 + `maxOutputTokens: 300` + App Check(선택) |
| 🗄️ Firestore | 읽기/쓰기 일일 한도 | `onSnapshot` 구독 · 멀티탭 오프라인 캐싱 · 이미지 `<= 400KB` JPEG 압축 |
| ⚡ Functions (Node 22) | 동시 실행 제한 | 매 5번째 응답마다만 목표 분석 |
| 💵 전체 | Firebase 예산 알림 | 예산 초과 시 이메일 알림 설정 권장 |

---

### 🧭 문서 네비게이터

| 이전 단계 | 홈 | 다음 단계 |
| :---: | :---: | :---: |
| [⬅️ 05_ai_prompts.md](./05_ai_prompts.md) | [🏠 README.md](../README.md) | [➡️ 07_design_patterns.md](./07_design_patterns.md) |
