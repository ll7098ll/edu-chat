import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { useRoomStore } from "@/stores/roomStore";
import { useChatStore } from "@/stores/chatStore";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Send, Lightbulb, LogOut,
  Image as ImageIcon, X, Siren, ArrowDown, WifiOff,
  Mic, Sparkles
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { AIAvatar } from "@/components/chat/AIAvatar";
import { ChatBubble } from "@/components/chat/ChatBubble";
import { SuggestedChips } from "@/components/chat/SuggestedChips";
import { QuickReaction } from "@/components/chat/QuickReaction";
import { TypingIndicator } from "@/components/chat/TypingIndicator";
import { ConfettiEffect } from "@/components/effects/ConfettiEffect";
import { MicroRoadmap } from "@/components/chat/MicroRoadmap";
import { toast } from "sonner";
import { HINT_REQUEST_PREFIX } from "@/lib/prompts";
import type { PraiseBadge } from "@/types";

interface SpeechRecognitionResultEvent {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface WindowWithSpeechRecognition extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

/** Generate contextual suggestion chips based on room topic */
function getSuggestions(title: string, subject: string): string[] {
  return [
    `${title}이(가) 뭔가요?`,
    `${subject}에서 이 개념이 왜 중요한가요?`,
    `예시를 들어 설명해주세요`,
    `쉽게 이해하는 방법이 있나요?`,
  ];
}

export function StudentChat() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { 
    currentRoom, 
    currentStudent, 
    isStudentLoading, 
    subscribeToRoom, 
    subscribeToCurrentStudent, 
    requestHelp, 
    leaveRoom,
    updatePresence
  } = useRoomStore();
  
  const { 
    messages, 
    isStreaming, 
    streamingContent, 
    error, 
    subscribeToMessages, 
    sendMessage, 
    clearMessages, 
    addReaction 
  } = useChatStore();

  const [input, setInput] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // ─── Phase 17: TTS / STT 및 칭찬 배지 상태 ───
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [showPraiseModal, setShowPraiseModal] = useState(false);
  const [praiseBadgeData, setPraiseBadgeData] = useState<PraiseBadge | null>(null);
  const lastSeenPraiseSentAtRef = useRef<number>(0);

  // ─── Phase 18: 슬라이딩 윈도우 가상화 상태 ───
  const [showAllMessages, setShowAllMessages] = useState(false);

  // 라이브 돌발 퀴즈 참여 관련 상태 및 제출 핸들러
  const latestQuiz = [...messages]
    .reverse()
    .find((m) => m.role === "system" && m.type === "quiz");

  const hasAnsweredLatestQuiz = currentStudent?.quizAnsweredFor === latestQuiz?.id;

  const [quizAnswer, setQuizAnswer] = useState("");
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  const handleSubmitQuiz = async () => {
    if (!roomId || !user || !latestQuiz || !currentRoom || !quizAnswer.trim() || submittingQuiz) return;
    setSubmittingQuiz(true);
    try {
      const { doc, updateDoc, serverTimestamp } = await import("firebase/firestore");
      const { db } = await import("@/lib/firebase");
      
      const studentRef = doc(db, "rooms", roomId, "students", user.uid);
      await updateDoc(studentRef, {
        quizAnswer: quizAnswer.trim(),
        quizAnsweredFor: latestQuiz.id,
        quizSubmittedAt: serverTimestamp(),
      });

      // AI 소크라테스 튜터가 대답할 수 있도록 학생 메시지로도 전송
      await sendMessage(
        roomId, 
        user.uid, 
        `[선생님 퀴즈 제출] 정답: ${quizAnswer.trim()}`, 
        currentRoom.bannedWords, 
        currentRoom.systemPrompt, 
        null, 
        currentRoom.learningGoals
      );

      setQuizAnswer("");
      setShowConfetti(true); // 제출 축하 confetti!
      toast.success("퀴즈 답안이 성공적으로 제출되었습니다!");
    } catch (err) {
      console.error("Quiz submission failed:", err);
      toast.error("답안 제출에 실패했습니다.");
    } finally {
      setSubmittingQuiz(false);
    }
  };

