import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { useRoomStore } from "@/stores/roomStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MessageSquareText, ArrowRight, Users } from "lucide-react";

export function StudentJoin() {
  const navigate = useNavigate();
  const { code: urlCode } = useParams<{ code: string }>();
  const { loginAsStudent } = useAuthStore();
  const { findRoomByCode, joinRoom } = useRoomStore();

  const [step, setStep] = useState<"code" | "nickname">(urlCode ? "nickname" : "code");
  const [roomCode, setRoomCode] = useState(urlCode ?? "");
  const [nickname, setNickname] = useState("");
  const [roomTitle, setRoomTitle] = useState("");
  const [roomId, setRoomId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const codeInputRef = useRef<HTMLInputElement>(null);
  const nicknameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (step === "code") codeInputRef.current?.focus();
    if (step === "nickname") nicknameInputRef.current?.focus();
  }, [step]);

  const verifyCode = useCallback(async (codeToCheck: string) => {
    if (codeToCheck.length < 6) {
      setError("6자리 코드를 입력해주세요.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const room = await findRoomByCode(codeToCheck);
      if (!room) {
        setError("존재하지 않는 코드입니다. 다시 확인해주세요.");
        setIsLoading(false);
        return;
      }
      if (room.status === "ended") {
        setError("이미 종료된 수업입니다.");
        setIsLoading(false);
        return;
      }
      if (room.status === "paused") {
        setError("일시 정지된 수업입니다. 잠시 후 다시 시도해주세요.");
        setIsLoading(false);
        return;
      }

      setRoomId(room.id);
      setRoomTitle(room.title);
      setStep("nickname");
      setIsLoading(false);
    } catch {
      setError("오류가 발생했습니다. 다시 시도해주세요.");
      setIsLoading(false);
    }
  }, [findRoomByCode]);

  // Auto-verify URL code
  useEffect(() => {
    if (!urlCode) return;
    const timer = setTimeout(() => {
      void verifyCode(urlCode);
    }, 0);
    return () => clearTimeout(timer);
  }, [urlCode, verifyCode]);

  const handleCodeSubmit = async (code?: string) => {
    await verifyCode(code ?? roomCode);
  };

  const handleJoin = async () => {
    if (!nickname.trim()) {
      setError("닉네임을 입력해주세요.");
      return;
    }
    if (nickname.trim().length > 10) {
      setError("닉네임은 10자 이내로 입력해주세요.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const studentId = await loginAsStudent(nickname.trim());
      await joinRoom(roomId, studentId, nickname.trim());
      navigate(`/chat/${roomId}`);
    } catch (err: unknown) {
      console.error(err);
      let errorMsg = "입장에 실패했습니다. 다시 시도해주세요.";
      const firebaseErr = err as { code?: string; message?: string };
      if (firebaseErr?.code === 'auth/operation-not-allowed') {
        errorMsg = "Firebase 콘솔에서 '익명 로그인'이 비활성화되어 있습니다. (Authentication > Sign-in method에서 익명 로그인을 사용 설정해주세요)";
      } else if (firebaseErr?.code === 'permission-denied') {
        errorMsg = "데이터베이스 접근 권한이 없습니다. (Firestore 보안 규칙을 확인해주세요)";
      } else if (firebaseErr?.message) {
        errorMsg = `입장 실패: ${firebaseErr.message}`;
      }
      setError(errorMsg);
      setIsLoading(false);
    }
  };

  const handleCodeInput = (value: string) => {
    // Only allow alphanumeric, uppercase
    const cleaned = value.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 6);
    setRoomCode(cleaned);
    setError(null);
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 pt-16">
      {/* Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute top-1/4 -right-20 h-64 w-64 rounded-full bg-chart-3/10 blur-3xl" />
        <div className="absolute bottom-1/3 -left-20 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
      </div>

      <Card className="relative w-full max-w-md overflow-hidden border-border/50 bg-card/80 backdrop-blur-xl">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-500" />

        <CardHeader className="text-center pb-2 pt-8">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-blue-500/25">
            {step === "code" ? (
              <MessageSquareText className="h-8 w-8 text-white" />
            ) : (
              <Users className="h-8 w-8 text-white" />
            )}
          </div>
          <CardTitle className="text-2xl font-bold">
            {step === "code" ? "수업 입장" : "닉네임 입력"}
          </CardTitle>
          <p className="mt-2 text-sm text-muted-foreground">
            {step === "code"
              ? "선생님이 알려준 6자리 코드를 입력하세요"
              : `"${roomTitle}" 수업에 입장합니다`}
          </p>
        </CardHeader>

        <CardContent className="space-y-4 p-6">
          {step === "code" ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="room-code">수업 코드</Label>
                <Input
                  id="room-code"
                  ref={codeInputRef}
                  value={roomCode}
                  onChange={(e) => handleCodeInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCodeSubmit()}
                  placeholder="ABC123"
                  className="h-14 text-center text-2xl font-mono tracking-[0.5em] uppercase"
                  maxLength={6}
                  autoComplete="off"
                />
              </div>

              <Button
                onClick={() => handleCodeSubmit()}
                disabled={isLoading || roomCode.length < 6}
                size="lg"
                className="w-full h-12 gradient-bg border-0 text-white"
              >
                {isLoading ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                ) : (
                  <ArrowRight className="mr-2 h-5 w-5" />
                )}
                수업 찾기
              </Button>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="nickname">닉네임</Label>
                <Input
                  id="nickname"
                  ref={nicknameInputRef}
                  value={nickname}
                  onChange={(e) => {
                    setNickname(e.target.value);
                    setError(null);
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleJoin()}
                  placeholder="이름 또는 닉네임 입력"
                  className="h-12 text-base"
                  maxLength={10}
                />
                <p className="text-xs text-muted-foreground">
                  선생님에게 표시되는 이름입니다 (최대 10자)
                </p>
              </div>

              <Button
                onClick={handleJoin}
                disabled={isLoading || !nickname.trim()}
                size="lg"
                className="w-full h-12 gradient-bg border-0 text-white"
              >
                {isLoading ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                ) : (
                  <MessageSquareText className="mr-2 h-5 w-5" />
                )}
                수업 입장하기
              </Button>

              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => {
                  setStep("code");
                  setError(null);
                }}
              >
                다른 코드 입력하기
              </Button>
            </>
          )}

          {error && (
            <p className="text-sm text-destructive text-center animate-slide-up">
              {error}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
