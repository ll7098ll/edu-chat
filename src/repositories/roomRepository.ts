import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  increment,
  type FieldValue,
  type Unsubscribe,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { signInAnonymously } from "firebase/auth";
import type { Room, Student } from "@/types";

/**
 * Repository 패턴 — Room Firestore 접근 레이어
 *
 * roomStore(비즈니스 로직)와 Firestore(데이터 레이어)를 분리합니다.
 */
export const RoomRepository = {
  /** 방 생성 */
  async create(roomData: Omit<Room, "id" | "createdAt"> & { createdAt: Room["createdAt"] | FieldValue }): Promise<string> {
    const docRef = await addDoc(collection(db, "rooms"), roomData);
    return docRef.id;
  },

  /** 교사 방 목록 실시간 구독 */
  subscribeByTeacher(
    teacherId: string,
    onData: (rooms: Room[]) => void
  ): Unsubscribe {
    const q = query(collection(db, "rooms"), where("teacherId", "==", teacherId));
    return onSnapshot(q, (snapshot) => {
      const rooms = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Room);
      rooms.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      onData(rooms);
    });
  },

  /** 방 상태 실시간 구독 */
  subscribeOne(roomId: string, onData: (room: Room | null) => void): Unsubscribe {
    return onSnapshot(doc(db, "rooms", roomId), (snapshot) => {
      if (snapshot.exists()) {
        onData({ id: snapshot.id, ...snapshot.data() } as Room);
      } else {
        onData(null);
      }
    });
  },

  /** 방 상태 업데이트 */
  async updateStatus(roomId: string, status: Room["status"]): Promise<void> {
    const updates: Record<string, unknown> = { status };
    if (status === "ended") {
      updates.endedAt = serverTimestamp();
    } else if (status === "active") {
      updates.endedAt = null;
    }
    await updateDoc(doc(db, "rooms", roomId), updates);
  },

  /** 전체 채팅 얼리기 상태 업데이트 */
  async setGlobalFrozen(roomId: string, isGlobalFrozen: boolean): Promise<void> {
    await updateDoc(doc(db, "rooms", roomId), { isGlobalFrozen });
  },

  /** 방 삭제 */
  async delete(roomId: string): Promise<void> {
    // Note: Firestore에서 서브컬렉션은 상위 문서 삭제 시 자동 삭제되지 않습니다.
    // 프로덕션에서는 Cloud Functions로 연쇄 삭제를 구현하는 것을 권장합니다.
    await deleteDoc(doc(db, "rooms", roomId));
  },

  /** 룸코드로 방 조회 */
  async findByCode(code: string): Promise<Room | null> {
    if (!auth.currentUser) {
      await signInAnonymously(auth);
    }
    const q = query(collection(db, "rooms"), where("roomCode", "==", code.toUpperCase()));
    const snapshot = await getDocs(q);
    if (snapshot.empty) return null;
    const d = snapshot.docs[0];
    return { id: d.id, ...d.data() } as Room;
  },

  /** 브로드캐스트 메시지 전송 (공지/퀴즈) */
  async sendBroadcast(roomId: string, content: string, type: "notice" | "quiz"): Promise<void> {
    const formattedContent =
      type === "quiz"
        ? `📝 **선생님의 퀴즈**\n\n${content}`
        : `📢 **선생님의 공지**\n\n${content}`;

    await addDoc(collection(db, "rooms", roomId, "messages"), {
      studentId: "all",
      role: "system",
      type,
      content: formattedContent,
      timestamp: serverTimestamp(),
    });
    await updateDoc(doc(db, "rooms", roomId), {
      "stats.totalMessages": increment(1),
    });
  },

  /** 교사가 특정 학생에게 직접 메시지 전송 */
  async sendTeacherMessage(roomId: string, studentId: string, content: string): Promise<void> {
    await addDoc(collection(db, "rooms", roomId, "messages"), {
      studentId: studentId,
      role: "teacher",
      type: "chat",
      content: content,
      timestamp: serverTimestamp(),
    });
    await updateDoc(doc(db, "rooms", roomId), {
      "stats.totalMessages": increment(1),
    });
    const studentRef = doc(db, "rooms", roomId, "students", studentId);
    await updateDoc(studentRef, {
      "stats.messageCount": increment(1),
    });
  },
};

/**
 * Repository 패턴 — Student Firestore 접근 레이어
 */
export const StudentRepository = {
  /** 학생 입장 */
  async join(roomId: string, studentId: string, nickname: string): Promise<void> {
    await setDoc(doc(db, "rooms", roomId, "students", studentId), {
      nickname,
      joinedAt: serverTimestamp(),
      lastActiveAt: serverTimestamp(),
      isOnline: true,
      needsHelp: false,
      isFrozen: false,
      flagged: false,
      goalProgress: {},
      stats: { messageCount: 0, hintCount: 0 },
    });
  },

  /** 학생 퇴장 */
  async leave(roomId: string, studentId: string): Promise<void> {
    await updateDoc(doc(db, "rooms", roomId, "students", studentId), {
      isOnline: false,
      lastActiveAt: serverTimestamp(),
    });
  },

  /** 도움 요청 상태 변경 */
  async setNeedsHelp(roomId: string, studentId: string, needsHelp: boolean): Promise<void> {
    await updateDoc(doc(db, "rooms", roomId, "students", studentId), {
      needsHelp,
      lastActiveAt: serverTimestamp(),
    });
  },

  /** 채팅 Freeze 상태 변경 */
  async setFrozen(roomId: string, studentId: string, isFrozen: boolean): Promise<void> {
    await updateDoc(doc(db, "rooms", roomId, "students", studentId), {
      isFrozen,
    });
  },

  /** 학습 목표 달성도 업데이트 */
  async updateGoalProgress(
    roomId: string,
    studentId: string,
    goalProgress: Record<string, number>
  ): Promise<void> {
    await updateDoc(doc(db, "rooms", roomId, "students", studentId), {
      goalProgress,
      lastActiveAt: serverTimestamp(),
    });
  },

  /** 감성 상태 업데이트 */
  async updateSentiment(
    roomId: string,
    studentId: string,
    sentiment: string
  ): Promise<void> {
    await updateDoc(doc(db, "rooms", roomId, "students", studentId), {
      sentiment,
      lastActiveAt: serverTimestamp(),
    });
  },

  /** 칭찬 배지 실시간 전송 */
  async sendPraiseBadge(
    roomId: string,
    studentId: string,
    badge: { badgeId: string; label: string; emoji: string }
  ): Promise<void> {
    await updateDoc(doc(db, "rooms", roomId, "students", studentId), {
      praiseBadge: {
        ...badge,
        sentAt: Date.now(),
      },
      lastActiveAt: serverTimestamp(),
    });
  },

  /** 학생 목록 실시간 구독 */
  subscribeAll(roomId: string, onData: (students: Student[]) => void): Unsubscribe {
    return onSnapshot(collection(db, "rooms", roomId, "students"), (snapshot) => {
      onData(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Student));
    });
  },
};