  // TTS (Text-to-Speech) 한국어 음성 낭독 토글 핸들러
  const handleToggleSpeak = useCallback((text: string, msgId: string) => {
    if (speakingMsgId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
    } else {
      window.speechSynthesis.cancel();
      // 도움 감지 태그, 마크다운 등의 불필요 기호 제거 후 자연스러운 목소리로 낭독
      const cleanText = text
        .replace(/\[NEEDS_HELP\]/g, "")
        .replace(/\*+/g, "")
        .replace(/`+/g, "")
        .trim();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = "ko-KR";
      utterance.rate = 1.0;
      utterance.onend = () => setSpeakingMsgId(null);
      utterance.onerror = () => setSpeakingMsgId(null);
      window.speechSynthesis.speak(utterance);
      setSpeakingMsgId(msgId);
    }
  }, [speakingMsgId]);

  // STT (Speech-to-Text) 브라우저 마이크 음성 입력 인식 핸들러
  const handleToggleSTT = () => {
    const win = window as WindowWithSpeechRecognition;
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("이 브라우저는 음성 인식을 지원하지 않습니다. 크롬 또는 사파리를 이용해 주세요! 🎙️");
      return;
    }

    if (isRecording) {
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = "ko-KR";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsRecording(true);
        toast.info("🎙️ 음성 인식을 시작했습니다. 마이크에 말씀해 주세요.");
      };

      recognition.onresult = (event: SpeechRecognitionResultEvent) => {
        const transcript = event.results[0][0].transcript;
        if (transcript.trim()) {
          setInput((prev) => (prev ? prev + " " + transcript : transcript));
          toast.success("음성이 텍스트로 정상 변환되었습니다!");
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        console.error("STT Error:", event.error);
        if (event.error === "not-allowed") {
          toast.error("마이크 사용 권한이 거부되었습니다. 설정에서 승인해 주세요!");
        } else {
          toast.error("음성 인식에 실패했습니다. 다시 시도해 주세요.");
        }
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognition.start();
    } catch (err) {
      console.error("STT initiation error:", err);
      setIsRecording(false);
    }
  };

  // 간편 대화 추천 칩 제출 핸들러
  const handleQuickChipSubmit = async (text: string) => {
    if (!roomId || !user || !currentRoom || isStreaming) return;
    await sendMessage(
      roomId,
      user.uid,
      text,
      currentRoom.bannedWords,
      currentRoom.systemPrompt,
      null,
      currentRoom.learningGoals
    );
  };

  // 언마운트 시 음성 자동 중지
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  // 스마트 스크롤락 상태 및 Ref
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [showScrollBadge, setShowScrollBadge] = useState(false);
  const isNearBottomRef = useRef(true);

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
    if (!roomId || !user) return;
    const u1 = subscribeToRoom(roomId);
    const u2 = subscribeToMessages(roomId, user.uid);
    const u3 = subscribeToCurrentStudent(roomId, user.uid);
    return () => { u1(); u2(); u3(); clearMessages(); };
  }, [roomId, user, subscribeToRoom, subscribeToMessages, subscribeToCurrentStudent, clearMessages]);

  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // 학습 목표 달성(70% 이상) 시 즉시 Confetti 축하 효과 발동
  const prevProgressRef = useRef<Record<string, number>>({});
  useEffect(() => {
    if (!currentStudent?.goalProgress) return;
    const progress = currentStudent.goalProgress;
    const prev = prevProgressRef.current;
    
    let goalCompleted = false;
    Object.keys(progress).forEach((key) => {
      const currentVal = progress[key] ?? 0;
      const prevVal = prev[key] ?? 0;
      if (currentVal >= 70 && prevVal < 70) {
        goalCompleted = true;
      }
    });
    
    if (goalCompleted) {
      setShowConfetti(true);
    }
    prevProgressRef.current = progress;
  }, [currentStudent?.goalProgress]);

  // 칭찬 배지 수신 실시간 감지 및 애니메이션 효과 트리거
  useEffect(() => {
    if (!currentStudent?.praiseBadge) return;
    const badge = currentStudent.praiseBadge;
    
    if (lastSeenPraiseSentAtRef.current === 0) {
      lastSeenPraiseSentAtRef.current = badge.sentAt;
      return;
    }

    if (badge.sentAt > lastSeenPraiseSentAtRef.current) {
      lastSeenPraiseSentAtRef.current = badge.sentAt;
      setPraiseBadgeData(badge);
      setShowPraiseModal(true);
      setShowConfetti(true);
      
      const timer = setTimeout(() => {
        setShowPraiseModal(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [currentStudent?.praiseBadge]);

  // 실시간 Presence 관리를 위한 하트비트, Visibility, beforeunload 효과 (스로틀링 최적화 적용)
  useEffect(() => {
    if (!roomId || !user || !currentRoom) return;

    const studentId = user.uid;
    let lastPresence: boolean | null = null;
    let throttleTimeout: ReturnType<typeof setTimeout> | null = null;

    const throttledUpdatePresence = (isOnline: boolean) => {
      if (lastPresence === isOnline) return;
      lastPresence = isOnline;

      if (throttleTimeout) clearTimeout(throttleTimeout);

      throttleTimeout = setTimeout(async () => {
        try {
          await updatePresence(roomId, studentId, isOnline);
        } catch (e) {
          console.warn("[Presence] 실시간 업데이트 실패:", e);
        }
      }, 1500);
    };

    const heartbeatInterval = setInterval(() => {
      if (document.visibilityState === "visible") {
        throttledUpdatePresence(true);
      }
    }, 15000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        throttledUpdatePresence(false);
      } else {
        throttledUpdatePresence(true);
      }
    };

    const handleBeforeUnload = () => {
      updatePresence(roomId, studentId, false);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);

    updatePresence(roomId, studentId, true);

    return () => {
      clearInterval(heartbeatInterval);
      if (throttleTimeout) clearTimeout(throttleTimeout);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      updatePresence(roomId, studentId, false);
    };
  }, [roomId, user, currentRoom, updatePresence]);

  // 자가치유 리다이렉트 UX (익명 로그인은 되어 있으나 방 리스트에 해당 학생 문서가 없는 경우)
  useEffect(() => {
    if (!isStudentLoading && currentRoom && !currentStudent) {
      navigate(`/join/${currentRoom.roomCode}`);
    }
  }, [isStudentLoading, currentRoom, currentStudent, navigate]);

  // 스크롤 이벤트 핸들러
  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const threshold = 100;
    const isNear = el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
    isNearBottomRef.current = isNear;
    setShowScrollBadge(!isNear);
  }, []);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  // 메시지 유입 시 또는 스트리밍 중 자동 스크롤
  useEffect(() => {
    if (isNearBottomRef.current) {
      scrollToBottom();
    }
  }, [messages, streamingContent, isStreaming, scrollToBottom]);

  const handleReaction = useCallback((messageId: string, reaction: "understood" | "confused") => {
    if (!roomId) return;
    addReaction(roomId, messageId, reaction);
  }, [roomId, addReaction]);

  const handleLeave = async () => {
    if (!roomId || !user) return;
    if (window.confirm("수업에서 나가시겠습니까?")) {
      await leaveRoom(roomId, user.uid);
      navigate("/dashboard");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !imageFile) || isStreaming || !roomId || !user || !currentRoom) return;
    const textToSend = input.trim();
    setInput("");
    setImageFile(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    try {
      await sendMessage(
        roomId,
        user.uid,
        textToSend,
        currentRoom.bannedWords,
        currentRoom.systemPrompt,
        imageFile,
        currentRoom.learningGoals
      );
    } catch (err) {
      console.error("Message send error:", err);
    }
  };

  const handleHint = async () => {
    if (!roomId || !user || !currentRoom || isStreaming) return;
    await sendMessage(
      roomId,
      user.uid,
      `${HINT_REQUEST_PREFIX} 지금 답변과 관련된 이해를 돕기 위한 힌트를 알려주세요!`,
      currentRoom.bannedWords,
      currentRoom.systemPrompt,
      null,
      currentRoom.learningGoals
    );
  };

  const handleSOS = async () => {
    if (!roomId || !user || !currentRoom || isStreaming || sosSent) return;
    try {
      await requestHelp(roomId, user.uid, true);
      setSosSent(true);
      
      const { addDoc, collection, serverTimestamp } = await import("firebase/firestore");
      const { db } = await import("@/lib/firebase");
      await addDoc(collection(db, "rooms", roomId, "messages"), {
        studentId: user.uid,
        role: "system",
        type: "notice",
        content: `🚨 **[SOS 도움 요청]** ${currentStudent?.nickname || "학생"}님이 선생님께 도움을 요청했습니다.`,
        timestamp: serverTimestamp(),
      });
      
      toast.success("선생님께 SOS 도움 요청을 전송했습니다. 금방 확인하실 거예요!");
      setTimeout(() => setSosSent(false), 30000); // 30초 쿨다운
    } catch (err) {
      console.error("SOS failed:", err);
      toast.error("도움 요청 전송에 실패했습니다.");
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isStreaming) setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (isStreaming) return;
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      setImageFile(file);
      toast.success("이미지가 정상적으로 드롭되었습니다!");
    }
  };

  if (!currentRoom || isStudentLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground animate-pulse">
            {!currentRoom ? "수업에 접속 중..." : "인증 정보를 확인 중..."}
          </p>
        </div>
      </div>
    );
  }

  const isPaused = currentRoom.status === "paused";
  const isEnded = currentRoom.status === "ended";
  const isFrozen = currentStudent?.isFrozen || currentRoom.isGlobalFrozen;

  return (
    <div
      ref={dropZoneRef}
      className={`flex h-screen flex-col bg-background ${isDragOver ? "ring-2 ring-primary ring-inset" : ""}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Confetti celebration */}
      <ConfettiEffect trigger={showConfetti} onComplete={() => setShowConfetti(false)} />

      {/* ─── Header ─── */}
      <header className="shrink-0 border-b border-border/50 glass">
        <div className="flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-3 min-w-0">
            <AIAvatar persona={currentRoom.persona ?? "socratic"} size="sm" isThinking={isStreaming} />
            <div className="min-w-0">
              <h1 className="text-sm font-semibold truncate">{currentRoom.title}</h1>
              <p className="text-[11px] text-muted-foreground">{currentRoom.subject} · {currentRoom.gradeLevel}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isPaused && <Badge variant="outline" className="bg-warning/15 text-warning border-warning/30 text-xs">일시 정지</Badge>}
            {isEnded && <Badge variant="outline" className="bg-muted text-muted-foreground text-xs">종료됨</Badge>}
            <Button variant="ghost" size="icon" className="h-8 w-8 cursor-pointer" onClick={handleLeave} title="나가기">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* ─── Offline Banner ─── */}
      <AnimatePresence>
        {isOffline && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="shrink-0 bg-destructive/15 text-destructive border-b border-destructive/25 text-xs px-4 py-2.5 flex items-center justify-center gap-2 font-medium overflow-hidden"
          >
            <WifiOff className="h-4 w-4 animate-pulse shrink-0" />
            <span>네트워크 연결이 끊겼습니다. 연결 회복 시 대화가 자동으로 동기화됩니다.</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── MicroRoadmap (학습 현황판 노선도) ─── */}
      <MicroRoadmap 
        learningGoals={currentRoom.learningGoals} 
        goalProgress={currentStudent?.goalProgress ?? {}} 
      />

      {/* ─── 라이브 돌발 퀴즈 팝업 카드 (Live Quiz Card) ─── */}
      <AnimatePresence>
        {latestQuiz && !hasAnsweredLatestQuiz && !isPaused && !isEnded && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="shrink-0 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/20 dark:to-purple-950/20 border-b border-indigo-100 dark:border-indigo-900/50 p-4 shadow-sm"
          >
            <div className="mx-auto max-w-2xl space-y-3">
              <div className="flex items-center gap-2 text-indigo-800 dark:text-indigo-300 font-bold text-sm">
                <Sparkles className="h-4 w-4 text-indigo-500 animate-pulse" />
                <span>선생님의 돌발 퀴즈 도착! 📝</span>
              </div>
              <p className="text-xs text-indigo-950/80 dark:text-indigo-200/80 leading-relaxed font-semibold">
                {latestQuiz.content.replace(/📝 \*\*선생님의 퀴즈\*\*\n\n/g, "")}
              </p>
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  placeholder="답안을 입력해 주세요..."
                  value={quizAnswer}
                  onChange={(e) => setQuizAnswer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSubmitQuiz();
                    }
                  }}
                  className="flex-1 bg-white dark:bg-background border border-indigo-200 dark:border-indigo-900 rounded-xl px-4 py-2 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold text-indigo-950 dark:text-foreground"
                  disabled={submittingQuiz}
                />
                <Button
                  onClick={handleSubmitQuiz}
                  disabled={!quizAnswer.trim() || submittingQuiz}
                  className="gradient-bg border-0 text-white rounded-xl px-4 h-[34px] font-bold text-xs shadow-md shadow-primary/20 cursor-pointer shrink-0"
                >
                  {submittingQuiz ? "제출 중..." : "제출"}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Messages ─── */}
      <div 
        className="flex-1 overflow-y-auto relative scroll-smooth" 
        ref={scrollContainerRef} 
        onScroll={handleScroll}
      >
        <div className="mx-auto max-w-2xl p-4 space-y-3">
          {/* Welcome state with suggested chips */}
          {messages.length === 0 && !isStreaming && (
            <div className="flex flex-col items-center justify-center py-12 text-center animate-fade-slide-up">
              <AIAvatar persona={currentRoom.persona ?? "socratic"} size="lg" className="mb-4 animate-float" />
              <h2 className="text-lg font-semibold mb-2">AI 튜터와 대화를 시작하세요!</h2>
              <p className="text-sm text-muted-foreground max-w-sm mb-6">
                궁금한 것을 질문하면 AI가 소크라테스식 질문법으로 스스로 답을 찾도록 도와줍니다.
              </p>
              <SuggestedChips
                suggestions={getSuggestions(currentRoom.title, currentRoom.subject)}
                onSelect={(text) => setInput(text)}
                disabled={isPaused || isEnded || isFrozen}
              />
            </div>
          )}

          {/* Message list */}
          {messages.length > 60 && !showAllMessages && (
            <div className="flex justify-center my-3 shrink-0">
              <Button
                variant="outline"
                size="sm"
                className="text-xs bg-primary/5 hover:bg-primary/10 border-primary/20 text-primary rounded-full px-4 py-1.5 cursor-pointer shadow-sm hover:scale-105 transition-all font-semibold"
                onClick={() => setShowAllMessages(true)}
              >
                💬 이전 대화 불러오기 (+{messages.length - 60}개)
              </Button>
            </div>
          )}

          {(showAllMessages ? messages : messages.slice(-60)).map((msg) => (
            <ChatBubble
              key={msg.id}
              role={msg.role}
              content={msg.content}
              imageUrl={msg.imageUrl}
              type={msg.type}
              onSpeak={(text) => handleToggleSpeak(text, msg.id)}
              isSpeaking={speakingMsgId === msg.id}
              avatar={
                msg.role === "assistant" ? (
                  <AIAvatar persona={currentRoom.persona ?? "socratic"} size="sm" />
                ) : undefined
              }
              reactions={
                msg.role === "assistant" && !msg.isHint ? (
                  <QuickReaction messageId={msg.id} onReact={handleReaction} disabled={isStreaming} />
                ) : undefined
              }
            />
          ))}

          {/* Streaming message */}
          {isStreaming && streamingContent && (
            <ChatBubble
              role="assistant"
              content={streamingContent}
              isStreaming
              avatar={<AIAvatar persona={currentRoom.persona ?? "socratic"} size="sm" isThinking />}
            />
          )}

          {/* Typing indicator (no content yet) */}
          {isStreaming && !streamingContent && (
            <TypingIndicator
              avatar={<AIAvatar persona={currentRoom.persona ?? "socratic"} size="sm" isThinking />}
            />
          )}

          {/* Error */}
          {error && (
            <div className="flex justify-center my-4 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-2 text-sm font-medium text-destructive bg-destructive/10 border border-destructive/20 px-5 py-3 rounded-2xl shadow-sm max-w-[85%] text-center">
                <Siren className="w-5 h-5 shrink-0" />
                <p>{error}</p>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Floating Scroll Badge */}
        <AnimatePresence>
          {showScrollBadge && (
            <motion.button
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              onClick={scrollToBottom}
              className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-primary rounded-full shadow-lg shadow-primary/20 hover:scale-105 transition-transform cursor-pointer border border-primary-foreground/10"
            >
              새로운 메시지가 아래에 있습니다
              <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* ─── Drag overlay ─── */}
      {isDragOver && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3 animate-scale-in">
            <div className="h-16 w-16 rounded-2xl gradient-bg flex items-center justify-center">
              <ImageIcon className="h-8 w-8 text-white" />
            </div>
            <p className="text-sm font-medium">이미지를 놓아주세요</p>
          </div>
        </div>
      )}

      {/* ─── Input Area ─── */}
      <div className="shrink-0 border-t border-border/50 bg-background/80 backdrop-blur-xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-2xl">
          {(isPaused || isEnded || isFrozen) ? (
            <div className="text-center py-3 text-sm text-muted-foreground rounded-xl bg-muted/30">
              {isPaused 
                ? "⏸️ 수업이 일시 정지되었습니다." 
                : isEnded 
                  ? "🏁 수업이 종료되었습니다." 
                  : currentRoom.isGlobalFrozen 
                    ? "❄️ 선생님이 수업 전체 채팅을 일시 정지했습니다." 
                    : "❄️ 선생님에 의해 채팅이 일시 정지되었습니다."}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {/* 퀵 리액션 추천 칩 버블 */}
              {!isStreaming && (
                <div className="flex gap-2 overflow-x-auto pb-1.5 scrollbar-none scroll-smooth shrink-0 mb-1 max-w-full">
                  {[
                    "이해했어요! 👍",
                    "힌트를 좀 더 주세요 💡",
                    "어려워서 다른 방식으로 설명해 주세요 🧭",
                    "정답을 확인해보고 싶어요 📝"
                  ].map((chipText) => (
                    <button
                      key={chipText}
                      type="button"
                      onClick={() => handleQuickChipSubmit(chipText)}
                      className="whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-bold bg-muted/60 dark:bg-muted/30 hover:bg-primary/10 hover:text-primary dark:hover:bg-primary/20 border border-border/40 hover:border-primary/20 transition-all cursor-pointer shadow-sm active:scale-95 shrink-0"
                    >
                      {chipText}
                    </button>
                  ))}
                </div>
              )}

              {/* Image preview */}
              {imageFile && (
                <div className="relative inline-block w-max ml-14">
                  <img src={URL.createObjectURL(imageFile)} alt="미리보기" className="h-20 w-20 object-cover rounded-xl border-2 border-primary/20 shadow-sm" />
                  <button
                    onClick={() => setImageFile(null)}
                    className="absolute -top-2 -right-2 bg-destructive text-white rounded-full p-1 shadow-md hover:bg-destructive/90 transition-colors"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}
              
              <div className="flex items-end gap-2">
                <label className="cursor-pointer inline-flex items-center justify-center shrink-0 h-12 w-12 rounded-2xl border border-border/50 bg-background hover:bg-muted text-muted-foreground transition-colors" title="이미지 첨부">
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                    if (e.target.files && e.target.files[0]) setImageFile(e.target.files[0]);
                    e.target.value = '';
                  }} disabled={isStreaming} />
                  <ImageIcon className="h-5 w-5" />
                </label>
                
                {/* STT 음성 입력 마이크 버튼 */}
                <button
                  type="button"
                  onClick={handleToggleSTT}
                  disabled={isStreaming}
                  className={`inline-flex items-center justify-center shrink-0 h-12 w-12 rounded-2xl border border-border/50 transition-all cursor-pointer ${
                    isRecording 
                      ? "bg-red-500/10 border-red-500/30 text-red-500 animate-pulse scale-105" 
                      : "bg-background hover:bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                  title={isRecording ? "음성 인식 중 (터치 시 정지)" : "음성으로 질문하기"}
                >
                  <Mic className="h-5 w-5" />
                </button>
                
                <div className="relative flex-1">
                  <Textarea
                    ref={textareaRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={isRecording ? "듣고 있어요... 말씀해 주세요! 🎙️" : "메시지를 입력하세요..."}
                    className={`min-h-[48px] max-h-36 resize-none rounded-2xl text-base pl-4 pr-12 py-3 shadow-sm bg-background border-border/50 focus-visible:ring-1 transition-all ${
                      isRecording 
                        ? "ring-1 ring-red-500/40 border-red-500/40 shadow-[0_0_10px_rgba(239,68,68,0.15)] placeholder-red-500/50" 
                        : ""
                    }`}
                    rows={1}
                    disabled={isStreaming}
                  />
                </div>
                
                <Button
                  onClick={handleSend}
                  disabled={(!input.trim() && !imageFile) || isStreaming}
                  size="icon"
                  className="h-12 w-12 shrink-0 gradient-bg border-0 text-white shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all hover:scale-105 active:scale-95 rounded-2xl cursor-pointer"
                >
                  <Send className="h-5 w-5 ml-0.5" />
                </Button>
              </div>
              
              {/* Toolbar */}
              <div className="flex items-center justify-between px-1">
                <div className="flex gap-2">
                  {currentRoom.settings?.allowHints && (
                    <Button variant="ghost" size="sm" className="h-8 rounded-full text-xs font-medium px-3 gap-1.5 text-amber-600 hover:text-amber-700 hover:bg-amber-100/50 cursor-pointer" onClick={handleHint} disabled={isStreaming}>
                      <Lightbulb className="h-3.5 w-3.5" />힌트 요청
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`gap-1.5 rounded-full h-8 px-3 text-xs font-bold transition-all cursor-pointer ${
                      sosSent
                        ? "text-destructive/50 cursor-not-allowed"
                        : "text-destructive hover:bg-destructive/10 hover:text-destructive"
                    }`}
                    onClick={handleSOS}
                    disabled={isStreaming || sosSent}
                  >
                    <Siren className="h-3.5 w-3.5" />
                    {sosSent ? "SOS 요청됨" : "SOS 도움"}
                  </Button>
                </div>
                <div className="text-[10px] text-muted-foreground mr-2">
                  Enter로 전송, Shift+Enter로 줄바꿈
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ─── 칭찬 배지 실시간 플로팅 모달 ─── */}
      <AnimatePresence>
        {showPraiseModal && praiseBadgeData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 50 }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
                transition: { type: "spring", stiffness: 300, damping: 20 }
              }}
              exit={{ opacity: 0, scale: 0.8, y: -50 }}
              className="bg-card border border-primary/30 rounded-3xl p-6 shadow-2xl max-w-xs text-center relative overflow-hidden flex flex-col items-center gap-4 animate-glow"
              style={{
                boxShadow: "0 0 40px rgba(99, 102, 241, 0.25)"
              }}
            >
              {/* Glowing Background Glows */}
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 via-transparent to-primary/10 pointer-events-none" />
              
              <div className="h-20 w-20 rounded-full bg-primary/10 border border-primary/25 flex items-center justify-center text-4xl animate-bounce relative z-10">
                {praiseBadgeData.emoji}
              </div>
              
              <div className="space-y-1.5 relative z-10">
                <span className="text-[10px] tracking-widest font-black uppercase text-primary animate-pulse">
                  CONGRATULATIONS
                </span>
                <h3 className="text-lg font-black text-foreground">{praiseBadgeData.label}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  선생님께서 학습 태도가 훌륭한 학생에게 보내주신 칭찬 배지입니다. 멋져요! 🌟
                </p>
              </div>

              <button
                onClick={() => setShowPraiseModal(false)}
                className="w-full mt-2 py-2 px-4 rounded-xl text-xs font-bold bg-primary text-white shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer border-0"
              >
                닫기
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
