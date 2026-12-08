import { useEffect, useState, useRef, useMemo, useCallback, Suspense, lazy } from "react";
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
import { AdvisoryWidget } from "@/components/dashboard/AdvisoryWidget";
import { NotificationCenter, type Notification } from "@/components/dashboard/NotificationCenter";
import { getSentimentInfo } from "@/lib/sentimentAnalyzer";
import { generateAllSummaries } from "@/lib/sessionSummary";
import type { StudentSessionSummary } from "@/types";
import ReactMarkdown from "react-markdown";
import { RoomRepository, StudentRepository } from "@/repositories/roomRepository";
import { checkIsOnline } from "@/lib/presence";

const PRAISE_BADGES = [
  { badgeId: "creative", label: "창의성 대장", emoji: "💡", color: "bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/20" },
  { badgeId: "logical", label: "논리적인 답변", emoji: "🧠", color: "bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border-indigo-500/20" },
  { badgeId: "explorer", label: "도전 정신 우수", emoji: "🔥", color: "bg-destructive/10 hover:bg-destructive/20 text-destructive border-destructive/20" },
  { badgeId: "focused", label: "집중력 최고", emoji: "🌟", color: "bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 border-yellow-500/20" },
  { badgeId: "socratic_peer", label: "소크라테스 동반자", emoji: "🏛️", color: "bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 border-purple-500/20" },
];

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

// Cache and helper for modern color format -> rgb conversion (html2canvas compatibility with Tailwind v4)
const modernColorCache = new Map<string, string>();
let tempCanvas: HTMLCanvasElement | null = null;
let tempCtx: CanvasRenderingContext2D | null = null;

function isModernColor(val: string): boolean {
  const v = val.toLowerCase();
  return (
    v.includes("oklch") ||
    v.includes("oklab") ||
    v.includes("color-mix") ||
    v.includes("lab(") ||
    v.includes("lch(") ||
    v.includes("hwb(")
  );
}

function modernColorToRgb(colorStr: string): string {
  if (modernColorCache.has(colorStr)) {
    return modernColorCache.get(colorStr)!;
  }
  try {
    if (!tempCanvas) {
      tempCanvas = document.createElement("canvas");
      tempCanvas.width = 1;
      tempCanvas.height = 1;
      tempCtx = tempCanvas.getContext("2d", { willReadFrequently: true });
    }
    if (tempCtx) {
      tempCtx.clearRect(0, 0, 1, 1);
      tempCtx.fillStyle = colorStr;
      tempCtx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = tempCtx.getImageData(0, 0, 1, 1).data;
      const rgbStr = a === 255 
        ? `rgb(${r}, ${g}, ${b})` 
        : `rgba(${r}, ${g}, ${b}, ${a / 255})`;
      modernColorCache.set(colorStr, rgbStr);
      return rgbStr;
    }
  } catch (e) {
    console.warn("Failed to convert modern color:", colorStr, e);
  }
  return colorStr;
}

const ResponsiveWordCloud = lazy(() => import("@/components/dashboard/ResponsiveWordCloud"));

