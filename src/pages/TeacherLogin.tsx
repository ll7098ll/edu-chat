import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GraduationCap, LogIn } from "lucide-react";
import { useState, useEffect } from "react";

export function TeacherLogin() {
  const navigate = useNavigate();
  const { loginWithGoogle, isLoading, role } = useAuthStore();
  const [error, setError] = useState<string | null>(null);

  // If already logged in as teacher, redirect (via useEffect to avoid render-phase side effects)
  useEffect(() => {
    if (role === "teacher") {
      navigate("/dashboard", { replace: true });
    }
  }, [role, navigate]);

  const handleGoogleLogin = async () => {
    try {
      setError(null);
      await loginWithGoogle();
      navigate("/dashboard");
    } catch (err) {
      setError("로그인에 실패했습니다. 다시 시도해주세요.");
      console.error(err);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 pt-16">
      {/* Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 right-1/4 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute bottom-1/4 -left-20 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />
      </div>

      <Card className="relative w-full max-w-md overflow-hidden border-border/50 bg-card/80 backdrop-blur-xl">
        {/* Gradient top border */}
        <div className="absolute top-0 left-0 right-0 h-1 gradient-bg" />

        <CardHeader className="text-center pb-2 pt-8">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl gradient-bg shadow-lg shadow-primary/25">
            <GraduationCap className="h-8 w-8 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold">교사 로그인</CardTitle>
          <p className="mt-2 text-sm text-muted-foreground">
            Google 계정으로 로그인하여 AI 수업을 시작하세요
          </p>
        </CardHeader>

        <CardContent className="space-y-4 p-6">
          <Button
            onClick={handleGoogleLogin}
            disabled={isLoading}
            size="lg"
            variant="outline"
            className="w-full h-12 text-base font-medium hover:bg-primary/5 hover:border-primary/30 transition-all"
          >
            {isLoading ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent mr-3" />
            ) : (
              <LogIn className="mr-3 h-5 w-5" />
            )}
            Google로 계속하기
          </Button>

          {error && (
            <p className="text-sm text-destructive text-center">{error}</p>
          )}

          <div className="relative my-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border/50" />
            </div>
          </div>

          <div className="rounded-lg bg-muted/50 p-4 space-y-2">
            <p className="text-xs text-muted-foreground leading-relaxed">
              <strong className="text-foreground">교사 전용</strong> 로그인입니다.
              학생은 교사가 공유한 코드로 입장합니다.
            </p>
            <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
              <li>채팅방 생성 및 관리</li>
              <li>실시간 학생 모니터링</li>
              <li>학습 분석 대시보드</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
