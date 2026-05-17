import { create } from "zustand";
import {
  signInWithPopup,
  GoogleAuthProvider,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import type { UserRole } from "@/types";

interface AuthStore {
  user: User | null;
  role: UserRole;
  isLoading: boolean;
  isInitialized: boolean;

  // Actions
  initAuth: () => () => void;
  loginWithGoogle: () => Promise<void>;
  loginAsStudent: (nickname: string) => Promise<string>;
  logout: () => Promise<void>;
  setRole: (role: UserRole) => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  role: "none",
  isLoading: true,
  isInitialized: false,

  initAuth: () => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Check if teacher document exists
        if (!user.isAnonymous) {
          const teacherDoc = await getDoc(doc(db, "teachers", user.uid));
          if (teacherDoc.exists()) {
            set({ user, role: "teacher", isLoading: false, isInitialized: true });
            return;
          }
        }
        // If anonymous user, they're a student
        if (user.isAnonymous) {
          set({ user, role: "student", isLoading: false, isInitialized: true });
          return;
        }
        // Google user but not yet registered as teacher - register them
        set({ user, role: "teacher", isLoading: false, isInitialized: true });
      } else {
        set({ user: null, role: "none", isLoading: false, isInitialized: true });
      }
    });
    return unsubscribe;
  },

  loginWithGoogle: async () => {
    set({ isLoading: true });
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Create/update teacher document
      await setDoc(
        doc(db, "teachers", user.uid),
        {
          displayName: user.displayName,
          email: user.email,
          photoURL: user.photoURL,
          createdAt: serverTimestamp(),
          settings: {
            defaultBannedWords: [],
            notificationSound: true,
          },
        },
        { merge: true }
      );

      set({ user, role: "teacher", isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  loginAsStudent: async (_nickname: string) => {
    set({ isLoading: true });
    try {
      const result = await signInAnonymously(auth);
      set({ user: result.user, role: "student", isLoading: false });
      return result.user.uid;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    await signOut(auth);
    set({ user: null, role: "none" });
  },

  setRole: (role) => set({ role }),
}));
