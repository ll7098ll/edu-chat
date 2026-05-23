import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useParams, useNavigate } from "react-router-dom";
import { useRoomStore } from "@/stores/roomStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Users, MessageSquare, Play, Pause, Square, Check,
  Target,
  Snowflake,
  BellRing,
  Sparkles,
  HandHelping,
  AlertTriangle,
  ArrowLeft,
  LayoutGrid,
  Activity,
  Eye,
  QrCode,
  Download,
  Lightbulb
} from "lucide-react";

import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { collection, query, orderBy, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Message, Student } from "@/types";
import { formatDistanceToNow } from "date-fns";
import { ko } from "date-fns/locale";
import { toast } from "sonner";
import { ShareDialog } from "@/components/shared/ShareDialog";
import { LiveStudentCard } from "@/components/dashboard/LiveStudentCard";
import { NotificationCenter, type Notification } from "@/components/dashboard/NotificationCenter";
import { getSentimentInfo } from "@/lib/sentimentAnalyzer";
import { generateAllSummaries } from "@/lib/sessionSummary";
import type { StudentSessionSummary } from "@/types";
import ReactMarkdown from "react-markdown";
import cloud from "d3-cloud";
import { RoomRepository } from "@/repositories/roomRepository";
import { checkIsOnline } from "@/lib/presence";

