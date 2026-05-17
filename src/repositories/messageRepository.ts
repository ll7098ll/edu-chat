import {
  collection,
  addDoc,
  updateDoc,
  doc,
  increment,
  onSnapshot,
  query,
  orderBy,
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
    const q = query(
      collection(db, "rooms", roomId, "messages"),
      orderBy("timestamp", "asc")
    );
    return onSnapshot(q, (snapshot) => {
      const all = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Message);
      onData(all.filter((m) => m.studentId === studentId || m.role === "system"));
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

