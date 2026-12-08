import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import * as admin from "firebase-admin";

interface LearningGoal {
  id: string;
  text: string;
}

interface StudentDoc {
  id: string;
  nickname?: string;
  goalProgress?: Record<string, number>;
  stats?: {
    messageCount?: number;
  };
  flagged?: boolean;
  needsHelp?: boolean;
}

export const generateSessionReport = onDocumentUpdated(
  {
    document: "rooms/{roomId}",
    region: "asia-northeast3",
  },
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();

    if (!before || !after) return;

    // Only trigger when the status changes to 'ended'
    if (before.status !== "ended" && after.status === "ended") {
      const db = admin.firestore();
      const { roomId } = event.params;

      console.log(`Generating session report for room ${roomId}`);

      try {
        // 1. Fetch all students
        const studentsSnapshot = await db.collection("rooms").doc(roomId).collection("students").get();
        const students: StudentDoc[] = studentsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...(doc.data() as Omit<StudentDoc, "id">),
        }));

        // 2. Fetch room learning goals
        const learningGoals: LearningGoal[] = after.learningGoals || [];

        // 3. Aggregate data
        const totalStudents = students.length;
        let totalMessages = 0;
        let totalFlags = 0;
        let totalHelpRequests = 0;

        // Calculate average goal progress across the class
        const classGoalAverages: Record<string, number> = {};
        learningGoals.forEach((goal) => {
          let sum = 0;
          let count = 0;
          students.forEach(student => {
            if (student.goalProgress && student.goalProgress[goal.id] !== undefined) {
              sum += student.goalProgress[goal.id];
              count++;
            }
          });
          classGoalAverages[goal.id] = count > 0 ? Math.round(sum / count) : 0;
        });

        students.forEach(student => {
          totalMessages += student.stats?.messageCount || 0;
          if (student.flagged) totalFlags++;
          if (student.needsHelp) totalHelpRequests++;
        });

        // 4. Generate Markdown Report
        let reportMarkdown = `# 세션 리포트: ${after.title}\n\n`;
        reportMarkdown += `**과목:** ${after.subject} | **학년:** ${after.gradeLevel}\n`;
        reportMarkdown += `**생성 일시:** ${after.createdAt?.toDate().toLocaleString()}\n`;
        reportMarkdown += `**종료 일시:** ${new Date().toLocaleString()}\n\n`;

        reportMarkdown += `## 요약\n`;
        reportMarkdown += `- **총 참여 학생 수:** ${totalStudents}명\n`;
        reportMarkdown += `- **총 교환된 메시지 수:** ${totalMessages}개\n`;
        reportMarkdown += `- **도움 요청 횟수:** ${totalHelpRequests}회\n`;
        reportMarkdown += `- **주의 필요(금칙어 등):** ${totalFlags}건\n\n`;

        reportMarkdown += `## 학습 목표 달성도 (반 평균)\n`;
        learningGoals.forEach((goal, index: number) => {
          reportMarkdown += `${index + 1}. ${goal.text}: **${classGoalAverages[goal.id] || 0}%**\n`;
        });
        reportMarkdown += `\n`;

        reportMarkdown += `## 학생 개별 데이터 요약\n`;
        reportMarkdown += `| 닉네임 | 메시지 수 | 도움 요청 | 주의 |\n`;
        reportMarkdown += `|---|---|---|---|\n`;
        students.forEach(student => {
          reportMarkdown += `| ${student.nickname} | ${student.stats?.messageCount || 0} | ${student.needsHelp ? 'O' : 'X'} | ${student.flagged ? 'O' : 'X'} |\n`;
        });

        // 5. Save the report to Firestore
        await db.collection("rooms").doc(roomId).collection("reports").doc("final").set({
          markdown: reportMarkdown,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          summary: {
            totalStudents,
            totalMessages,
            classGoalAverages
          }
        });

        console.log(`Successfully generated and saved report for room ${roomId}`);

      } catch (error) {
        console.error("Failed to generate session report:", error);
      }
    }
  }
);
