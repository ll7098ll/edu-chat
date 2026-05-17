import { GraduationCap } from "lucide-react";

export function LoadingSpinner({ message = "로딩 중..." }: { message?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="h-16 w-16 rounded-full gradient-bg animate-pulse-glow flex items-center justify-center">
            <GraduationCap className="h-8 w-8 text-white animate-float" />
          </div>
        </div>
        <p className="text-sm text-muted-foreground animate-pulse">{message}</p>
      </div>
    </div>
  );
}
