import React, { useRef, useEffect } from "react";
import { User, AlertCircle, HelpCircle, Snowflake } from "lucide-react";
import type { Student, Message } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { getSentimentInfo } from "@/lib/sentimentAnalyzer";
import ReactMarkdown from "react-markdown";

interface LiveStudentCardProps {
  student: Student;
  messages: Message[];
  onClick: (studentId: string) => void;
  onToggleFreeze?: (studentId: string) => void;
  isOnline?: boolean;
}

export const LiveStudentCard = React.memo(
  function LiveStudentCard({ student, messages, onClick, onToggleFreeze, isOnline = student.isOnline }: LiveStudentCardProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Calculate overall goal progress
  const goals = Object.values(student.goalProgress || {});
  const overallProgress = goals.length > 0 
    ? Math.round(goals.reduce((acc, g) => acc + g, 0) / goals.length)
    : 0;

  return (
    <div 
      onClick={() => onClick(student.id)}
      className={cn(
        "bg-card rounded-xl border border-border p-4 shadow-sm hover:shadow-md hover:border-primary/50 transition-all cursor-pointer flex flex-col h-72 relative overflow-hidden group",
        student.needsHelp && "border-yellow-500/50",
        student.flagged && "border-red-500/50"
      )}
    >
      {/* Background decoration for attention */}
      {(student.needsHelp || student.flagged) && (
        <div className={cn(
          "absolute top-0 right-0 w-32 h-32 blur-3xl opacity-20 pointer-events-none",
          student.flagged ? "bg-red-500" : "bg-yellow-500"
        )} />
      )}

      {/* Header */}
      <div className="flex flex-col gap-2 mb-3 relative z-10">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="relative shrink-0">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="w-4 h-4 text-primary" />
              </div>
              <div className={cn(
                "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card",
                isOnline ? "bg-green-500" : "bg-gray-400"
              )} />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-[15px] leading-none truncate">{student.nickname}</h3>
              <span className="text-xs text-muted-foreground mt-1 block">
                {isOnline ? "온라인" : "오프라인"}
              </span>
            </div>
          </div>
          
          {/* Actions / Badges */}
          <div className="flex flex-wrap justify-end gap-1 shrink-0 max-w-[55%] items-start">
            {onToggleFreeze && (
              <button 
                onClick={(e) => { e.stopPropagation(); onToggleFreeze(student.id); }}
                className={`flex items-center justify-center h-6 w-6 rounded border ${student.isFrozen ? "border-blue-500/50 bg-blue-500/10 text-blue-500" : "border-border/50 bg-background text-muted-foreground hover:text-blue-500 hover:border-blue-500/30"} transition-colors shrink-0`}
                title={student.isFrozen ? "채팅 얼음 해제" : "채팅 얼리기"}
              >
                <Snowflake className="h-3 w-3" />
              </button>
            )}
            {student.flagged && (
              <Badge variant="destructive" className="h-6 px-2 py-0.5 flex gap-1 text-[11px] font-bold bg-destructive/10 text-destructive border-2 border-destructive/40">
                <AlertCircle className="w-3 h-3" />
                <span className="hidden sm:inline">경고</span>
              </Badge>
            )}
            {student.needsHelp && (
              <Badge variant="outline" className="h-6 px-2 py-0.5 flex gap-1 text-[11px] font-bold bg-warning/10 text-warning border-2 border-warning/40">
                <HelpCircle className="w-3 h-3" />
                <span className="hidden sm:inline">도움</span>
              </Badge>
            )}
            {/* Sentiment indicator */}
            {(() => {
              const info = getSentimentInfo(student.sentiment);
              if (student.sentiment && student.sentiment !== "neutral") {
                return (
                  <Badge variant="outline" className={`h-6 px-2 py-0.5 flex gap-1 text-[11px] font-bold ${info.bgColor} ${info.color} border ${info.borderColor}`}>
                    <span>{info.emoji}</span>
                    <span className="hidden sm:inline">{info.label}</span>
                  </Badge>
                );
              }
              return null;
            })()}
          </div>
        </div>
      </div>

      {/* Progress */}
      <div className="mb-3 relative z-10">
        <div className="flex justify-between text-xs mb-1">
          <span className="text-muted-foreground">목표 달성률</span>
          <span className="font-medium text-primary">{overallProgress}%</span>
        </div>
        <Progress value={overallProgress} className="h-1.5" />
      </div>

      {/* Chat messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto bg-muted/30 rounded-lg p-2 space-y-2 relative z-10 scrollbar-thin scrollbar-thumb-border"
      >
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-muted-foreground italic">
            대화 내역이 없습니다.
          </div>
        ) : (
          messages.map((msg) => (
            <div 
              key={msg.id} 
              className={cn(
                "px-2 py-1.5 rounded-md text-[11px] w-max max-w-[90%] whitespace-pre-wrap break-words",
                msg.role === "student" 
                  ? msg.content.includes("[HINT_REQUEST]")
                    ? "bg-gradient-to-r from-amber-100 to-orange-100 text-amber-900 border border-amber-300 ml-auto"
                    : "bg-primary text-primary-foreground ml-auto" 
                  : msg.role === "system" 
                    ? msg.type === "quiz"
                      ? "bg-indigo-50 text-indigo-900 border border-indigo-200 mr-auto w-full text-left"
                      : msg.type === "notice"
                        ? "bg-emerald-50 text-emerald-900 border border-emerald-200 mr-auto w-full text-left"
                        : "bg-destructive/10 text-destructive border border-destructive/20 mr-auto w-full text-left font-medium"
                    : msg.role === "teacher"
                      ? "bg-blue-50 text-blue-900 border border-blue-200 mr-auto w-full text-left"
                      : "bg-card border border-border mr-auto w-full text-left"
              )}
            >
              <div className="line-clamp-2 leading-relaxed flex items-center gap-1">
                {msg.content.includes("[HINT_REQUEST]") && <span className="shrink-0">💡</span>}
                <div className={cn(
                  "w-full",
                  msg.content.includes("[HINT_REQUEST]") ? "font-medium text-amber-600 dark:text-amber-400" : ""
                )}>
                  {msg.role === "system" && msg.content.includes("AI 오류:") ? (
                    <span className="line-clamp-1">⚠️ 앗, AI 선생님과 연결이 잠시 끊어졌어요. 조금 뒤에 다시 시도해 주세요! 🥲</span>
                  ) : msg.role === "system" && (msg.type === "quiz" || msg.type === "notice") ? (
                    <div className="prose prose-sm max-w-none [&>p]:mb-0 [&>p]:inline whitespace-pre-wrap text-[11px] leading-snug line-clamp-2">
                      <ReactMarkdown components={{ p: ({ children }) => <span>{children}</span> }}>
                        {msg.content}
                      </ReactMarkdown>
                    </div>
                  ) : msg.role === "assistant" ? (
                    <div className="prose prose-sm max-w-none [&>p]:mb-0 [&>p]:inline whitespace-pre-wrap text-[11px] leading-snug line-clamp-2">
                      <ReactMarkdown components={{ p: ({ children }) => <span>{children}</span> }}>
                        {msg.content}
                      </ReactMarkdown>
                    </div>
                  ) : msg.role === "teacher" ? (
                    <div className="flex items-start gap-1">
                      <span className="text-blue-500 shrink-0">👨‍🏫</span>
                      <span className="font-medium line-clamp-2">{msg.content}</span>
                    </div>
                  ) : (
                    <span className="line-clamp-2">{msg.content.replace(/\[HINT_REQUEST\]\s*/g, "")}</span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      
      {/* Overlay to indicate interactivity */}
      <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/5 transition-colors z-20 pointer-events-none" />
    </div>
  );
},
(prev, next) => {
  if (prev.isOnline !== next.isOnline) return false;
  if (prev.student.isFrozen !== next.student.isFrozen) return false;
  if (prev.student.needsHelp !== next.student.needsHelp) return false;
  if (prev.student.flagged !== next.student.flagged) return false;
  if (prev.student.sentiment !== next.student.sentiment) return false;
  if (prev.student.nickname !== next.student.nickname) return false;
  if (prev.student.stats?.messageCount !== next.student.stats?.messageCount) return false;
  
  // Compare goalProgress object values
  const prevProgress = prev.student.goalProgress || {};
  const nextProgress = next.student.goalProgress || {};
  const prevKeys = Object.keys(prevProgress);
  const nextKeys = Object.keys(nextProgress);
  if (prevKeys.length !== nextKeys.length) return false;
  for (const key of prevKeys) {
    if (prevProgress[key] !== nextProgress[key]) return false;
  }

  // Compare messages array length and contents
  if (prev.messages.length !== next.messages.length) return false;
  for (let i = 0; i < prev.messages.length; i++) {
    if (prev.messages[i].id !== next.messages[i].id) return false;
    if (prev.messages[i].content !== next.messages[i].content) return false;
    if (prev.messages[i].imageUrl !== next.messages[i].imageUrl) return false;
  }
  
  return true;
});
