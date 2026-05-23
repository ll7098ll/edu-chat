"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeLearningGoals = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const admin = __importStar(require("firebase-admin"));
const genai_1 = require("@google/genai");
const ai = new genai_1.GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }); // Note: Requires GEMINI_API_KEY secret
exports.analyzeLearningGoals = (0, firestore_1.onDocumentCreated)({
    document: "rooms/{roomId}/messages/{messageId}",
    region: "asia-northeast3",
}, async (event) => {
    const snapshot = event.data;
    if (!snapshot)
        return;
    const message = snapshot.data();
    if (message.role !== "student")
        return;
    const db = admin.firestore();
    const { roomId } = event.params;
    const studentId = message.studentId;
    // 1. Fetch room learning goals
    const roomDoc = await db.collection("rooms").doc(roomId).get();
    if (!roomDoc.exists)
        return;
    const roomData = roomDoc.data();
    const learningGoals = roomData?.learningGoals || [];
    if (learningGoals.length === 0)
        return;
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
${learningGoals.map((g) => `- ID: ${g.id}, Goal: ${g.text}`).join("\n")}

Conversation Context:
${conversationContext}

JSON Output:
`;
    try {
        // 4. Call Gemini
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });
        const text = response.text || "{}";
        const cleanedText = text.replace(/```json/g, "").replace(/```/g, "").trim();
        const progressUpdates = JSON.parse(cleanedText);
        // 5. Update student progress in Firestore
        const studentRef = db.collection("rooms").doc(roomId).collection("students").doc(studentId);
        // Update each goal individually to avoid overwriting others if they weren't in the output
        const updateData = {};
        for (const [goalId, progress] of Object.entries(progressUpdates)) {
            if (typeof progress === 'number') {
                updateData[`goalProgress.${goalId}`] = progress;
            }
        }
        if (Object.keys(updateData).length > 0) {
            await studentRef.update(updateData);
        }
    }
    catch (error) {
        console.error("Failed to analyze learning goals:", error);
    }
});
//# sourceMappingURL=analyzeGoals.js.map