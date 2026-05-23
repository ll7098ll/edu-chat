import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { useRoomStore } from "@/stores/roomStore";
import { useChatStore } from "@/stores/chatStore";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Send, Lightbulb, LogOut, Target,
  Image as ImageIcon, X, Siren, ArrowDown,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { HINT_REQUEST_PREFIX } from "@/lib/prompts";
import { AIAvatar } from "@/components/chat/AIAvatar";
import { ChatBubble } from "@/components/chat/ChatBubble";
import { SuggestedChips } from "@/components/chat/SuggestedChips";
import { QuickReaction } from "@/components/chat/QuickReaction";
import { TypingIndicator } from "@/components/chat/TypingIndicator";
import { CircularProgress } from "@/components/effects/CircularProgress";
import { ConfettiEffect } from "@/components/effects/ConfettiEffect";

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
    error: roomError, 
    subscribeToRoom, 
    subscribeToCurrentStudent, 
    requestHelp, 
    leaveRoom,
    updatePresence
  } = useRoomStore();
  const { messages, isStreaming, streamingContent, error, subscribeToMessages, sendMessage, clearMessages, addReaction } = useChatStore();

  const [input, setInput] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // 스마트 스크롤락 상태 및 Ref
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [showScrollBadge, setShowScrollBadge] = useState(false);
  const isNearBottomRef = useRef(true);

  useEffect(() => {
    if (!roomId || !user) return;
    const u1 = subscribeToRoom(roomId);
    const u2 = subscribeToMessages(roomId, user.uid);
    const u3 = subscribeToCurrentStudent(roomId, user.uid);
    return () => { u1(); u2(); u3(); clearMessages(); };
  }, [roomId, user]);

  // 실시간 Presence 관리를 위한 하트비트, Visibility, beforeunload 효과
  useEffect(() => {
    if (!roomId || !user || !currentRoom) return;

    const studentId = user.uid;

    // 1. 15초 주기 하트비트
    const heartbeatInterval = setInterval(async () => {
      if (document.visibilityState === "visible") {
        await updatePresence(roomId, studentId, true);
      }
    }, 15000);

    // 2. Visibility API 감지 (탭 전환, 앱 백그라운드 전환 등)
    const handleVisibilityChange = async () => {
      if (document.visibilityState === "hidden") {
        await updatePresence(roomId, studentId, false);
      } else {
        await updatePresence(roomId, studentId, true);
      }
    };

    // 3. 브라우저/탭 종료 이벤트 감지
    const handleBeforeUnload = () => {
      updatePresence(roomId, studentId, false);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);

    // 마운트 시 즉시 온라인 업데이트
    updatePresence(roomId, studentId, true);

    return () => {
      clearInterval(heartbeatInterval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      // 컴포넌트 언마운트 시 오프라인 처리
      updatePresence(roomId, studentId, false);
    };
  }, [roomId, user, currentRoom, updatePresence]);

  // 자가치유 리다이렉트 UX (익명 로그인은 되어 있으나 방 리스트에 해당 학생 문서가 없는 경우)
  useEffect(() => {
    if (!isStudentLoading && currentRoom && !currentStudent) {
      navigate(`/join/${currentRoom.roomCode}`);
    }
  }, [isStudentLoading, currentRoom, currentStudent, navigate]);

  // 스크롤 트래킹 핸들러
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const isNear = target.scrollHeight - target.scrollTop <= target.clientHeight + 150;
    isNearBottomRef.current = isNear;
    if (isNear) {
      setShowScrollBadge(false);
    }
  };

  // 최하단 스크롤 헬퍼
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    setShowScrollBadge(false);
    isNearBottomRef.current = true;
  };

  useEffect(() => {
    if (isNearBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      setShowScrollBadge(false);
    } else {
      setShowScrollBadge(true);
    }
  }, [messages, streamingContent]);

  // Drag & drop image support
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file?.type.startsWith("image/")) {
      setImageFile(file);
    }
  }, []);

  // Paste image support
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find(i => i.type.startsWith("image/"));
      if (item) {
        const file = item.getAsFile();
        if (file) setImageFile(file);
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, []);

  const handleSend = async () => {
    if ((!input.trim() && !imageFile) || !roomId || !user || !currentRoom || isStreaming) return;
    const msg = input.trim();
    const currentImg = imageFile;
    setInput("");
    setImageFile(null);
    textareaRef.current?.focus();
    await sendMessage(roomId, user.uid, msg, currentRoom.bannedWords, currentRoom.systemPrompt, currentImg, currentRoom.learningGoals);
  };

  const handleHint = async () => {
    if (!roomId || !user || !currentRoom || isStreaming) return;
    await sendMessage(roomId, user.uid, HINT_REQUEST_PREFIX + "힌트를 주세요.", currentRoom.bannedWords, currentRoom.systemPrompt, null, currentRoom.learningGoals);
  };

  const handleSOS = async () => {
    if (!roomId || !user || sosSent) return;
    await requestHelp(roomId, user.uid, true);
    setSosSent(true);
    // 3초 후 다시 보낼 수 있도록
    setTimeout(() => setSosSent(false), 3000);
  };

  const handleLeave = async () => {
    if (!roomId || !user) return;
    await leaveRoom(roomId, user.uid);
    navigate("/join");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleReaction = async (messageId: string, reaction: "understood" | "confused") => {
    if (!roomId || !user) return;
    await addReaction(roomId, messageId, reaction);
    if (reaction === "confused") {
      await requestHelp(roomId, user.uid, true);
    } else if (reaction === "understood") {
      await requestHelp(roomId, user.uid, false);
    }
  };

  if (roomError) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="flex flex-col items-center text-center gap-4 max-w-sm">
          <div className="h-14 w-14 rounded-2xl bg-destructive/10 flex items-center justify-center text-destructive animate-bounce">
            <Siren className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-bold">수업방을 찾을 수 없습니다</h2>
          <p className="text-sm text-muted-foreground">
            {roomError}
          </p>
          <Button onClick={() => navigate("/join")} className="w-full h-11 mt-2 gradient-bg border-0 text-white">
            수업 가기
          </Button>
        </div>
      </div>
    );
  }

  if (!currentRoom || isStudentLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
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
            {/* Goal progress circles */}
            {currentRoom.learningGoals && currentRoom.learningGoals.length > 0 && (
              <div className="hidden sm:flex items-center gap-1">
                {currentRoom.learningGoals.slice(0, 3).map((goal, i) => (
                  <CircularProgress key={goal.id} value={currentStudent?.goalProgress?.[goal.id] ?? 0} size={32} strokeWidth={3} label={`목표${i + 1}`} />
                ))}
              </div>
            )}
            {isPaused && <Badge variant="outline" className="bg-warning/15 text-warning border-warning/30 text-xs">일시 정지</Badge>}
            {isEnded && <Badge variant="outline" className="bg-muted text-muted-foreground text-xs">종료됨</Badge>}
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleLeave} title="나가기">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* ─── Learning Goals Bar (mobile) ─── */}
      {currentRoom.learningGoals && currentRoom.learningGoals.length > 0 && (
        <div className="sm:hidden shrink-0 border-b border-border/50 px-4 py-2 bg-muted/20">
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            <Target className="h-3.5 w-3.5 text-primary shrink-0" />
            {currentRoom.learningGoals.map((goal) => (
              <div key={goal.id} className="shrink-0 flex items-center gap-1.5">
                <CircularProgress value={currentStudent?.goalProgress?.[goal.id] ?? 0} size={28} strokeWidth={2.5} showLabel={false} />
                <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                  {goal.text.slice(0, 15)}{goal.text.length > 15 ? "..." : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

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
          {messages.map((msg) => (
            <ChatBubble
              key={msg.id}
              role={msg.role}
              content={msg.content}
              imageUrl={msg.imageUrl}
              type={msg.type}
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
                {/* Input & Toolbar */}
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
                  <label className="cursor-pointer inline-flex items-center justify-center shrink-0 h-12 w-12 rounded-2xl border border-border/50 bg-background hover:bg-muted text-muted-foreground transition-colors">
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                      if (e.target.files && e.target.files[0]) setImageFile(e.target.files[0]);
                      e.target.value = '';
                    }} disabled={isStreaming} />
                    <ImageIcon className="h-5 w-5" />
                  </label>
                  
                  <div className="relative flex-1">
                    <Textarea
                      ref={textareaRef}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="메시지를 입력하세요..."
                      className="min-h-[48px] max-h-36 resize-none rounded-2xl text-base pl-4 pr-12 py-3 shadow-sm bg-background border-border/50 focus-visible:ring-1"
                      rows={1}
                      disabled={isStreaming}
                    />
                  </div>

                  <Button
                    onClick={handleSend}
                    disabled={(!input.trim() && !imageFile) || isStreaming}
                    size="icon"
                    className="h-12 w-12 shrink-0 gradient-bg border-0 text-white shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all hover:scale-105 active:scale-95 rounded-2xl"
                  >
                    <Send className="h-5 w-5 ml-0.5" />
                  </Button>
                </div>
                
                {/* Toolbar */}
                <div className="flex items-center justify-between px-1">
                  <div className="flex gap-2">
                    {currentRoom.settings?.allowHints && (
                      <Button variant="ghost" size="sm" className="h-8 rounded-full text-xs font-medium px-3 gap-1.5 text-amber-600 hover:text-amber-700 hover:bg-amber-100/50" onClick={handleHint} disabled={isStreaming}>
                        <Lightbulb className="h-3.5 w-3.5" />힌트 요청
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`gap-1.5 rounded-full h-8 px-3 text-xs font-bold transition-all ${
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
    </div>
  );
}