export function MonitorRoom() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { currentRoom, students, subscribeToRoom, subscribeToStudents, updateRoomStatus } = useRoomStore();
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [allMessages, setAllMessages] = useState<Message[]>([]);
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);
  const showAllMessages = selectedStudentId !== null && expandedStudentId === selectedStudentId;

  const [quizContent, setQuizContent] = useState("");
  const [broadcastType, setBroadcastType] = useState<"notice" | "quiz">("notice");
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("live-grid");
  const [sessionSummaries, setSessionSummaries] = useState<StudentSessionSummary[]>([]);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  
  const [teacherMessage, setTeacherMessage] = useState("");
  const [wcTick, setWcTick] = useState(0);
  const [presenceNow, setPresenceNow] = useState(new Date());
  const detailChatRef = useRef<HTMLDivElement>(null);

  // 1. 금칙어 감지 메시지 및 단어 빈도수 캐싱
  const { flaggedMsgs, sortedWordCounts } = useMemo(() => {
    const flagged = allMessages.filter(m => m.role === "system" && m.flaggedWord);
    const counts: Record<string, number> = {};
    flagged.forEach(m => {
      if (m.flaggedWord) {
        counts[m.flaggedWord] = (counts[m.flaggedWord] || 0) + 1;
      }
    });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
    return { flaggedMsgs: flagged, sortedWordCounts: sorted };
  }, [allMessages]);

  // 2. 워드클라우드용 핵심 키워드 계산 캐싱
  const topKeywords = useMemo(() => {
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
        const words = cleanContent.split(/[\s,.?!~"'()[\]]+/);
        words.forEach(w => {
          let cleanW = w.replace(/들$/, "");
          const suffix2 = /^(.*?)(에서|으로|까지|부터|입니다|습니다|어요|아요|듯이|처럼|마다|보다|로서|로써|라고|다는|라는|한다|이다|하다|하기|하러|인지|인데|할까|될까|위해|대해|주세|주세요|알려줘|알려|어떻게|무엇|그렇다면|없다면|있다면|있을까|없을까|있어|없어|있고|없고|같아|같아요|같다|있습|없습|하는|되는|있는|없는|된|한|할|될|그려진|나타낸|사용하|의미하|필요한|어려울|약속된)$/;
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

          if (cleanW.length > 1 && !stopWords.has(cleanW) && !/^[0-9]+$/.test(cleanW) && !/^[ㄱ-ㅎㅏ-ㅣ]+$/.test(cleanW)) {
            wordsCount[cleanW] = (wordsCount[cleanW] || 0) + 1;
          }
        });
      }
    });
    return Object.entries(wordsCount).sort((a, b) => b[1] - a[1]).slice(0, 45);
  }, [allMessages]);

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
    if (currentRoom?.themeColor) {
      import("@/lib/theme").then(({ applyThemeColor }) => {
        applyThemeColor(currentRoom.themeColor);
      });
    }
    return () => {
      import("@/lib/theme").then(({ applyThemeColor }) => {
        applyThemeColor(undefined);
      });
    };
  }, [currentRoom?.themeColor]);

  useEffect(() => {
    if (!roomId) return;
    const u1 = subscribeToRoom(roomId);
    const u2 = subscribeToStudents(roomId);
    return () => { u1(); u2(); };
  }, [roomId, subscribeToRoom, subscribeToStudents]);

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

  // ─── Phase 18: 메시지 grouping useMemo 및 stable callbacks ───
  const messagesByStudent = useMemo(() => {
    const map: Record<string, Message[]> = {};
    // initialize for all students to avoid undefined access
    students.forEach(s => {
      map[s.id] = [];
    });
    
    // system all messages
    const systemAll = allMessages.filter(m => m.role === "system" && m.studentId === "all");
    
    allMessages.forEach(m => {
      if (m.studentId && m.studentId !== "all") {
        if (!map[m.studentId]) map[m.studentId] = [];
        map[m.studentId].push(m);
      }
    });

    // Merge systemAll messages and sort
    students.forEach(s => {
      if (systemAll.length > 0) {
        map[s.id] = [...map[s.id], ...systemAll].sort((a, b) => {
          const tA = a.timestamp?.toMillis ? a.timestamp.toMillis() : (a.timestamp?.seconds ? a.timestamp.seconds * 1000 : 0);
          const tB = b.timestamp?.toMillis ? b.timestamp.toMillis() : (b.timestamp?.seconds ? b.timestamp.seconds * 1000 : 0);
          return tA - tB;
        });
      } else {
        map[s.id].sort((a, b) => {
          const tA = a.timestamp?.toMillis ? a.timestamp.toMillis() : (a.timestamp?.seconds ? a.timestamp.seconds * 1000 : 0);
          const tB = b.timestamp?.toMillis ? b.timestamp.toMillis() : (b.timestamp?.seconds ? b.timestamp.seconds * 1000 : 0);
          return tA - tB;
        });
      }
    });
    return map;
  }, [students, allMessages]);

  const handleStudentClick = useCallback((id: string) => {
    setSelectedStudentId(id);
    setActiveTab("chat");
  }, []);

  const handleStudentFreeze = useCallback((id: string) => {
    const student = students.find(s => s.id === id);
    if (student && currentRoom) {
      useRoomStore.getState().toggleFreezeStudent(currentRoom.id, id, !student.isFrozen);
    }
  }, [students, currentRoom]);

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
    setIsExporting(true);
    toast.info("리포트를 고해상도 PDF로 준비하고 있습니다. 잠시만 기다려 주세요... 📄");
    
    // Wait for DOM to render the hidden template
    setTimeout(async () => {
      // Intercept window.getComputedStyle to translate modern color formats (oklch, oklab, color-mix, etc.) to rgb for html2canvas compatibility with Tailwind v4
      const originalGetComputedStyle = window.getComputedStyle;
      window.getComputedStyle = (el, pseudoElt) => {
        const style = originalGetComputedStyle(el, pseudoElt);
        return new Proxy(style, {
          get(target, prop) {
            if (prop === "getPropertyValue") {
              return function (propertyName: string) {
                const val = target.getPropertyValue(propertyName);
                if (typeof val === "string" && isModernColor(val)) {
                  return modernColorToRgb(val);
                }
                return val;
              };
            }
            const value = Reflect.get(target, prop);
            if (typeof value === "string" && isModernColor(value)) {
              return modernColorToRgb(value);
            }
            if (typeof value === "function") {
              return value.bind(target);
            }
            return value;
          }
        }) as CSSStyleDeclaration;
      };

      try {
        const { default: jsPDF } = await import("jspdf");
        const { default: html2canvas } = await import("html2canvas");

        const element = document.getElementById("pdf-report-template");
        if (!element) {
          toast.error("리포트 템플릿을 생성하지 못했습니다.");
          setIsExporting(false);
          return;
        }

        const canvas = await html2canvas(element, {
          scale: 2, // High resolution retina quality
          useCORS: true,
          logging: false,
          allowTaint: true,
          backgroundColor: "#ffffff",
        });

        const imgData = canvas.toDataURL("image/jpeg", 0.95);
        const pdf = new jsPDF("p", "mm", "a4");
        const imgWidth = 210; // A4 width in mm
        const pageHeight = 297; // A4 height in mm
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        let heightLeft = imgHeight;
        let position = 0;

        // First page
        pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;

        // Subsequent pages if height overflows
        while (heightLeft >= 0) {
          position = heightLeft - imgHeight;
          pdf.addPage();
          pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;
        }

        const titleClean = currentRoom.title.replace(/\s+/g, "_");
        const dateClean = new Date().toLocaleDateString("ko-KR").replace(/\s+/g, "");
        pdf.save(`${titleClean}_Performance_Report_${dateClean}.pdf`);
        toast.success("PDF 리포트가 성공적으로 다운로드되었습니다! 🚀");
      } catch (error) {
        console.error("PDF export failed:", error);
        toast.error("PDF 생성 중 오류가 발생했습니다.");
      } finally {
        // Restore original getComputedStyle
        window.getComputedStyle = originalGetComputedStyle;
        setIsExporting(false);
      }
    }, 500);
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
              ) : students.map((s) => (
                <StudentListItem 
                  key={s.id} 
                  student={s} 
                  isSelected={selectedStudentId === s.id} 
                  onClick={() => handleStudentClick(s.id)} 
                  onToggleFreeze={(e) => { e.stopPropagation(); handleStudentFreeze(s.id); }} 
                  isOnline={checkIsOnline(s, presenceNow)} 
                />
              ))}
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

            <TabsContent value="live-grid" className="flex-1 p-6 overflow-hidden flex flex-col md:flex-row gap-6 min-h-0">
              {students.length === 0 ? (
                <div className="flex-1 flex h-full items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <Users className="mx-auto mb-3 h-12 w-12 opacity-20" />
                    <p className="text-sm">아직 입장한 학생이 없습니다</p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Left Column: Live Grid */}
                  <div className="flex-1 overflow-y-auto pr-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                      {students.map(student => (
                        <LiveStudentCard 
                          key={student.id} 
                          student={student} 
                          messages={messagesByStudent[student.id] || []}
                          isOnline={checkIsOnline(student, presenceNow)}
                          onClick={handleStudentClick} 
                          onToggleFreeze={handleStudentFreeze}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Right Column: Advisory Widget */}
                  <div className="w-full md:w-80 shrink-0 h-full max-h-full overflow-hidden flex flex-col">
                    <AdvisoryWidget 
                      students={students}
                      allMessages={allMessages}
                      presenceNow={presenceNow}
                      onSelectStudent={(id) => {
                        setSelectedStudentId(id);
                        setActiveTab("chat");
                      }}
                    />
                  </div>
                </>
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
                // topKeywords is now cached via useMemo at the component level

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
                        <Suspense fallback={<div className="h-[300px] flex items-center justify-center text-sm text-muted-foreground animate-pulse">워드클라우드 분석 중...</div>}>
                          <ResponsiveWordCloud keywords={topKeywords} tick={wcTick} />
                        </Suspense>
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
                if (flaggedMsgs.length === 0) return null;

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

              {/* ─── 실시간 돌발 퀴즈 현황판 (Live Quiz Tracker Board) ─── */}
              {(() => {
                const latestTeacherQuiz = [...allMessages]
                  .reverse()
                  .find((m) => m.role === "system" && m.type === "quiz");

                if (!latestTeacherQuiz) return null;

                const submittedStudents = students.filter(
                  (s) => s.quizAnsweredFor === latestTeacherQuiz.id
                );
                const submissionRate = students.length > 0
                  ? Math.round((submittedStudents.length / students.length) * 100)
                  : 0;

                return (
                  <div className="mt-8 border-t border-border/30 pt-6">
                    <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                      <Lightbulb className="h-5 w-5 text-warning" />
                      실시간 돌발 퀴즈 제출 현황
                    </h3>
                    <div className="grid gap-6 grid-cols-1 lg:grid-cols-3">
                      {/* Left: Quiz Info and Summary Stats */}
                      <Card className="border-border/50">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm font-semibold flex items-center gap-2">
                            <span>📝</span>
                            최근 출제된 퀴즈 내용
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="p-3 bg-muted/40 rounded-xl text-xs font-medium leading-relaxed whitespace-pre-wrap text-muted-foreground border border-border/20">
                            {latestTeacherQuiz.content.replace(/📝 \*\*선생님의 퀴즈\*\*\n\n/g, "")}
                          </div>
                          <div className="flex gap-4 items-center justify-between">
                            <div className="space-y-0.5">
                              <p className="text-[10px] uppercase font-bold text-muted-foreground">제출률</p>
                              <p className="text-3xl font-black text-indigo-600">{submissionRate}%</p>
                            </div>
                            <div className="text-right">
                              <p className="text-[10px] uppercase font-bold text-muted-foreground">제출한 인원</p>
                              <p className="text-base font-bold text-muted-foreground">
                                <span className="text-indigo-600 font-extrabold">{submittedStudents.length}</span> / {students.length}명
                              </p>
                            </div>
                          </div>
                          <Progress value={submissionRate} className="h-2 [&>div]:bg-indigo-600" />
                        </CardContent>
                      </Card>

                      {/* Right: Student submission details list */}
                      <Card className="border-border/50 lg:col-span-2">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm font-semibold flex items-center gap-2">
                            <span>👥</span>
                            학생별 제출 답안 목록
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ScrollArea className="h-[180px]">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pr-3">
                              {students.map((s) => {
                                const submitted = s.quizAnsweredFor === latestTeacherQuiz.id;
                                return (
                                  <div
                                    key={s.id}
                                    className={`flex items-center justify-between p-2.5 rounded-xl border text-xs ${
                                      submitted
                                        ? "bg-indigo-50/20 border-indigo-100"
                                        : "bg-muted/10 border-border/40 opacity-70"
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <div className={`h-1.5 w-1.5 rounded-full ${submitted ? "bg-indigo-500 animate-pulse" : "bg-muted-foreground/30"}`} />
                                      <span className="font-bold truncate">{s.nickname}</span>
                                    </div>
                                    <div className="shrink-0 flex items-center gap-1.5">
                                      {submitted ? (
                                        <Badge
                                          variant="outline"
                                          className="bg-indigo-100/30 text-indigo-700 border-indigo-200/50 font-bold max-w-[120px] truncate"
                                          title={s.quizAnswer ?? ""}
                                        >
                                          {s.quizAnswer}
                                        </Badge>
                                      ) : (
                                        <span className="text-[10px] text-muted-foreground font-semibold">미제출</span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </ScrollArea>
                        </CardContent>
                      </Card>
                    </div>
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

                  {/* 칭찬 배지 실시간 전송 위젯 */}
                  <Card className="border-border/50 shrink-0 bg-card/60 backdrop-blur-sm shadow-sm">
                    <CardContent className="p-3.5">
                      <p className="text-xs font-bold text-muted-foreground mb-2.5 flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-primary animate-pulse" />
                        실시간 칭찬 배지 전송
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {PRAISE_BADGES.map((badge) => (
                          <button
                            key={badge.badgeId}
                            onClick={async () => {
                              try {
                                await StudentRepository.sendPraiseBadge(currentRoom!.id, selectedStudentId, badge);
                                toast.success(`${students.find(s => s.id === selectedStudentId)?.nickname} 학생에게 '${badge.label}' 배지를 보냈습니다! 🚀`);
                              } catch (err) {
                                console.error("Failed to send praise badge:", err);
                                toast.error("배지 전송에 실패했습니다.");
                              }
                            }}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition-all hover:scale-105 active:scale-95 ${badge.color}`}
                          >
                            <span>{badge.emoji}</span>
                            <span>{badge.label}</span>
                          </button>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-border/50 flex flex-col" style={{ maxHeight: 'calc(100vh - 430px)' }}>
                    <CardHeader className="pb-3 border-b border-border/50 shrink-0"><CardTitle className="text-base flex items-center gap-2"><Eye className="h-4 w-4 text-primary" />{students.find((s) => s.id === selectedStudentId)?.nickname}님의 대화 내역</CardTitle></CardHeader>
                    <CardContent ref={detailChatRef} className="flex-1 p-0 overflow-y-auto"><div className="p-4 space-y-3">
                      {studentMessages.length === 0 ? (
                        <p className="text-center text-sm text-muted-foreground py-8">아직 대화가 없습니다</p>
                      ) : (
                        <>
                          {studentMessages.length > 60 && !showAllMessages && (
                            <div className="flex justify-center mb-3">
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-xs bg-primary/5 hover:bg-primary/10 border-primary/20 text-primary rounded-full px-4 py-1.5 cursor-pointer shadow-sm hover:scale-105 transition-all font-semibold"
                                onClick={() => setExpandedStudentId(selectedStudentId)}
                              >
                                💬 이전 대화 불러오기 (+{studentMessages.length - 60}개)
                              </Button>
                            </div>
                          )}
                          {(showAllMessages ? studentMessages : studentMessages.slice(-60)).map((msg) => (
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
                        </>
                      )}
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

      {/* ─── Premium PDF Report Template (Off-screen render during export) ─── */}
      {isExporting && (
        <div 
          id="pdf-report-template" 
          className="bg-white text-slate-800 p-10 flex flex-col gap-6"
          style={{ 
            position: "absolute", 
            left: "-9999px", 
            top: "-9999px", 
            width: "800px",
            zIndex: -9999,
            fontFamily: "Pretendard, system-ui, sans-serif"
          }}
        >
          {/* Header */}
          <div className="border-b-2 border-indigo-200 pb-5 flex justify-between items-end">
            <div>
              <h1 className="text-2xl font-black text-indigo-600 leading-tight">{currentRoom.title}</h1>
              <p className="text-sm text-slate-500 mt-1.5 font-semibold">
                {currentRoom.subject} · {currentRoom.gradeLevel} · 담당 교사: {currentRoom.teacherName} 선생님
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">EduChat Performance Report</p>
              <p className="text-xs font-bold text-slate-600 mt-1">{new Date().toLocaleDateString("ko-KR")}</p>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-4 gap-4">
            <div className="border border-slate-100 bg-slate-50/70 rounded-2xl p-4 text-center">
              <p className="text-xs font-bold text-slate-400 mb-1">전체 학생 수</p>
              <p className="text-xl font-black text-indigo-600">{students.length}명</p>
              <p className="text-[10px] text-slate-500 mt-0.5">온라인: {onlineStudents.length}명</p>
            </div>
            <div className="border border-slate-100 bg-slate-50/70 rounded-2xl p-4 text-center">
              <p className="text-xs font-bold text-slate-400 mb-1">전체 메시지 수</p>
              <p className="text-xl font-black text-slate-800">{allMessages.length}개</p>
            </div>
            <div className="border border-slate-100 bg-slate-50/70 rounded-2xl p-4 text-center">
              <p className="text-xs font-bold text-slate-400 mb-1">도움 요청 수</p>
              <p className="text-xl font-black text-amber-500">{helpNeeded.length}건</p>
            </div>
            <div className="border border-slate-100 bg-slate-50/70 rounded-2xl p-4 text-center">
              <p className="text-xs font-bold text-slate-400 mb-1">경고 감지 수</p>
              <p className="text-xl font-black text-red-500">{flaggedStudents.length}건</p>
            </div>
          </div>

          {/* Learning Goals */}
          <div className="space-y-3 mt-2">
            <h3 className="text-sm font-black text-slate-800 flex items-center gap-1.5">🎯 수업 학습 목표 목록</h3>
            <div className="grid grid-cols-1 gap-2.5">
              {currentRoom.learningGoals?.map((goal, idx) => {
                const achieved = students.filter(s => (s.goalProgress?.[goal.id] ?? 0) >= 70).length;
                const avg = students.length > 0
                  ? Math.round(students.reduce((sum, s) => sum + (s.goalProgress?.[goal.id] ?? 0), 0) / students.length)
                  : 0;
                return (
                  <div key={goal.id} className="border border-slate-100 bg-slate-50/40 rounded-2xl p-4 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-600 border border-indigo-100">
                        {idx + 1}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{goal.text}</p>
                        {goal.description && <p className="text-xs text-slate-400 mt-0.5">{goal.description}</p>}
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-4">
                      <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">평균 달성도: {avg}%</span>
                      <p className="text-[10px] text-slate-400 mt-1.5 font-medium">달성 인원: {achieved}/{students.length}명</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Student Achievement Matrix */}
          <div className="space-y-3 mt-2">
            <h3 className="text-sm font-black text-slate-800">📊 학생별 학습 목표 달성 현황 (Achievement Matrix)</h3>
            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                    <th className="p-3 font-bold">학생명</th>
                    {currentRoom.learningGoals?.map((_, idx) => (
                      <th key={idx} className="p-3 font-bold">목표 {idx + 1}</th>
                    ))}
                    <th className="p-3 text-right font-bold">평균 진행도</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => {
                    let total = 0;
                    return (
                      <tr key={student.id} className="border-b border-slate-100 hover:bg-slate-50/30">
                        <td className="p-3 font-semibold text-slate-700">{student.nickname}</td>
                        {currentRoom.learningGoals?.map((goal) => {
                          const val = student.goalProgress?.[goal.id] ?? 0;
                          total += val;
                          return (
                            <td 
                              key={goal.id} 
                              className={`p-3 font-bold ${
                                val >= 70 ? "text-green-600" : val > 0 ? "text-amber-600" : "text-slate-400"
                              }`}
                            >
                              {val}%
                            </td>
                          );
                        })}
                        <td className="p-3 text-right font-black text-indigo-600">
                          {currentRoom.learningGoals?.length ? Math.round(total / currentRoom.learningGoals.length) : 0}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* AI Student Session Summaries */}
          {sessionSummaries.length > 0 && (
            <div className="space-y-4 mt-2">
              <h3 className="text-sm font-black text-slate-800">🤖 AI 학생별 대화 진단 요약</h3>
              <div className="grid grid-cols-1 gap-4">
                {sessionSummaries.map((summary) => (
                  <div key={summary.studentId} className="border border-slate-200 rounded-2xl p-4 bg-slate-50/20 space-y-3 shadow-sm">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                      <h4 className="text-sm font-bold text-indigo-600 flex items-center gap-1.5">
                        👤 {summary.nickname} 학생 요약
                      </h4>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-3">
                        <p className="font-bold text-blue-600 mb-1">📌 주요 질문 내용</p>
                        <p className="text-slate-600 leading-relaxed text-[11px]">{summary.mainQuestions}</p>
                      </div>
                      <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-3">
                        <p className="font-bold text-amber-600 mb-1">⚠️ 이해에 어려움을 겪은 취약점</p>
                        <p className="text-slate-600 leading-relaxed text-[11px]">{summary.weakPoints}</p>
                      </div>
                      <div className="bg-green-50/50 border border-green-100 rounded-xl p-3 col-span-2">
                        <p className="font-bold text-green-600 mb-1">📋 종합 평가 및 추천 지도 방안</p>
                        <p className="text-slate-600 leading-relaxed text-[11px]">{summary.overallAssessment}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Key Topics */}
          {topKeywords.length > 0 && (
            <div className="space-y-2 border-t border-slate-100 pt-4 mt-2">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">주요 학습 키워드 빈도</h3>
              <p className="text-xs text-slate-600 font-semibold leading-relaxed">
                {topKeywords.map(([w, c]) => `${w} (${c}회)`).join("   |   ")}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
