import { create } from "zustand";
import { getAI, GEMINI_MODEL, DEFAULT_GENERATE_CONFIG } from "@/lib/ai";
import { Timestamp, type Unsubscribe } from "firebase/firestore";
import type { Message, LearningGoal } from "@/types";
import { checkBannedWords } from "@/lib/bannedWords";
import { MessageRepository } from "@/repositories/messageRepository";
import { StudentRepository } from "@/repositories/roomRepository";
import { evaluateGoalProgress } from "@/lib/goalEvaluator";
import { analyzeMessageHistory } from "@/lib/sentimentAnalyzer";

interface ChatStore {
  messages: Message[];
  isStreaming: boolean;
  streamingContent: string;
  error: string | null;

  // Actions
  subscribeToMessages: (roomId: string, studentId: string) => Unsubscribe;
  sendMessage: (
    roomId: string,
    studentId: string,
    content: string,
    bannedWords: string[],
    systemPrompt: string,
    imageFile?: File | null,
    learningGoals?: LearningGoal[]
  ) => Promise<void>;
  clearMessages: () => void;
  addReaction: (roomId: string, messageId: string, reaction: "understood" | "confused") => Promise<void>;
}

export const useChatStore = create<ChatStore>((set, get) => ({
  messages: [],
  isStreaming: false,
  streamingContent: "",
  error: null,

  // Repository pattern: subscribe via Repository
  subscribeToMessages: (roomId, studentId) =>
    MessageRepository.subscribeByStudent(roomId, studentId, (messages) =>
      set({ messages })
    ),

  sendMessage: async (roomId, studentId, content, bannedWords, systemPrompt, imageFile, learningGoals) => {
    const { messages } = get();

    // 1. Client-side banned word check
    const banCheck = checkBannedWords(content, bannedWords);
    if (banCheck.isBanned) {
      await MessageRepository.addSystemMessage(
        roomId,
        studentId,
        "\uD83D\uDEE1\uFE0F \uBD80\uC801\uC808\uD55C \uD45C\uD604\uC774 \uAC10\uC9C0\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uC62C\uBC14\uB978 \uC5B8\uC5B4\uB97C \uC0AC\uC6A9\uD574\uC8FC\uC138\uC694.",
        banCheck.matchedWord ?? undefined
      );
      set({ error: "\uBD80\uC801\uC808\uD55C \uD45C\uD604\uC774 \uAC10\uC9C0\uB418\uC5C8\uC2B5\uB2C8\uB2E4." });
      return;
    }

    // 2. Image upload
    let imageUrl: string | undefined;
    let base64Data: string | undefined;
    let mimeType: string | undefined;

    if (imageFile) {
      try {
        const { ref, uploadBytes, getDownloadURL } = await import("firebase/storage");
        const { storage } = await import("@/lib/firebase");
        const storageRef = ref(storage, `chat_images/${roomId}/${studentId}/${Date.now()}_${imageFile.name}`);
        await uploadBytes(storageRef, imageFile);
        imageUrl = await getDownloadURL(storageRef);

        const fileToBase64 = (file: File): Promise<string> =>
          new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve((reader.result as string).split(",")[1]);
            reader.onerror = (error) => reject(error);
          });
        base64Data = await fileToBase64(imageFile);
        mimeType = imageFile.type;
      } catch (err) {
        console.error("Image upload failed:", err);
        set({ error: "\uC774\uBBF8\uC9C0 \uC5C5\uB85C\uB4DC\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4." });
        return;
      }
    }

    // 3. Save student message + update stats (Repository)
    await MessageRepository.addStudentMessage(roomId, studentId, content, imageUrl);
    await MessageRepository.incrementStudentStats(roomId, studentId);

    // 4. Gemini conversation history - 최근 12개 대화만 유지 (Sliding Context Window로 속도 및 비용 최적화)
    const recentMessages = messages.slice(-12);
    const conversationHistory: any[] = recentMessages.map((m) => {
      const role = m.role === "assistant" ? "model" : "user";
      const text = m.role === "system"
        ? `[SYSTEM MESSAGE / INSTRUCTION TO AI]: ${m.content}`
        : m.content;
      return { role, parts: [{ text }] };
    });

    const newMessageParts: { text?: string; inlineData?: { data: string; mimeType: string } }[] = [];
    if (content) newMessageParts.push({ text: content });
    if (base64Data && mimeType) {
      newMessageParts.push({ inlineData: { data: base64Data, mimeType } });
    }
    conversationHistory.push({
      role: "user",
      parts: newMessageParts.length > 0 ? newMessageParts : [{ text: "[Image attached without text]" }],
    });

    // 5. Gemini API call (Singleton Factory)
    set({ isStreaming: true, streamingContent: "", error: null });

    try {
      const ai = getAI();
      const config = { ...DEFAULT_GENERATE_CONFIG, systemInstruction: systemPrompt };

      const response = await ai.models.generateContentStream({
        model: GEMINI_MODEL,
        config,
        contents: conversationHistory,
      });

      let fullResponse = "";
      for await (const chunk of response) {
        if (chunk.text) {
          fullResponse += chunk.text;
          set({ streamingContent: fullResponse });
        }
      }

      // 6. NEEDS_HELP detection + save response (Repository)
      const needsHelp = fullResponse.includes("[NEEDS_HELP]");
      const cleanResponse = fullResponse.replace("[NEEDS_HELP]", "").trim();

      await MessageRepository.addAssistantMessage(roomId, studentId, cleanResponse, needsHelp);

      if (needsHelp) {
        await MessageRepository.flagStudentNeedsHelp(roomId, studentId);
      }

      set({ isStreaming: false, streamingContent: "" });

      // 로컬 메시지 상태 결합 (Firestore 리스너 비동기 딜레이 우회)
      const studentMessage: Message = {
        id: `temp-student-${Date.now()}`,
        studentId,
        role: "student",
        content,
        imageUrl,
        timestamp: Timestamp.now(),
      };

      const assistantMessage: Message = {
        id: `temp-assistant-${Date.now()}`,
        studentId,
        role: "assistant",
        content: cleanResponse,
        timestamp: Timestamp.now(),
        metadata: { needsHelpDetected: needsHelp },
      };

      const updatedMessages = [...messages, studentMessage, assistantMessage];

      // 7. 학습 목표 달성도 평가 (로컬 최신 결합 데이터 즉시 사용)
      if (learningGoals && learningGoals.length > 0) {
        evaluateGoalProgress(updatedMessages, learningGoals)
          .then((progress) => {
            if (progress) {
              StudentRepository.updateGoalProgress(roomId, studentId, progress)
                .catch((err) => console.warn("[GoalProgress] Firestore 업데이트 실패:", err));
            }
          })
          .catch((err) => console.warn("[GoalProgress] 평가 실패:", err));
      }

      // 8. 감성 분석 (로컬 최신 결합 데이터 즉시 사용)
      try {
        const studentTexts = updatedMessages
          .filter((m) => m.role === "student")
          .map((m) => m.content);
        const sentiment = analyzeMessageHistory(studentTexts);
        StudentRepository.updateSentiment(roomId, studentId, sentiment)
          .catch((err) => console.warn("[Sentiment] Firestore 업데이트 실패:", err));
      } catch (err) {
        console.warn("[Sentiment] 분석 실패:", err);
      }

    } catch (error) {
      console.error("Gemini API error:", error);
      let friendlyErrMsg = "앗, AI 선생님과 연결이 잠시 끊어졌어요. 조금 뒤에 다시 시도해 주세요! 🥲";
      if ((error as any).status === 429) {
        friendlyErrMsg = "AI 선생님이 너무 많은 질문을 받고 있어서 잠시 쉬고 있어요. 조금만 기다려주세요! ⏳";
      } else if ((error as any).status === 403) {
        friendlyErrMsg = "AI 선생님과 연결할 수 있는 권한이 없어요. 선생님께 문의해 주세요! 🛑";
      }

      set({
        isStreaming: false,
        streamingContent: "",
        error: friendlyErrMsg,
      });

      // Save error message via Repository
      await MessageRepository.addSystemMessage(roomId, studentId, `⚠️ ${friendlyErrMsg}`);
    }
  },

  clearMessages: () => set({ messages: [], streamingContent: "", error: null }),

  addReaction: async (roomId, messageId, reaction) => {
    try {
      await MessageRepository.updateMessageReaction(roomId, messageId, reaction);
    } catch (error) {
      console.error("Failed to update reaction:", error);
    }
  },
}));
