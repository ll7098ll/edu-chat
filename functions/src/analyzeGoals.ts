import { onDocumentCreated } from "firebase-functions/v2/firestore";
import * as admin from "firebase-admin";
import { GoogleGenAI } from "@google/genai";

interface LearningGoal {
  id: string;
  text: string;
}

function getGenAI(): GoogleGenAI {
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

export const analyzeLearningGoals = onDocumentCreated(
  {
    document: "rooms/{roomId}/messages/{messageId}",
    region: "asia-northeast3",
    secrets: ["GEMINI_API_KEY"],
  },
  async (event) => {
    const snapshot = event.data;
    if (!snapshot) return;

    const message = snapshot.data();
    if (message.role !== "student") return;

    const db = admin.firestore();
    const { roomId } = event.params;
    const studentId = message.studentId;

    // 1. Fetch room learning goals
    const roomDoc = await db.collection("rooms").doc(roomId).get();
    if (!roomDoc.exists) return;
    const roomData = roomDoc.data();
    const learningGoals = roomData?.learningGoals || [];

    if (learningGoals.length === 0) return;

    // 2. Fetch last 5 messages for this student to get context
    const messagesQuery = await db.collection("rooms")
      .doc(roomId)
      .collection("messages")
      .where("studentId", "==", studentId)
      .orderBy("timestamp", "desc")
      .limit(5)
      .get();

    const conversationContext = messagesQuery.docs
      .reverse()
      .map(doc => `${doc.data().role}: ${doc.data().content}`)
      .join("\n");

    // 3. Prepare AI prompt
    const prompt = `
Analyze the following conversation between an AI tutor and a student.
Based on the student's responses, assess their progress towards the following learning goals on a scale of 0 to 100.
Return ONLY a valid JSON object where the keys are the goal IDs and the values are the integer progress (0-100). No markdown formatting.

Learning Goals:
${(learningGoals as LearningGoal[]).map((g) => `- ID: ${g.id}, Goal: ${g.text}`).join("\n")}

Conversation Context:
${conversationContext}

JSON Output:
`;

    try {
      // 4. Call Gemini
      const ai = getGenAI();
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        config: {
          responseMimeType: "application/json",
        },
        contents: prompt,
      });

      const text = response.text || "{}";
      const cleanedText = text.replace(/```json/g, "").replace(/```/g, "").trim();
      
      const progressUpdates = JSON.parse(cleanedText);

      // 5. Update student progress in Firestore
      const studentRef = db.collection("rooms").doc(roomId).collection("students").doc(studentId);
      
      // Update each goal individually to avoid overwriting others if they weren't in the output
      const updateData: Record<string, number> = {};
      for (const [goalId, progress] of Object.entries(progressUpdates)) {
        if (typeof progress === 'number') {
           updateData[`goalProgress.${goalId}`] = progress;
        }
      }

      if (Object.keys(updateData).length > 0) {
        await studentRef.update(updateData);
      }

    } catch (error) {
      console.error("Failed to analyze learning goals:", error);
    }
  }
);
