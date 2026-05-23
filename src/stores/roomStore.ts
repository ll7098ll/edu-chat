import { create } from "zustand";
import {
  doc,
  onSnapshot,
  serverTimestamp,
  increment,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Room, Student, LearningGoal } from "@/types";
import { generateRoomCode } from "@/lib/bannedWords";
import { buildSystemPrompt, type PersonaType } from "@/lib/prompts";
import { RoomRepository, StudentRepository } from "@/repositories/roomRepository";

interface CreateRoomInput {
  title: string;
  subject: string;
  gradeLevel: string;
  learningGoals: LearningGoal[];
  bannedWords: string[];
  timerMinutes: number | null;
  allowHints: boolean;
  maxStudents: number;
  persona?: PersonaType;
  customPrompt?: string;
}

interface RoomStore {
  rooms: Room[];
  currentRoom: Room | null;
  currentStudent: Student | null;
  students: Student[];
  isLoading: boolean;
  error: string | null;

  // Teacher actions
  createRoom: (teacherId: string, teacherName: string, input: CreateRoomInput) => Promise<string>;
  loadTeacherRooms: (teacherId: string) => Unsubscribe;
  setCurrentRoom: (room: Room | null) => void;
  updateRoomStatus: (roomId: string, status: Room["status"]) => Promise<void>;
  deleteRoom: (roomId: string) => Promise<void>;
  sendBroadcast: (roomId: string, content: string, type: "notice" | "quiz") => Promise<void>;
  toggleFreezeStudent: (roomId: string, studentId: string, isFrozen: boolean) => Promise<void>;

  // Student actions
  findRoomByCode: (code: string) => Promise<Room | null>;
  joinRoom: (roomId: string, studentId: string, nickname: string) => Promise<void>;
  leaveRoom: (roomId: string, studentId: string) => Promise<void>;
  requestHelp: (roomId: string, studentId: string, needsHelp: boolean) => Promise<void>;

  // Realtime
  subscribeToStudents: (roomId: string) => Unsubscribe;
  subscribeToCurrentStudent: (roomId: string, studentId: string) => Unsubscribe;
  subscribeToRoom: (roomId: string) => Unsubscribe;
}

export const useRoomStore = create<RoomStore>((set) => ({
  rooms: [],
  currentRoom: null,
  currentStudent: null,
  students: [],
  isLoading: false,
  error: null,

  /* ── Teacher Actions ─────────────────────────────────────────── */

  createRoom: async (teacherId, teacherName, input) => {
    set({ isLoading: true, error: null });
    try {
      const roomCode = generateRoomCode();
      const systemPrompt = buildSystemPrompt({
        title: input.title,
        subject: input.subject,
        gradeLevel: input.gradeLevel,
        goals: input.learningGoals,
        persona: input.persona,
        customPrompt: input.customPrompt,
      });

      const roomData = {
        roomCode,
        title: input.title,
        subject: input.subject,
        gradeLevel: input.gradeLevel,
        teacherId,
        teacherName,
        learningGoals: input.learningGoals,
        bannedWords: input.bannedWords,
        systemPrompt,
        customPrompt: input.customPrompt || "",
        persona: input.persona || "socratic",
        status: "active" as const,
        settings: {
          timerMinutes: input.timerMinutes,
          allowHints: input.allowHints,
          maxStudents: input.maxStudents,
        },
        stats: {
          totalStudents: 0,
          totalMessages: 0,
          activeStudents: 0,
        },
        createdAt: serverTimestamp(),
        endedAt: null,
      };

      const roomId = await RoomRepository.create(roomData as any);
      set({ isLoading: false });
      return roomId;
    } catch (error) {
      set({ isLoading: false, error: (error as Error).message });
      throw error;
    }
  },

  loadTeacherRooms: (teacherId) => {
    set({ isLoading: true });
    return RoomRepository.subscribeByTeacher(teacherId, (rooms) => {
      set({ rooms, isLoading: false });
    });
  },

  setCurrentRoom: (room) => set({ currentRoom: room }),

  updateRoomStatus: async (roomId, status) => {
    await RoomRepository.updateStatus(roomId, status);
  },

  deleteRoom: async (roomId) => {
    await RoomRepository.delete(roomId);
  },

  sendBroadcast: async (roomId, content, type) => {
    await RoomRepository.sendBroadcast(roomId, content, type);
  },

  toggleFreezeStudent: async (roomId, studentId, isFrozen) => {
    await StudentRepository.setFrozen(roomId, studentId, isFrozen);
  },

  /* ── Student Actions ─────────────────────────────────────────── */

  findRoomByCode: async (code) => {
    return RoomRepository.findByCode(code);
  },

  joinRoom: async (roomId, studentId, nickname) => {
    const batch = writeBatch(db);
    
    const studentRef = doc(db, "rooms", roomId, "students", studentId);
    batch.set(studentRef, {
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
    
    const roomRef = doc(db, "rooms", roomId);
    batch.update(roomRef, {
      "stats.totalStudents": increment(1),
      "stats.activeStudents": increment(1),
    });
    
    await batch.commit();
  },

  leaveRoom: async (roomId, studentId) => {
    const batch = writeBatch(db);
    
    const studentRef = doc(db, "rooms", roomId, "students", studentId);
    batch.update(studentRef, {
      isOnline: false,
      lastActiveAt: serverTimestamp(),
    });
    
    const roomRef = doc(db, "rooms", roomId);
    batch.update(roomRef, {
      "stats.activeStudents": increment(-1),
    });
    
    await batch.commit();
  },

  requestHelp: async (roomId, studentId, needsHelp) => {
    await StudentRepository.setNeedsHelp(roomId, studentId, needsHelp);
  },

  /* ── Realtime Subscriptions ──────────────────────────────────── */

  subscribeToStudents: (roomId) => {
    return StudentRepository.subscribeAll(roomId, (students) => {
      set({ students });
    });
  },

  subscribeToCurrentStudent: (roomId, studentId) => {
    return onSnapshot(
      doc(db, "rooms", roomId, "students", studentId),
      (snapshot) => {
        if (snapshot.exists()) {
          set({ currentStudent: { id: snapshot.id, ...snapshot.data() } as Student });
        } else {
          set({ currentStudent: null });
        }
      }
    );
  },

  subscribeToRoom: (roomId) => {
    return RoomRepository.subscribeOne(roomId, (room) => {
      set({ currentRoom: room });
    });
  },
}));

// Helper to build join URL
export function buildJoinUrl(roomCode: string): string {
  return `${window.location.origin}/join/${roomCode}`;
}
