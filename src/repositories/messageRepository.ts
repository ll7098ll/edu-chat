import {
  collection,
  addDoc,
  updateDoc,
  doc,
  increment,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Message } from "@/types";

/**
 * Repository 패턴 — Message Firestore 접근 레이어
 *
 * chatStore(비즈니스 로직)와 Firestore(데이터 레이어)를 분리합니다.
 * - 테스트 시 이 Repository만 mock하면 됨
 * - 쿼리 변경이 필요할 때 Store를 건드리지 않아도 됨
 */
export const MessageRepository = {
  /** 학생 메시지 저장 */
  async addStudentMessage(
    roomId: string,
    studentId: string,
    content: string,
    imageUrl?: string
  ): Promise<void> {
    await addDoc(collection(db, "rooms", roomId, "messages"), {
      studentId,
      role: "student",
      content,
      ...(imageUrl && { imageUrl }),
      timestamp: serverTimestamp(),
    });
    await updateDoc(doc(db, "rooms", roomId), {
      "stats.totalMessages": increment(1),
    });
  },

  /** AI 응답 저장 */
  async addAssistantMessage(
    roomId: string,
    studentId: string,
    content: string,
    needsHelpDetected: boolean
  ): Promise<void> {
    await addDoc(collection(db, "rooms", roomId, "messages"), {
      studentId,
      role: "assistant",
      content,
      timestamp: serverTimestamp(),
      metadata: { needsHelpDetected },
    });
    await updateDoc(doc(db, "rooms", roomId), {
      "stats.totalMessages": increment(1),
    });
  },

  /** 시스템 메시지 저장 (경고, 오류 등) */
  async addSystemMessage(
    roomId: string,
    studentId: string,
    content: string,
    flaggedWord?: string
  ): Promise<void> {
    await addDoc(collection(db, "rooms", roomId, "messages"), {
      studentId,
      role: "system",
      content,
      timestamp: serverTimestamp(),
      ...(flaggedWord && { flaggedWord }),
    });
    await updateDoc(doc(db, "rooms", roomId), {
      "stats.totalMessages": increment(1),
    });
  },

  /** 학생별 메시지 실시간 구독 */
  subscribeByStudent(
    roomId: string,
    studentId: string,
    onData: (messages: Message[]) => void
  ): Unsubscribe {
    // 복합 색인(Composite Index) 생성 딜레이 및 인덱스 누락 에러를 원천 차단하기 위해
    // 쿼리에서 orderBy를 제거하고 클라이언트 사이드 메모리 정렬을 수행하여 무조건 즉시 작동되도록 보장합니다.
    const q = query(
      collection(db, "rooms", roomId, "messages"),
      where("studentId", "in", [studentId, "all"])
    );
    return onSnapshot(q, (snapshot) => {
      const all = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as any);
      
      // timestamp 오름차순 정렬 (serverTimestamp 지연 시 Date.now() 또는 fallback 적용)
      all.sort((a, b) => {
        const timeA = a.timestamp?.toMillis?.() ?? (a.timestamp?.seconds ? a.timestamp.seconds * 1000 : Date.now());
        const timeB = b.timestamp?.toMillis?.() ?? (b.timestamp?.seconds ? b.timestamp.seconds * 1000 : Date.now() + 1); // 찰나의 순서 보장
        return timeA - timeB;
      });

      onData(all as Message[]);
    });
  },

  /** 학생 통계 업데이트 */
  async incrementStudentStats(roomId: string, studentId: string): Promise<void> {
    await updateDoc(doc(db, "rooms", roomId, "students", studentId), {
      lastActiveAt: serverTimestamp(),
      "stats.messageCount": increment(1),
    });
  },

  /** 학생 도움 필요 플래그 설정 */
  async flagStudentNeedsHelp(roomId: string, studentId: string): Promise<void> {
    await updateDoc(doc(db, "rooms", roomId, "students", studentId), {
      needsHelp: true,
      flagged: true,
    });
  },

  /** 학생 메시지 반응 업데이트 */
  async updateMessageReaction(
    roomId: string,
    messageId: string,
    reaction: "understood" | "confused"
  ): Promise<void> {
    await updateDoc(doc(db, "rooms", roomId, "messages", messageId), {
      reaction,
    });
  },
};