function StudentListItem({ student, isSelected, onClick, onToggleFreeze, isOnline }: {
  student: Student; isSelected: boolean; onClick: () => void; onToggleFreeze: (e: React.MouseEvent) => void; isOnline: boolean;
}) {
  const vals = Object.values(student.goalProgress || {});
  const avg = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
  return (
    <button onClick={onClick} className={`w-full text-left p-3 rounded-lg transition-all ${isSelected ? "bg-primary/10 border border-primary/30" : "hover:bg-muted/50 border border-transparent"}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`h-2 w-2 rounded-full ${isOnline ? "bg-success animate-pulse" : "bg-muted-foreground/30"}`} />
          <span className="text-sm font-medium">{student.nickname}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {student.needsHelp && <Badge variant="outline" className="bg-warning/15 text-warning border-warning/30 text-[10px] px-1.5"><HandHelping className="h-3 w-3 mr-0.5" />도움</Badge>}
          {student.flagged && <Badge variant="outline" className="bg-destructive/15 text-destructive border-destructive/30 text-[10px] px-1.5"><AlertTriangle className="h-3 w-3" /></Badge>}
          {/* Sentiment badge */}
          {student.sentiment && student.sentiment !== "neutral" && (() => {
            const info = getSentimentInfo(student.sentiment);
            return <Badge variant="outline" className={`text-[10px] px-1.5 ${info.bgColor} ${info.color} border ${info.borderColor}`}>{info.emoji}</Badge>;
          })()}
          <div 
            onClick={onToggleFreeze}
            className={`flex items-center justify-center h-5 w-5 rounded bg-background border ${student.isFrozen ? "border-blue-500/50 bg-blue-500/10 text-blue-500" : "border-border/50 text-muted-foreground hover:text-blue-500 hover:border-blue-500/30"} transition-colors`}
            title={student.isFrozen ? "채팅 얼음 해제" : "채팅 얼리기"}
          >
            <Snowflake className="h-3 w-3" />
          </div>
        </div>
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        <Progress value={avg} className="h-1.5 flex-1" />
        <span className="text-[10px] text-muted-foreground w-8 text-right">{avg}%</span>
      </div>
      <div className="mt-1 flex items-center gap-2 text-[10px] text-muted-foreground">
        <span>💬 {student.stats?.messageCount ?? 0}</span>
        <span>{student.lastActiveAt?.toDate ? formatDistanceToNow(student.lastActiveAt.toDate(), { addSuffix: true, locale: ko }) : ""}</span>
      </div>
    </button>
  );
}

function ResponsiveWordCloud({ keywords, tick = 0 }: { keywords: [string, number][]; tick?: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [cloudWords, setCloudWords] = useState<any[]>([]);

  // 컨테이너 크기 측정 (ResizeObserver 사용)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) setDims({ w, h });
    };

    const t1 = setTimeout(measure, 50);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => { clearTimeout(t1); ro.disconnect(); };
  }, []);
  
  const width = dims?.w ?? 0;
  const height = dims?.h ?? 0;

  // 워드클라우드 레이아웃 계산
  useEffect(() => {
    if (width === 0 || height === 0 || keywords.length === 0) return;

    let seed = 42 + tick * 10;
    const random = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };

    const layout = cloud()
      .size([width, height])
      .words(keywords.map(([text, value]) => ({ text, value })))
      .padding(8)
      .rotate(() => (random() > 0.8 ? (random() > 0.5 ? 90 : -90) : 0))
      .font("Pretendard, sans-serif")
      .fontWeight("800")
      .fontSize((d: any) => Math.min(16 + Math.pow(d.value, 0.7) * 15, 65))
      .random(random)
      .on("end", (computedWords: any) => {
        setCloudWords(computedWords);
      });
      
    layout.start();
  }, [width, height, keywords, tick]);

  if (width === 0 || height === 0) {
    return <div ref={containerRef} className="w-full h-full min-h-[300px]" />;
  }

  const twColors = ["#6366f1", "#ec4899", "#14b8a6", "#f59e0b", "#8b5cf6", "#ef4444", "#0ea5e9", "#10b981"];

  return (
    <div ref={containerRef} className="w-full h-full flex items-center justify-center font-sans dynamic-wordcloud overflow-hidden relative" style={{ minHeight: '300px' }}>
      <style>
        {`
          .dynamic-wordcloud span {
            cursor: pointer;
            position: absolute;
            white-space: nowrap;
            line-height: 1;
          }
          .dynamic-wordcloud span:hover {
            filter: drop-shadow(0px 4px 10px rgba(0,0,0,0.3)) brightness(1.2);
            -webkit-text-stroke: 0.5px currentColor;
            opacity: 1 !important;
            z-index: 10;
          }
        `}
      </style>
      <div style={{ position: 'relative', width, height }}>
        <AnimatePresence>
          {cloudWords.map((w, i) => (
            <motion.span
              key={w.text}
              initial={{
                opacity: 0,
                scale: 0.1,
                left: `${width / 2}px`,
                top: `${height / 2}px`,
                rotate: 0,
                x: "-50%",
                y: "-50%"
              }}
              animate={{
                opacity: 1,
                scale: 1,
                left: `${width / 2 + w.x}px`,
                top: `${height / 2 + w.y}px`,
                rotate: w.rotate,
                fontSize: `${w.size}px`,
                color: twColors[(i + tick) % twColors.length],
                x: "-50%",
                y: "-50%"
              }}
              exit={{
                opacity: 0,
                scale: 0.1,
                left: `${width / 2}px`,
                top: `${height / 2}px`,
                rotate: 0
              }}
              transition={{
                type: "spring",
                bounce: 0.2,
                duration: 1.5,
                opacity: { duration: 0.6 }
              }}
              style={{
                fontFamily: w.font,
                fontWeight: w.weight,
              }}
            >
              {w.text}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function MonitorRoom() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { currentRoom, students, subscribeToRoom, subscribeToStudents, updateRoomStatus } = useRoomStore();
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [allMessages, setAllMessages] = useState<Message[]>([]);

  const [quizContent, setQuizContent] = useState("");
  const [broadcastType, setBroadcastType] = useState<"notice" | "quiz">("notice");
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("live-grid");
  const [sessionSummaries, setSessionSummaries] = useState<StudentSessionSummary[]>([]);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  
  const [teacherMessage, setTeacherMessage] = useState("");
  const [wcTick, setWcTick] = useState(0);
  const [presenceNow, setPresenceNow] = useState(new Date());
  const detailChatRef = useRef<HTMLDivElement>(null);

  // 워드클라우드 주기적 레이아웃 변경 (8초마다)
  useEffect(() => {
    const interval = setInterval(() => setWcTick(t => t + 1), 8000);
    return () => clearInterval(interval);
  }, []);

  // Presence 동적 실시간 판단을 위한 5초 주기 리렌더링 타이머
  useEffect(() => {
    const interval = setInterval(() => setPresenceNow(new Date()), 5000);
    return () => clearInterval(interval);
  }, []);
  
  const handleSendTeacherMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherMessage.trim() || !currentRoom || !selectedStudentId) return;
    try {
      await RoomRepository.sendTeacherMessage(currentRoom.id, selectedStudentId, teacherMessage.trim());
      setTeacherMessage("");
    } catch (error) {
      console.error(error);
      toast.error("메시지 전송에 실패했습니다.");
    }
  };
  
  const prevStudentsRef = useRef<Student[]>([]);

  useEffect(() => {
    students.forEach((student) => {
      const prev = prevStudentsRef.current.find((s) => s.id === student.id);
      
      // SOS 도움 요청 알림
      if (!prev?.needsHelp && student.needsHelp) {
        const notif: Notification = {
          id: crypto.randomUUID(), type: "sos", studentId: student.id,
          studentName: student.nickname, message: `${student.nickname} 학생이 SOS 도움을 요청했습니다!`,
          timestamp: new Date(), isRead: false,
        };
        setNotifications(prev => [notif, ...prev]);
      } else if (prev?.needsHelp && !student.needsHelp) {
        // 교사가 해결했으면 알림 꺼주기
        setNotifications(prev => prev.filter(n => !(n.type === "sos" && n.studentId === student.id)));
      }

      // 좌절 상태 감지 알림
      if (prev?.sentiment !== "frustrated" && student.sentiment === "frustrated") {
        const notif: Notification = {
          id: crypto.randomUUID(), type: "frustrated", studentId: student.id,
          studentName: student.nickname, message: `${student.nickname} 학생이 좌절감을 보이고 있습니다.`,
          timestamp: new Date(), isRead: false,
        };
        setNotifications(prev => [notif, ...prev]);
      } else if (prev?.sentiment === "frustrated" && student.sentiment !== "frustrated") {
        setNotifications(prev => prev.filter(n => !(n.type === "frustrated" && n.studentId === student.id)));
      }

      // 금칙어 감지 알림
      if (!prev?.flagged && student.flagged) {
        const notif: Notification = {
          id: crypto.randomUUID(), type: "flagged", studentId: student.id,
          studentName: student.nickname, message: `${student.nickname} 학생에게서 금칙어가 감지되었습니다.`,
          timestamp: new Date(), isRead: false,
        };
        setNotifications(prev => [notif, ...prev]);
      } else if (prev?.flagged && !student.flagged) {
        setNotifications(prev => prev.filter(n => !(n.type === "flagged" && n.studentId === student.id)));
      }
    });
    prevStudentsRef.current = students;
  }, [students]);

  useEffect(() => {
    if (!roomId) return;
    const u1 = subscribeToRoom(roomId);
    const u2 = subscribeToStudents(roomId);
    return () => { u1(); u2(); };
  }, [roomId]);

  useEffect(() => {
    if (!roomId) return;
    const q = query(collection(db, "rooms", roomId, "messages"), orderBy("timestamp", "asc"));
    const unsub = onSnapshot(q, (snap) => {
      setAllMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Message));
    });
    return () => unsub();
  }, [roomId]);

  const studentMessages = selectedStudentId 
    ? allMessages.filter(m => m.studentId === selectedStudentId || (m.role === "system" && m.studentId === "all")) 
    : [];

  // 학생 상세 채팅 스크롤 자동 하단 이동
  useEffect(() => {
    if (detailChatRef.current) {
      detailChatRef.current.scrollTop = detailChatRef.current.scrollHeight;
    }
  }, [studentMessages.length, selectedStudentId]);


  const handleSendBroadcast = async () => {
    if (!currentRoom || !quizContent.trim()) return;
    await useRoomStore.getState().sendBroadcast(currentRoom.id, quizContent, broadcastType);
    setQuizContent("");
    setIsQuizOpen(false);
    toast.success(broadcastType === "quiz" ? "돌발 퀴즈가 전송되었습니다." : "전체 공지가 전송되었습니다.");
  };

  const handleGenerateSummary = async () => {
    if (!currentRoom || students.length === 0) return;
    setIsSummaryLoading(true);
    try {
      const summaries = await generateAllSummaries(students, allMessages, currentRoom.learningGoals || []);
      setSessionSummaries(summaries);
      setIsSummaryOpen(true);
      if (summaries.length === 0) {
        toast.info("요약할 대화 데이터가 부족합니다. 학생들이 더 많이 대화하면 요약이 생성됩니다.");
      }
    } catch (err) {
      console.error("Summary generation failed:", err);
      toast.error("AI 요약 생성 중 오류가 발생했습니다.");
    } finally {
      setIsSummaryLoading(false);
    }
  };

  const handleExportPDF = async () => {
    if (!currentRoom) return;
    try {
      const { default: jsPDF } = await import("jspdf");
      const pdf = new jsPDF("p", "mm", "a4");
      const pageW = pdf.internal.pageSize.getWidth();
      let y = 20;
      const lm = 15; // left margin

      // Helper: add page if needed
      const checkPage = (needed: number) => {
        if (y + needed > 270) { pdf.addPage(); y = 20; }
      };

      // Title
      pdf.setFontSize(20);
      pdf.setFont("helvetica", "bold");
      pdf.text(currentRoom.title, pageW / 2, y, { align: "center" });
      y += 8;
      pdf.setFontSize(10);
      pdf.setFont("helvetica", "normal");
      pdf.text(`${currentRoom.subject} | ${currentRoom.gradeLevel} | ${new Date().toLocaleDateString("ko-KR")}`, pageW / 2, y, { align: "center" });
      y += 12;

      // Stats
      pdf.setFontSize(12);
      pdf.setFont("helvetica", "bold");
      pdf.text("수업 통계", lm, y); y += 7;
      pdf.setFontSize(10);
      pdf.setFont("helvetica", "normal");
      const statsText = [
        `전체 학생: ${students.length}명 (접속: ${onlineStudents.length}명)`,
        `총 메시지: ${allMessages.length}개`,
        `도움 요청: ${helpNeeded.length}건  |  금칙어 감지: ${flaggedStudents.length}건`,
      ];
      statsText.forEach(t => { pdf.text(t, lm, y); y += 5; });
      y += 5;

      // Learning Goals
      const goals = currentRoom.learningGoals ?? [];
      if (goals.length > 0) {
        checkPage(30);
        pdf.setFontSize(12);
        pdf.setFont("helvetica", "bold");
        pdf.text("학습 목표별 달성 현황", lm, y); y += 7;
        pdf.setFontSize(10);
        pdf.setFont("helvetica", "normal");
        goals.forEach((goal, idx) => {
          checkPage(15);
          const achieved = students.filter(s => (s.goalProgress?.[goal.id] ?? 0) >= 70).length;
          const avg = students.length > 0
            ? Math.round(students.reduce((sum, s) => sum + (s.goalProgress?.[goal.id] ?? 0), 0) / students.length)
            : 0;
          pdf.text(`${idx + 1}. ${goal.text}`, lm, y); y += 5;
          pdf.text(`   평균 달성률: ${avg}%  |  달성: ${achieved}/${students.length}명`, lm, y); y += 6;
        });
        y += 3;
      }

      // Student Progress Table
      if (students.length > 0 && goals.length > 0) {
        checkPage(20);
        pdf.setFontSize(12);
        pdf.setFont("helvetica", "bold");
        pdf.text("학생별 달성 현황", lm, y); y += 7;
        pdf.setFontSize(9);
        pdf.setFont("helvetica", "bold");
        let header = "이름".padEnd(12);
        goals.forEach((_, i) => header += `목표${i + 1}`.padEnd(8));
        header += "평균";
        pdf.text(header, lm, y); y += 5;
        pdf.setFont("helvetica", "normal");
        students.forEach(s => {
          checkPage(6);
          let row = s.nickname.slice(0, 8).padEnd(12);
          let total = 0;
          goals.forEach(g => {
            const val = s.goalProgress?.[g.id] ?? 0;
            total += val;
            row += `${val}%`.padEnd(8);
          });
          row += `${Math.round(total / goals.length)}%`;
          pdf.text(row, lm, y); y += 4.5;
        });
        y += 5;
      }

      // AI Summaries
      if (sessionSummaries.length > 0) {
        checkPage(20);
        pdf.setFontSize(12);
        pdf.setFont("helvetica", "bold");
        pdf.text("AI 학생별 세션 요약", lm, y); y += 7;
        sessionSummaries.forEach(summary => {
          checkPage(30);
          pdf.setFontSize(10);
          pdf.setFont("helvetica", "bold");
          pdf.text(summary.nickname, lm, y); y += 5;
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(9);
          const fields = [
            { label: "주요 질문", val: summary.mainQuestions },
            { label: "취약점", val: summary.weakPoints },
            { label: "달성 목표", val: summary.achievedGoals },
            { label: "종합 평가", val: summary.overallAssessment },
          ];
          fields.forEach(f => {
            checkPage(10);
            const lines = pdf.splitTextToSize(`[${f.label}] ${f.val}`, pageW - 2 * lm);
            pdf.text(lines, lm, y);
            y += lines.length * 4 + 2;
          });
          y += 3;
        });
      }

      // Top Keywords
      const stopWords = new Set(["그리고", "그런데", "이거", "저거", "그거", "왜냐하면", "이", "그", "저", "수", "것", "등", "및", "네"]);
      const wordsCount: Record<string, number> = {};
      allMessages.forEach(m => {
        if (m.role === "student") {
          const cleanContent = m.content.replace(/\[HINT_REQUEST\]\s*/g, "");
          cleanContent.split(/[\s,.?!]+/).filter(w => w.length > 1 && !stopWords.has(w)).forEach(w => wordsCount[w] = (wordsCount[w] || 0) + 1);
        }
      });
      const topKw = Object.entries(wordsCount).sort((a, b) => b[1] - a[1]).slice(0, 10);
      if (topKw.length > 0) {
        checkPage(15);
        pdf.setFontSize(12);
        pdf.setFont("helvetica", "bold");
        pdf.text("핵심 키워드", lm, y); y += 7;
        pdf.setFontSize(10);
        pdf.setFont("helvetica", "normal");
        pdf.text(topKw.map(([w, c]) => `${w}(${c})`).join("  "), lm, y);
      }

      pdf.save(`${currentRoom.title}_세션리포트_${new Date().toLocaleDateString("ko-KR")}.pdf`);
      toast.success("PDF 리포트가 생성되었습니다.");
    } catch (error) {
      console.error("PDF export failed:", error);
      toast.error("PDF 생성 중 오류가 발생했습니다.");
    }
  };

  const onlineStudents = students.filter((s) => checkIsOnline(s, presenceNow));
  const helpNeeded = students.filter((s) => s.needsHelp);
  const flaggedStudents = students.filter((s) => s.flagged);

  if (!currentRoom) return <div className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" /></div>;

  return (
    <div className="min-h-screen pt-16">
      <div className="flex h-[calc(100vh-4rem)]">
        {/* Sidebar */}
        <div className="w-72 shrink-0 border-r border-border/50 flex flex-col bg-card/50">
          <div className="p-4 border-b border-border/50">
            <Button variant="ghost" size="sm" className="mb-2 -ml-2" onClick={() => navigate("/dashboard")}><ArrowLeft className="mr-2 h-4 w-4" />대시보드</Button>
            <h2 className="font-semibold truncate">{currentRoom.title}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{currentRoom.subject} · {currentRoom.gradeLevel}</p>
            <div className="mt-3 flex items-center gap-2">
              {currentRoom.status === "active" && <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => updateRoomStatus(currentRoom.id, "paused")}><Pause className="mr-1 h-3 w-3" />일시정지</Button>}
              {currentRoom.status === "paused" && <Button size="sm" className="flex-1 text-xs gradient-bg border-0 text-white" onClick={() => updateRoomStatus(currentRoom.id, "active")}><Play className="mr-1 h-3 w-3" />재개</Button>}
              {currentRoom.status === "ended" && <Button size="sm" className="flex-1 text-xs gradient-bg border-0 text-white" onClick={() => updateRoomStatus(currentRoom.id, "active")}><Play className="mr-1 h-3 w-3" />재시작</Button>}
              {currentRoom.status !== "ended" && <Button variant="outline" size="sm" className="flex-1 text-xs text-destructive hover:bg-destructive/10" onClick={() => updateRoomStatus(currentRoom.id, "ended")}><Square className="mr-1 h-3 w-3" />종료</Button>}
            </div>

            {/* Global Freeze Control */}
            {currentRoom.status === "active" && (
              <Button
                variant={currentRoom.isGlobalFrozen ? "default" : "outline"}
                size="sm"
                className={`w-full mt-2 text-xs flex items-center justify-center gap-1.5 ${
                  currentRoom.isGlobalFrozen 
                    ? "bg-blue-600 hover:bg-blue-700 text-white border-0" 
                    : "text-blue-600 hover:bg-blue-50 border-blue-200"
                }`}
                onClick={() => useRoomStore.getState().toggleGlobalFreeze(currentRoom.id, !currentRoom.isGlobalFrozen)}
              >
                <Snowflake className={`h-3.5 w-3.5 ${currentRoom.isGlobalFrozen ? "animate-pulse" : ""}`} />
                {currentRoom.isGlobalFrozen ? "전체 채팅 얼음 해제" : "전체 채팅 얼리기"}
              </Button>
            )}
            
            {/* Quiz Button */}
            {currentRoom.status === "active" && (
              <Dialog open={isQuizOpen} onOpenChange={setIsQuizOpen}>
                <DialogTrigger className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-8 px-3 w-full mt-2 gradient-bg border-0 text-white shadow-md shadow-primary/20">
                  <BellRing className="mr-2 h-4 w-4" />
                  전체 공지 및 퀴즈 전송
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg rounded-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-bold">학생들에게 메시지 보내기</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="flex gap-2">
                      <Button variant={broadcastType === "notice" ? "default" : "outline"} className={broadcastType === "notice" ? "gradient-bg text-white border-0" : ""} onClick={() => setBroadcastType("notice")}><BellRing className="mr-1.5 h-4 w-4" />공지사항</Button>
                      <Button variant={broadcastType === "quiz" ? "default" : "outline"} className={broadcastType === "quiz" ? "gradient-bg text-white border-0" : ""} onClick={() => setBroadcastType("quiz")}><Lightbulb className="mr-1.5 h-4 w-4" />돌발 퀴즈</Button>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="quiz">{broadcastType === "notice" ? "공지 내용" : "퀴즈 내용"}</Label>
                      <Textarea 
                        id="quiz" 
                        placeholder="예: 대한민국의 수도는 어디일까요?" 
                        value={quizContent} 
                        onChange={(e) => setQuizContent(e.target.value)}
                        className="min-h-[140px] text-base leading-relaxed rounded-xl p-4 shadow-sm"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsQuizOpen(false)}>취소</Button>
                    <Button onClick={handleSendBroadcast} disabled={!quizContent.trim()} className="gradient-bg text-white border-0">
                      전송
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
          <div className="px-4 py-3 border-b border-border/50 grid grid-cols-3 gap-2">
            <div className="text-center"><p className="text-2xl font-black text-primary">{onlineStudents.length}</p><p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">접속</p></div>
            <div className="text-center"><p className="text-2xl font-black">{students.length}</p><p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">전체</p></div>
            <div className="text-center"><p className="text-2xl font-black text-warning">{helpNeeded.length}</p><p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">도움</p></div>
          </div>
          <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
              {students.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground"><Users className="mx-auto mb-2 h-8 w-8 opacity-30" />아직 입장한 학생이 없습니다</div>
              ) : students.map((s) => <StudentListItem key={s.id} student={s} isSelected={selectedStudentId === s.id} onClick={() => { setSelectedStudentId(s.id); setActiveTab("chat"); }} onToggleFreeze={(e) => { e.stopPropagation(); useRoomStore.getState().toggleFreezeStudent(currentRoom!.id, s.id, !s.isFrozen); }} isOnline={checkIsOnline(s, presenceNow)} />)}
            </div>
          </ScrollArea>
        </div>

        {/* Main */}
        <div className="flex-1 flex flex-col">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
            <div className="border-b border-border/50 px-6 pt-4 flex items-center justify-between">
              <TabsList className="bg-transparent">
                <TabsTrigger value="live-grid" className="gap-1.5"><LayoutGrid className="h-4 w-4" />실시간 현황</TabsTrigger>
                <TabsTrigger value="overview" className="gap-1.5"><Activity className="h-4 w-4" />전체 현황</TabsTrigger>
                <TabsTrigger value="chat" className="gap-1.5"><Eye className="h-4 w-4" />학생 상세</TabsTrigger>
              </TabsList>
              
              <div className="flex items-center gap-2">
                <NotificationCenter
                  notifications={notifications}
                  onMarkRead={(id) => setNotifications(prev => prev.filter(n => n.id !== id))}
                  onMarkAllRead={() => setNotifications([])}
                  onClickNotification={(n) => { setSelectedStudentId(n.studentId); setActiveTab("chat"); }}
                />
                <Button variant="outline" size="sm" className="gap-2 mb-2" onClick={() => setShareOpen(true)}>
                  <QrCode className="h-4 w-4" />
                  공유
                </Button>
              </div>
            </div>

            <TabsContent value="live-grid" className="flex-1 p-6 overflow-auto">
              {students.length === 0 ? (
                <div className="flex h-full items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <Users className="mx-auto mb-3 h-12 w-12 opacity-20" />
                    <p className="text-sm">아직 입장한 학생이 없습니다</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {students.map(student => {
                    const recentMessages = allMessages
                      .filter(m => m.studentId === student.id || (m.role === "system" && m.studentId === "all"));
                    return (
                      <LiveStudentCard 
                        key={student.id} 
                        student={student} 
                        messages={recentMessages}
                        isOnline={checkIsOnline(student, presenceNow)}
                        onClick={(id) => {
                          setSelectedStudentId(id);
                          setActiveTab("chat");
                        }} 
                        onToggleFreeze={(id) => {
                          useRoomStore.getState().toggleFreezeStudent(currentRoom!.id, id, !student.isFrozen);
                        }}
                      />
                    );
                  })}
                </div>
              )}
            </TabsContent>

            <TabsContent value="overview" className="flex-1 p-6 overflow-auto">
              <div className="flex justify-end mb-4 gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleGenerateSummary} 
                  disabled={isSummaryLoading || students.length === 0}
                  className="gap-2 min-w-[120px]"
                >
                  {isSummaryLoading ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  {isSummaryLoading ? "분석 중..." : "AI 세션 요약"}
                </Button>
                <Button variant="outline" size="sm" onClick={handleExportPDF} className="gap-2">
                  <Download className="h-4 w-4" />
                  PDF 내보내기
                </Button>
              </div>
              <div id="report-dashboard">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
                {[
                  { icon: Users, value: `${onlineStudents.length}/${students.length}`, label: "접속 학생", color: "primary" },
                  { icon: MessageSquare, value: allMessages.length, label: "총 메시지", color: "chart-2" },
                  { icon: HandHelping, value: helpNeeded.length, label: "도움 요청", color: "warning" },
                  { icon: AlertTriangle, value: flaggedStudents.length, label: "금칙어 감지", color: "destructive" },
                ].map((item, i) => (
                  <Card key={i} className="border-border/50"><CardContent className="p-4"><div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-xl bg-${item.color}/10 flex items-center justify-center`}><item.icon className={`h-5 w-5 text-${item.color}`} /></div>
                    <div><p className="text-2xl font-bold">{item.value}</p><p className="text-xs text-muted-foreground">{item.label}</p></div>
                  </div></CardContent></Card>
                ))}
              </div>
              <div className="mb-4 mt-8">
                <h3 className="font-bold text-lg">학습 분석 리포트</h3>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              {(() => {
                const ACHIEVE_THRESHOLD = 70;
                const goals = currentRoom.learningGoals ?? [];
                // For overall: a student is "achieved" if their average across all goals >= threshold
                const totalAchieved = students.filter(s => {
                  if (goals.length === 0) return false;
                  const avg = goals.reduce((sum, g) => sum + (s.goalProgress?.[g.id] ?? 0), 0) / goals.length;
                  return avg >= ACHIEVE_THRESHOLD;
                }).length;
                const totalNotAchieved = students.length - totalAchieved;
                // 0인 항목 필터링 → paddingAngle로 인한 빈 공간 제거
                const pieDataRaw = [
                  { name: "달성", value: totalAchieved, color: "oklch(0.65 0.2 150)" },
                  { name: "미달성", value: totalNotAchieved, color: "oklch(0.65 0.2 25)" },
                ];
                const pieData = pieDataRaw.filter(d => d.value > 0);
                const PIE_COLORS = pieData.map(d => d.color);

                // Compute Top Keywords
                const stopWords = new Set([
                  "그리고", "그런데", "이거", "저거", "그거", "왜냐하면", "수", "것", "등", "및", "네", "아니오", "알겠습니다", "선생님", "질문", "진짜", "너무", "많이", "근데", "저는", "제가", "그럼",
                  "있", "없", "같", "그렇", "어떤", "무슨", "어느", "어디", "누구", "언제", "무엇", "왜", "가장", "아주", "매우", "조금", "약간", "지금", "이제", "여기", "저기", "거기", "우리", "너희", "그들", "오늘", "내일", "어제", "먼저", "처음", "같이", "함께", "한눈", "알려", "주세", "보고", "대해", "위해",
                  "이런", "저런", "그런", "다른", "모든", "어떻", "알겠", "모르", "안녕", "반갑", "부탁", "감사", "고맙", "혹시", "의미",
                  "안", "못", "참", "잘", "더", "다", "또", "좀", "다시", "바로", "직접", "항상", "자주", "가끔", "얼마나",
                  "명", "개", "번", "시", "분", "초", "원", "살", "월", "일", "년", "볼까", "텐데", "괜찮", "약속", "필요", "사용", "나타"
                ]);
                const wordsCount: Record<string, number> = {};
                allMessages.forEach(m => {
                  if (m.role === "student" || m.role === "assistant" || m.role === "teacher") {
                    const cleanContent = m.content.replace(/\[HINT_REQUEST\]\s*/g, "");
                    const words = cleanContent.split(/[\s,.\?!~"'\(\)\[\]]+/);
                    words.forEach(w => {
                      let cleanW = w.replace(/들$/, ""); // 복수형 제거
                      
                      // 1차 어미/조사 분리 (동사성, 부사성, 긴 조사)
                      const suffix2 = /^(.*?)(에서|으로|까지|부터|입니다|습니다|어요|아요|듯이|처럼|마다|보다|로서|로써|라고|다는|라는|한다|이다|하다|하기|하러|인지|인데|할까|될까|위해|대해|주세|주세요|알려줘|알려|어떻게|무엇|그렇다면|없다면|있다면|있을까|없을까|있어|없어|있고|없고|같아|같아요|같다|있습|없습|하는|되는|있는|없는|된|한|할|될|그려진|나타낸|사용하|의미하|필요한|어려울|약속된)$/;
                      // 2차 기본 조사 분리
                      const suffix1 = /^(.*?)(은|는|이|가|을|를|에|의|로|과|와|도|만|야|아|고|면|며|지|네|요)$/;

                      const m2 = cleanW.match(suffix2);
                      if (m2 && m2[1].length >= 1) {
                        cleanW = m2[1];
                      } else {
                        const m1 = cleanW.match(suffix1);
                        if (m1 && m1[1].length >= 2) {
                          cleanW = m1[1];
                        }
                      }

                      // Allow English, exclude standalone numbers and Korean single alphabets
                      if (cleanW.length > 1 && !stopWords.has(cleanW) && !/^[0-9]+$/.test(cleanW) && !/^[ㄱ-ㅎㅏ-ㅣ]+$/.test(cleanW)) {
                        wordsCount[cleanW] = (wordsCount[cleanW] || 0) + 1;
                      }
                    });
                  }
                });
                const topKeywords = Object.entries(wordsCount).sort((a, b) => b[1] - a[1]).slice(0, 45);

                return (
                  <>
                  <Card className="border-border/50 lg:col-span-1">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Target className="h-4 w-4 text-primary" />
                        학습 목표 달성 현황
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {goals.length > 0 ? (
                        <div className="space-y-6">
                          {/* Pie Chart */}
                          <div className="flex flex-col items-center gap-6">
                            <div className="h-[180px] w-[180px] shrink-0">
                              <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                  <Pie
                                    data={pieData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={55}
                                    outerRadius={85}
                                    dataKey="value"
                                    stroke="none"
                                    paddingAngle={pieData.length > 1 ? 4 : 0}
                                  >
                                    {pieData.map((_, idx) => (
                                      <Cell key={idx} fill={PIE_COLORS[idx]} />
                                    ))}
                                  </Pie>
                                  <Tooltip
                                    content={({ active, payload }) => {
                                      if (active && payload && payload.length) {
                                        const d = payload[0].payload;
                                        return (
                                          <div className="rounded-lg border border-border/50 bg-card px-3 py-2 shadow-lg">
                                            <p className="text-sm font-semibold">{d.name}: {d.value}명</p>
                                          </div>
                                        );
                                      }
                                      return null;
                                    }}
                                  />
                                </PieChart>
                              </ResponsiveContainer>
                            </div>

                            {/* Summary stats */}
                            <div className="w-full space-y-4">
                              <div className="space-y-1 text-center">
                                <p className="text-xs text-muted-foreground font-medium">전체 학생</p>
                                <p className="text-3xl font-black tracking-tight">{students.length}<span className="text-base font-semibold text-muted-foreground ml-1">명</span></p>
                              </div>
                              <div className="flex gap-3">
                                <div className="flex-1 rounded-xl bg-success/10 p-3 text-center">
                                  <p className="text-2xl font-black text-success">{totalAchieved}</p>
                                  <p className="text-[11px] font-semibold text-success/80 mt-0.5">달성</p>
                                </div>
                                <div className="flex-1 rounded-xl bg-destructive/10 p-3 text-center">
                                  <p className="text-2xl font-black text-destructive">{totalNotAchieved}</p>
                                  <p className="text-[11px] font-semibold text-destructive/80 mt-0.5">미달성</p>
                                </div>
                              </div>
                              <p className="text-xs text-center text-muted-foreground">
                                ※ 달성 기준: 평균 {ACHIEVE_THRESHOLD}% 이상
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
                          설정된 학습 목표가 없습니다.
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="border-border/50 lg:col-span-2">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Activity className="h-4 w-4 text-primary" />
                        실시간 키워드 클라우드
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="h-[350px] flex items-center justify-center overflow-hidden w-full p-2">
                      {topKeywords.length > 0 ? (
                        <ResponsiveWordCloud keywords={topKeywords} tick={wcTick} />
                      ) : (
                        <div className="text-sm text-muted-foreground">
                          아직 대화 데이터가 충분하지 않습니다.
                        </div>
                      )}
                    </CardContent>
                  </Card>
                  </>
                );
              })()}
              </div>

              {/* Banned Word Trigger Logs Dashboard */}
              {(() => {
                const flaggedMsgs = allMessages.filter(m => m.role === "system" && m.flaggedWord);
                if (flaggedMsgs.length === 0) return null;

                // Aggregate frequency count
                const counts: Record<string, number> = {};
                flaggedMsgs.forEach(m => {
                  if (m.flaggedWord) {
                    counts[m.flaggedWord] = (counts[m.flaggedWord] || 0) + 1;
                  }
                });
                const sortedWordCounts = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);

                return (
                  <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Banned Word Trigger Logs Table */}
                    <Card className="border-border/50 lg:col-span-2">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2 text-destructive">
                          <AlertTriangle className="h-4 w-4" />
                          부적절 언어(금칙어) 감지 로그
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ScrollArea className="h-[220px]">
                          <div className="space-y-2.5">
                            {flaggedMsgs.slice().reverse().map((m) => {
                              const student = students.find(s => s.id === m.studentId);
                              const name = student ? student.nickname : "퇴장한 학생";
                              const timeStr = m.timestamp?.toDate
                                ? m.timestamp.toDate().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
                                : "방금 전";

                              return (
                                <div key={m.id} className="flex items-center justify-between p-3 rounded-xl bg-destructive/5 border border-destructive/10 text-xs">
                                  <div className="flex items-center gap-3">
                                    <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20 font-bold shrink-0">
                                      {m.flaggedWord}
                                    </Badge>
                                    <span className="font-semibold text-muted-foreground">{name}</span>
                                  </div>
                                  <span className="text-[10px] text-muted-foreground">{timeStr}</span>
                                </div>
                              );
                            })}
                          </div>
                        </ScrollArea>
                      </CardContent>
                    </Card>

                    {/* Top Banned Words Chart */}
                    <Card className="border-border/50 lg:col-span-1">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2 text-muted-foreground">
                          <AlertTriangle className="h-4 w-4 text-warning" />
                          최다 감지 금칙어
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {sortedWordCounts.map(([word, cnt], idx) => {
                            const pct = Math.round((cnt / flaggedMsgs.length) * 100);
                            return (
                              <div key={word} className="space-y-1">
                                <div className="flex items-center justify-between text-xs font-semibold">
                                  <span className="flex items-center gap-1.5">
                                    <span className="w-5 h-5 rounded bg-muted flex items-center justify-center text-[10px] text-muted-foreground font-mono">
                                      {idx + 1}
                                    </span>
                                    {word}
                                  </span>
                                  <span className="text-muted-foreground">{cnt}회 ({pct}%)</span>
                                </div>
                                <Progress value={pct} className="h-2 bg-muted [&>div]:bg-destructive" />
                              </div>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                );
              })()}

              {/* ─── 목표별 상세 대시보드 ─── */}
              {(currentRoom.learningGoals ?? []).length > 1 && (
                <div className="mt-6">
                  <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                    <Target className="h-5 w-5 text-primary" />
                    학습 목표별 상세 현황
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {(currentRoom.learningGoals ?? []).map((goal, goalIdx) => {
                      const achieved = students.filter(s => (s.goalProgress?.[goal.id] ?? 0) >= 70).length;
                      const avgProgress = students.length > 0
                        ? Math.round(students.reduce((sum, s) => sum + (s.goalProgress?.[goal.id] ?? 0), 0) / students.length)
                        : 0;
                      return (
                        <Card key={goal.id} className="border-border/50">
                          <CardContent className="p-4 space-y-3">
                            <div className="flex items-center gap-2">
                              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full gradient-bg text-xs font-bold text-white">
                                {goalIdx + 1}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold truncate">{goal.text}</p>
                                {goal.description && <p className="text-[10px] text-muted-foreground truncate">{goal.description}</p>}
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <Progress value={avgProgress} className="h-2.5 flex-1" />
                              <span className="text-sm font-bold text-primary w-12 text-right">{avgProgress}%</span>
                            </div>
                            <div className="flex gap-2 text-xs">
                              <span className="text-success font-semibold">✓ 달성 {achieved}명</span>
                              <span className="text-muted-foreground">/ {students.length}명</span>
                            </div>
                            {/* Student mini list */}
                            <div className="space-y-1.5 max-h-32 overflow-y-auto">
                              {students
                                .sort((a, b) => (b.goalProgress?.[goal.id] ?? 0) - (a.goalProgress?.[goal.id] ?? 0))
                                .slice(0, 6)
                                .map(s => (
                                  <div key={s.id} className="flex items-center gap-2 text-xs">
                                    <div className={`h-1.5 w-1.5 rounded-full ${checkIsOnline(s, presenceNow) ? "bg-success" : "bg-muted-foreground/30"}`} />
                                    <span className="flex-1 truncate">{s.nickname}</span>
                                    <Progress value={s.goalProgress?.[goal.id] ?? 0} className="h-1 w-16" />
                                    <span className="w-8 text-right font-medium">{s.goalProgress?.[goal.id] ?? 0}%</span>
                                  </div>
                                ))}
                              {students.length > 6 && (
                                <p className="text-[10px] text-muted-foreground text-center">+{students.length - 6}명 더</p>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}
              </div>
            </TabsContent>

            <TabsContent value="chat" className="flex-1 p-6 flex flex-col min-h-0 overflow-hidden">
              {selectedStudentId ? (
                <div className="flex flex-col gap-4 flex-1 min-h-0">
                  <div className="grid grid-cols-3 gap-4 shrink-0">
                    <Card className="border-border/50">
                      <CardContent className="p-4 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">메시지 수</p>
                          <p className="text-3xl font-black tracking-tighter">{students.find((s) => s.id === selectedStudentId)?.stats?.messageCount ?? 0}</p>
                        </div>
                        <MessageSquare className="h-10 w-10 text-primary/30" />
                      </CardContent>
                    </Card>
                    <Card className="border-border/50">
                      <CardContent className="p-4 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">힌트 요청</p>
                          <p className="text-3xl font-black tracking-tighter">{students.find((s) => s.id === selectedStudentId)?.stats?.hintCount ?? 0}</p>
                        </div>
                        <Lightbulb className="h-10 w-10 text-warning/30" />
                      </CardContent>
                    </Card>
                    <Card className="border-border/50">
                      <CardContent className="p-4 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">상태</p>
                          <p className="text-lg font-bold mt-1">
                            {students.find((s) => s.id === selectedStudentId)?.flagged ? (
                              <span className="text-destructive flex items-center gap-1 text-sm"><AlertTriangle className="h-4 w-4"/> 주의 필요</span>
                            ) : students.find((s) => s.id === selectedStudentId)?.needsHelp ? (
                              <div className="flex items-center gap-2">
                                <span className="text-warning flex items-center gap-1 text-sm"><HandHelping className="h-4 w-4"/> 도움 요청</span>
                                <Button variant="outline" size="sm" className="h-6 text-[10px] px-2" onClick={async () => {
                                  await useRoomStore.getState().requestHelp(currentRoom!.id, selectedStudentId, false);
                                  // 학생에게 도움 확인 알림 전송
                                  const { addDoc, collection, serverTimestamp } = await import("firebase/firestore");
                                  await addDoc(collection(db, "rooms", currentRoom!.id, "messages"), {
                                    studentId: selectedStudentId,
                                    role: "system",
                                    type: "notice",
                                    content: "✅ 선생님이 도움 요청을 확인했습니다. 곧 도움이 올 거예요!",
                                    timestamp: serverTimestamp(),
                                  });
                                  toast.success("도움 요청이 해결됨으로 표시되었습니다.");
                                }}>해결 완료</Button>
                              </div>
                            ) : (
                              <span className="text-success flex items-center gap-1 text-sm"><Check className="h-4 w-4"/> 양호</span>
                            )}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                  <Card className="border-border/50 flex flex-col" style={{ maxHeight: 'calc(100vh - 340px)' }}>
                    <CardHeader className="pb-3 border-b border-border/50 shrink-0"><CardTitle className="text-base flex items-center gap-2"><Eye className="h-4 w-4 text-primary" />{students.find((s) => s.id === selectedStudentId)?.nickname}님의 대화 내역</CardTitle></CardHeader>
                    <CardContent ref={detailChatRef} className="flex-1 p-0 overflow-y-auto"><div className="p-4 space-y-3">
                      {studentMessages.length === 0 ? <p className="text-center text-sm text-muted-foreground py-8">아직 대화가 없습니다</p> : studentMessages.map((msg) => (
                        <div key={msg.id} className={`flex ${msg.role === "student" ? "justify-end" : "justify-start"}`}>
                          <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                            msg.role === "student" 
                              ? msg.content.includes("[HINT_REQUEST]")
                                ? "bg-gradient-to-r from-amber-100 to-orange-100 text-amber-900 border border-amber-300 rounded-br-md"
                                : "bg-primary text-primary-foreground rounded-br-md ml-auto" 
                              : msg.role === "system" 
                                ? msg.type === "quiz"
                                  ? "bg-indigo-50 text-indigo-900 border border-indigo-200"
                                  : msg.type === "notice"
                                    ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
                                    : "bg-destructive/10 text-destructive border border-destructive/25 font-medium" 
                                : msg.role === "teacher"
                                  ? "bg-blue-50 text-blue-900 border border-blue-200"
                                  : "bg-muted rounded-bl-md"
                          }`}>
                            {msg.imageUrl && <img src={msg.imageUrl} alt="attached" className="max-w-full rounded-md mb-2 max-h-40 object-contain" />}
                            {msg.role === "system" && msg.content.includes("AI 오류:") ? (
                              "⚠️ 앗, AI 선생님과 연결이 잠시 끊어졌어요. 조금 뒤에 다시 시도해 주세요! 🥲"
                            ) : msg.content.includes("[HINT_REQUEST]") ? (
                              <div className="flex items-center gap-1.5 font-semibold">
                                <span>💡</span>
                                <span>{msg.content.replace(/\[HINT_REQUEST\]\s*/g, "")}</span>
                              </div>
                            ) : msg.role === "system" && (msg.type === "quiz" || msg.type === "notice") ? (
                              <div className="prose prose-sm max-w-none [&>p]:mb-1 [&>p:last-child]:mb-0 whitespace-pre-wrap">
                                <ReactMarkdown>{msg.content}</ReactMarkdown>
                              </div>
                            ) : msg.role === "assistant" ? (
                              <div className="prose prose-sm max-w-none [&>p]:mb-1 [&>p:last-child]:mb-0 whitespace-pre-wrap">
                                <ReactMarkdown>{msg.content}</ReactMarkdown>
                              </div>
                            ) : msg.role === "teacher" ? (
                              <div className="flex items-center gap-2">
                                <span className="text-blue-500">👨‍🏫</span>
                                <span className="font-medium whitespace-pre-wrap">{msg.content}</span>
                              </div>
                            ) : (
                              <span className="whitespace-pre-wrap">{msg.content.replace(/\[HINT_REQUEST\]\s*/g, "")}</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div></CardContent>
                    
                    {/* Teacher Chat Input */}
                    <div className="p-4 border-t border-border/50 shrink-0 bg-background/50">
                      <form onSubmit={handleSendTeacherMessage} className="flex gap-2">
                        <Input 
                          value={teacherMessage}
                          onChange={(e) => setTeacherMessage(e.target.value)}
                          placeholder="학생에게 직접 메시지를 보냅니다..."
                          className="flex-1 rounded-full px-5 h-[44px]"
                          autoComplete="off"
                        />
                        <Button type="submit" disabled={!teacherMessage.trim()} className="h-[44px] px-6 rounded-full shadow-sm">전송</Button>
                      </form>
                    </div>
                  </Card>
                </div>
              ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground"><div className="text-center"><Eye className="mx-auto mb-3 h-12 w-12 opacity-20" /><p className="text-sm">왼쪽 목록에서 학생을 선택하면</p><p className="text-sm">대화 내용을 미리볼 수 있습니다</p></div></div>
              )}
            </TabsContent>

          </Tabs>
        </div>
      </div>
      
      {currentRoom && (
        <ShareDialog 
          room={currentRoom} 
          open={shareOpen} 
          onOpenChange={setShareOpen} 
        />
      )}

      {/* AI Session Summary Dialog */}
      <Dialog open={isSummaryOpen} onOpenChange={setIsSummaryOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              AI 학생별 세션 요약 리포트
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh] pr-4">
            <div className="space-y-4 py-2">
              {sessionSummaries.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Sparkles className="mx-auto mb-3 h-10 w-10 opacity-20" />
                  <p className="text-sm">요약할 대화 데이터가 부족합니다.</p>
                  <p className="text-xs mt-1">학생들이 AI와 더 많이 대화하면 요약이 생성됩니다.</p>
                </div>
              ) : sessionSummaries.map((summary) => (
                <Card key={summary.studentId} className="border-border/50">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center">
                        <Users className="h-3.5 w-3.5 text-primary" />
                      </div>
                      {summary.nickname}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="bg-blue-500/5 rounded-lg p-3 border border-blue-500/10">
                      <p className="text-[11px] font-bold text-blue-600 mb-1">📌 주요 질문 내용</p>
                      <p className="text-muted-foreground text-xs leading-relaxed">{summary.mainQuestions}</p>
                    </div>
                    <div className="bg-amber-500/5 rounded-lg p-3 border border-amber-500/10">
                      <p className="text-[11px] font-bold text-amber-600 mb-1">⚠️ 취약점</p>
                      <p className="text-muted-foreground text-xs leading-relaxed">{summary.weakPoints}</p>
                    </div>
                    <div className="bg-green-500/5 rounded-lg p-3 border border-green-500/10">
                      <p className="text-[11px] font-bold text-green-600 mb-1">✅ 달성한 학습 목표</p>
                      <p className="text-muted-foreground text-xs leading-relaxed">{summary.achievedGoals}</p>
                    </div>
                    <div className="bg-purple-500/5 rounded-lg p-3 border border-purple-500/10">
                      <p className="text-[11px] font-bold text-purple-600 mb-1">📋 종합 평가</p>
                      <p className="text-muted-foreground text-xs leading-relaxed">{summary.overallAssessment}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSummaryOpen(false)}>닫기</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
