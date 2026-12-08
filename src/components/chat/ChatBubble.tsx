import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { Volume2, Square } from "lucide-react";

interface ChatBubbleProps {
  role: "student" | "assistant" | "system" | "teacher";
  content: string;
  imageUrl?: string;
  type?: "quiz" | "system" | "chat" | string;
  /** Streaming cursor for AI responses */
  isStreaming?: boolean;
  /** Avatar element (left side for AI) */
  avatar?: ReactNode;
  /** Reaction buttons (below AI messages) */
  reactions?: ReactNode;
  /** Timestamp string */
  timestamp?: string;
  className?: string;
  onSpeak?: (text: string) => void;
  isSpeaking?: boolean;
}

/**
 * Individual chat bubble with role-based styling.
 * Supports markdown rendering for AI, images, streaming cursor, reactions.
 */
export function ChatBubble({
  role,
  content,
  imageUrl,
  type,
  isStreaming = false,
  avatar,
  reactions,
  timestamp,
  className = "",
  onSpeak,
  isSpeaking = false,
}: ChatBubbleProps) {
  const isStudent = role === "student";
  const isSystem = role === "system";
  const isAI = role === "assistant";
  const isTeacher = role === "teacher";

  const isHintRequest = content.includes("[HINT_REQUEST]");
  let cleanContent = content.replace(/\[HINT_REQUEST\]\s*/g, "");

  // 과거에 저장된 날것의 JSON 에러 메시지(AI 오류: {...) 필터링
  if (isSystem && cleanContent.includes("AI 오류:")) {
    cleanContent = "⚠️ 앗, AI 선생님과 연결이 잠시 끊어졌어요. 조금 뒤에 다시 시도해 주세요! 🥲";
  }

  // Style variants
  let bubbleStyles: string;
  if (isStudent) {
    if (isHintRequest) {
      bubbleStyles = "bg-gradient-to-r from-amber-100 to-orange-100 dark:from-amber-900/40 dark:to-orange-900/40 text-amber-900 dark:text-amber-100 rounded-br-md ml-auto border border-amber-300 dark:border-amber-700 shadow-sm";
    } else {
      bubbleStyles = "bg-primary text-primary-foreground rounded-br-md ml-auto";
    }
  } else if (isSystem) {
    if (type === "quiz") {
      bubbleStyles = "bg-indigo-50 dark:bg-indigo-900/30 text-indigo-900 dark:text-indigo-100 border border-indigo-200 dark:border-indigo-800 rounded-lg shadow-sm";
    } else if (type === "notice") {
      bubbleStyles = "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-900 dark:text-emerald-100 border border-emerald-200 dark:border-emerald-800 rounded-lg shadow-sm";
    } else {
      bubbleStyles = "bg-destructive/10 text-destructive border border-destructive/25 rounded-lg shadow-sm font-medium";
    }
  } else if (isTeacher) {
    bubbleStyles = "bg-blue-50 dark:bg-blue-900/30 text-blue-900 dark:text-blue-100 border border-blue-200 dark:border-blue-800 rounded-lg shadow-sm";
  } else {
    bubbleStyles = "bg-muted/60 dark:bg-muted/40 rounded-bl-md";
  }

  return (
    <div
      className={`flex ${isStudent ? "justify-end" : "justify-start"} gap-2 animate-fade-slide-up ${className}`}
      style={{ contentVisibility: "auto", containIntrinsicSize: "auto 80px" } as React.CSSProperties}
    >
      {/* AI Avatar (left side) */}
      {!isStudent && !isTeacher && avatar && (
        <div className="shrink-0 mt-1">{avatar}</div>
      )}

      <div className="flex flex-col max-w-[85%] min-w-0">
        {/* Bubble content */}
        <div className={`rounded-3xl px-5 py-3.5 text-[15px] leading-relaxed shadow-sm relative group ${bubbleStyles}`}>
          {/* TTS Player Action Button */}
          {isAI && !isStreaming && onSpeak && (
            <button
              onClick={() => onSpeak(cleanContent)}
              className={`absolute top-2 right-2 p-1.5 rounded-full bg-background/60 hover:bg-background/80 text-muted-foreground hover:text-foreground border border-border/30 transition-all cursor-pointer flex items-center justify-center h-6 w-6 active:scale-95 z-10 ${
                isSpeaking ? "opacity-100 scale-100" : "opacity-100 md:opacity-0 md:group-hover:opacity-100 scale-95 md:group-hover:scale-100"
              }`}
              title={isSpeaking ? "음성 재생 정지" : "음성 재생"}
            >
              {isSpeaking ? (
                <Square className="h-2.5 w-2.5 fill-foreground text-foreground" />
              ) : (
                <Volume2 className="h-3 w-3" />
              )}
            </button>
          )}

          {/* Attached image */}
          {imageUrl && (
            <img
              src={imageUrl}
              alt="첨부 이미지"
              className="max-w-full rounded-lg mb-2 object-contain max-h-60"
              loading="lazy"
            />
          )}

          {/* Message content */}
          {isAI ? (
            <div className="prose prose-sm dark:prose-invert max-w-none [&>p]:mb-2 [&>p:last-child]:mb-0 [&>ul]:mb-2 [&>ol]:mb-2">
              <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                {cleanContent}
              </ReactMarkdown>
            </div>
          ) : isStudent && isHintRequest ? (
            <div className="flex items-center gap-2">
              <span className="text-amber-500">💡</span>
              <span className="font-semibold">{cleanContent}</span>
            </div>
          ) : isSystem ? (
            <div className="flex items-start gap-2">
              {type === "quiz" || type === "notice" || cleanContent.startsWith("⚠️") ? null : <span className="text-destructive mt-0.5">🔔</span>}
              {(type === "quiz" || type === "notice") ? (
                <div className="prose prose-sm dark:prose-invert max-w-none [&>p]:mb-2 [&>p:last-child]:mb-0">
                  <ReactMarkdown>{cleanContent}</ReactMarkdown>
                </div>
              ) : (
                <span className="whitespace-pre-wrap">{cleanContent}</span>
              )}
            </div>
          ) : isTeacher ? (
            <div className="flex items-center gap-2">
              <span className="text-blue-500">👨‍🏫</span>
              <span className="font-medium whitespace-pre-wrap">{cleanContent}</span>
            </div>
          ) : (
            <span className="whitespace-pre-wrap">{cleanContent}</span>
          )}

          {/* Streaming cursor */}
          {isStreaming && (
            <span
              className="inline-block w-[3px] h-[18px] bg-primary/60 animate-pulse ml-0.5 rounded-sm align-text-bottom"
              aria-label="AI가 답변 중입니다"
            />
          )}
        </div>

        {/* Timestamp */}
        {timestamp && (
          <span className={`text-[10px] text-muted-foreground/60 mt-1 ${isStudent ? "text-right" : "text-left"} px-1`}>
            {timestamp}
          </span>
        )}

        {/* Reactions (below AI messages) */}
        {reactions && !isStudent && !isTeacher && (
          <div className="mt-1.5 px-1">{reactions}</div>
        )}
      </div>
    </div>
  );
}
