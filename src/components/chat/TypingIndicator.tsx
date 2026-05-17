import type { ReactNode } from "react";

interface TypingIndicatorProps {
  avatar?: ReactNode;
}

/**
 * AI typing indicator with animated bouncing dots.
 * Replaces the old inline dots with a proper component.
 */
export function TypingIndicator({ avatar }: TypingIndicatorProps) {
  return (
    <div className="flex items-start gap-2 animate-fade-slide-up" role="status" aria-label="AI가 답변을 작성 중입니다">
      {avatar && <div className="shrink-0 mt-1">{avatar}</div>}
      <div className="rounded-2xl rounded-bl-md bg-muted/60 dark:bg-muted/40 px-5 py-3.5">
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-2 w-2 rounded-full bg-muted-foreground/40"
              style={{
                animation: "typing-dot 1.2s ease-in-out infinite",
                animationDelay: `${i * 200}ms`,
              }}
            />
          ))}
        </div>
      </div>
      <span className="sr-only">AI가 답변을 작성 중입니다</span>
    </div>
  );
}
