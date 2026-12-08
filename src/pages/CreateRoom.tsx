import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { useRoomStore } from "@/stores/roomStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  BookOpen,
  Target,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Clock,
  ShieldAlert,
  School,
  GraduationCap,
  Building2,
  Check,
  Plus,
  Trash2,
} from "lucide-react";
import { type PersonaType, PERSONA_LIST } from "@/lib/prompts";
import { RoomDraftCaretaker } from "@/lib/roomDraft";

// ─── 학교 급별 데이터 맵 ─────────────────────────────────────────────────────
type SchoolLevel = "elementary" | "middle" | "high";

interface SchoolLevelMeta {
  id: SchoolLevel;
  label: string;
  icon: typeof School;
  color: string;
}

const SCHOOL_LEVELS: SchoolLevelMeta[] = [
  { id: "elementary", label: "초등학교", icon: School, color: "from-emerald-500 to-teal-500" },
  { id: "middle", label: "중학교", icon: GraduationCap, color: "from-blue-500 to-indigo-500" },
  { id: "high", label: "고등학교", icon: Building2, color: "from-violet-500 to-purple-500" },
];

const GRADES_BY_LEVEL: Record<SchoolLevel, string[]> = {
  elementary: ["1학년", "2학년", "3학년", "4학년", "5학년", "6학년"],
  middle: ["1학년", "2학년", "3학년"],
  high: ["1학년", "2학년", "3학년"],
};

const SUBJECTS_BY_LEVEL: Record<SchoolLevel, string[]> = {
  elementary: ["국어", "수학", "사회", "과학", "영어", "도덕", "체육", "음악", "미술", "실과", "기타"],
  middle: ["국어", "수학", "영어", "사회", "역사", "과학", "도덕", "기술·가정", "체육", "음악", "미술", "정보", "기타"],
  high: ["국어", "수학", "영어", "한국사", "사회·문화", "물리학", "화학", "생명과학", "지구과학", "정보", "기술·가정", "체육", "음악", "미술", "기타"],
};

// 학년 표시 문자열 생성 (예: "초등 3학년")
function buildGradeLabel(schoolLevel: SchoolLevel, grade: string): string {
  const prefix = schoolLevel === "elementary" ? "초등" : schoolLevel === "middle" ? "중등" : "고등";
  return `${prefix} ${grade}`;
}

// ─── 필수/선택 뱃지 ──────────────────────────────────────────────────────────
function RequiredBadge() {
  return (
    <span className="ml-1.5 inline-flex items-center rounded-md bg-destructive/10 px-1.5 py-0.5 text-[11px] font-bold text-destructive ring-1 ring-inset ring-destructive/20">
      필수
    </span>
  );
}
function OptionalBadge() {
  return (
    <span className="ml-1.5 inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground ring-1 ring-inset ring-border">
      선택
    </span>
  );
}

// ─── 메인 컴포넌트 ───────────────────────────────────────────────────────────
export function CreateRoom() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { createRoom, isLoading } = useRoomStore();

  // Memento: 저장된 초안 복구
  const draft = RoomDraftCaretaker.restore();

  const [step, setStep] = useState(draft?.step ?? 1);
  const [schoolLevel, setSchoolLevel] = useState<SchoolLevel | "">(
    (draft?.schoolLevel as SchoolLevel) || ""
  );
  const [title, setTitle] = useState(draft?.title ?? "");
  const [subject, setSubject] = useState(draft?.subject ?? "");
  const [gradeLevel, setGradeLevel] = useState(draft?.gradeLevel ?? "");
  // 다중 학습 목표: 기존 단일 goalText를 배열로 전환
  const [goals, setGoals] = useState<{ id: string; text: string; description: string }[]>(
    draft?.goals?.length
      ? draft.goals.map(g => ({ id: g.id, text: g.text, description: g.description ?? "" }))
      : [{ id: crypto.randomUUID(), text: draft?.goalText ?? "", description: "" }]
  );
  const [lessonFlow, setLessonFlow] = useState(draft?.lessonFlow ?? "");
  const [bannedWordsInput, setBannedWordsInput] = useState(draft?.bannedWordsInput ?? "");
  const [timerMinutes, setTimerMinutes] = useState<number | null>(draft?.timerMinutes ?? null);
  const [allowHints, setAllowHints] = useState(draft?.allowHints ?? true);
  const [maxStudents, setMaxStudents] = useState(draft?.maxStudents ?? 40);
  const [persona, setPersona] = useState<PersonaType>(draft?.persona ?? "socratic");
  const [customPrompt, setCustomPrompt] = useState(draft?.customPrompt ?? "");
  const [themeColor, setThemeColor] = useState<"indigo" | "violet" | "emerald" | "rose">(
    (draft?.themeColor as "indigo" | "violet" | "emerald" | "rose") || "indigo"
  );
  const [error, setError] = useState<string | null>(null);

  // 학교 급 변경 시 학년/과목 초기화
  const handleSchoolLevelChange = (level: SchoolLevel) => {
    setSchoolLevel(level);
    setGradeLevel("");
    setSubject("");
  };

  // Memento: 상태 변경 시마다 초안 자동 저장
  const addGoal = () => {
    if (goals.length >= 5) return;
    setGoals(prev => [...prev, { id: crypto.randomUUID(), text: "", description: "" }]);
  };

  const removeGoal = (id: string) => {
    if (goals.length <= 1) return;
    setGoals(prev => prev.filter(g => g.id !== id));
  };

  const updateGoal = (id: string, field: "text" | "description", value: string) => {
    setGoals(prev => prev.map(g => g.id === id ? { ...g, [field]: value } : g));
  };

  useEffect(() => {
    RoomDraftCaretaker.save({
      step, title, subject, gradeLevel, schoolLevel,
      goalText: goals[0]?.text ?? "", lessonFlow,
      goals: goals.map(g => ({ id: g.id, text: g.text, description: g.description || "" })),
      bannedWordsInput, timerMinutes, allowHints, maxStudents, persona, customPrompt,
      themeColor,
    });
  }, [step, title, subject, gradeLevel, schoolLevel, goals, lessonFlow, bannedWordsInput, timerMinutes, allowHints, maxStudents, persona, customPrompt, themeColor]);

  const handleSubmit = async () => {
    if (!user) return;
    setError(null);

    try {
      const bannedWords = bannedWordsInput
        .split(",")
        .map((w) => w.trim())
        .filter(Boolean);

      const roomId = await createRoom(
        user.uid,
        user.displayName ?? "선생님",
        {
          title,
          subject,
          gradeLevel,
          learningGoals: goals
            .filter(g => g.text.trim())
            .map(g => ({
              id: g.id,
              text: g.text.trim(),
              description: g.description.trim() || lessonFlow.trim() || "",
            })),
          bannedWords,
          timerMinutes,
          allowHints,
          maxStudents,
          persona,
          customPrompt,
          themeColor,
        }
      );

      RoomDraftCaretaker.clear();
      navigate(`/monitor/${roomId}`);
    } catch (err) {
      console.error("Room creation error:", err);
      setError("수업 생성에 실패했습니다. 다시 시도해주세요.");
    }
  };

  const canProceedStep1 = title.trim() && subject && gradeLevel && schoolLevel;
  const canProceedStep2 = goals.some(g => g.text.trim().length > 0);
  const totalSteps = 3;

  // 현재 선택된 학교 급 데이터
  const currentGrades = schoolLevel ? GRADES_BY_LEVEL[schoolLevel] : [];
  const currentSubjects = schoolLevel ? SUBJECTS_BY_LEVEL[schoolLevel] : [];

  return (
    <div className="min-h-screen pt-20 pb-10 px-4">
      {/* Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute top-1/4 -right-20 h-64 w-64 rounded-full bg-primary/8 blur-3xl" />
        <div className="absolute bottom-1/3 -left-20 h-80 w-80 rounded-full bg-accent/8 blur-3xl" />
      </div>

      <div className="mx-auto max-w-2xl relative">
        {/* Back button */}
        <Button
          variant="ghost"
          size="sm"
          className="mb-4"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          대시보드로 돌아가기
        </Button>

        {/* Progress bar */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            {Array.from({ length: totalSteps }, (_, i) => (
              <div
                key={i}
                className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
                  i + 1 <= step ? "gradient-bg" : "bg-muted"
                }`}
              />
            ))}
          </div>
          <p className="text-xs text-muted-foreground text-right">
            {step} / {totalSteps} 단계
          </p>
        </div>

        <Card className="border-border/40 bg-card shadow-2xl shadow-primary/5 rounded-[2rem] overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 gradient-bg" />

          {/* ═══════════ Step 1: 기본 정보 ═══════════ */}
          {step === 1 && (
            <>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <BookOpen className="h-5 w-5 text-primary" />
                  수업 기본 정보
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  수업 주제, 학교 급, 학년, 과목을 설정해주세요
                </p>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* 수업 주제 */}
                <div className="space-y-2">
                  <Label htmlFor="title" className="text-sm font-semibold">
                    수업 주제 <RequiredBadge />
                  </Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="예: 광합성의 원리와 과정"
                    className="h-14 text-lg font-semibold rounded-2xl px-5 shadow-sm"
                  />
                </div>

                {/* 학교 급 선택 */}
                <div className="space-y-3">
                  <Label className="text-sm font-semibold">
                    학교 급 <RequiredBadge />
                  </Label>
                  <div className="grid grid-cols-3 gap-3">
                    {SCHOOL_LEVELS.map((level) => {
                      const Icon = level.icon;
                      const selected = schoolLevel === level.id;
                      return (
                        <button
                          key={level.id}
                          onClick={() => handleSchoolLevelChange(level.id)}
                          className={`relative flex flex-col items-center gap-2 rounded-2xl p-4 border-2 transition-all duration-200 cursor-pointer ${
                            selected
                              ? "border-primary bg-primary/5 shadow-lg shadow-primary/10 scale-[1.02]"
                              : "border-border/50 bg-card hover:border-primary/30 hover:shadow-md"
                          }`}
                        >
                          {selected && (
                            <div className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full gradient-bg flex items-center justify-center">
                              <Check className="h-3 w-3 text-white" />
                            </div>
                          )}
                          <div className={`h-10 w-10 rounded-xl flex items-center justify-center bg-gradient-to-br ${level.color} text-white shadow-sm`}>
                            <Icon className="h-5 w-5" />
                          </div>
                          <span className={`text-sm font-bold ${selected ? "text-primary" : "text-foreground"}`}>
                            {level.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 학년 선택 — 학교급 선택 후에만 표시 */}
                {schoolLevel && (
                  <div className="space-y-3 animate-fade-slide-up">
                    <Label className="text-sm font-semibold">
                      학년 <RequiredBadge />
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      {currentGrades.map((g) => {
                        const fullLabel = buildGradeLabel(schoolLevel, g);
                        return (
                          <Badge
                            key={g}
                            variant={gradeLevel === fullLabel ? "default" : "outline"}
                            className={`cursor-pointer transition-all text-[15px] font-medium px-4 py-2.5 rounded-xl hover:shadow-md ${
                              gradeLevel === fullLabel
                                ? "gradient-bg border-0 text-white"
                                : "hover:border-primary/30"
                            }`}
                            onClick={() => setGradeLevel(fullLabel)}
                          >
                            {g}
                          </Badge>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 과목 선택 — 학교급 선택 후에만 표시 */}
                {schoolLevel && (
                  <div className="space-y-3 animate-fade-slide-up" style={{ animationDelay: "80ms" }}>
                    <Label className="text-sm font-semibold">
                      과목 <RequiredBadge />
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      {currentSubjects.map((s) => (
                        <Badge
                          key={s}
                          variant={subject === s ? "default" : "outline"}
                          className={`cursor-pointer transition-all text-[15px] font-medium px-4 py-2.5 rounded-xl hover:shadow-md ${
                            subject === s
                              ? "gradient-bg border-0 text-white"
                              : "hover:border-primary/30"
                          }`}
                          onClick={() => setSubject(s)}
                        >
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-2 flex justify-end">
                  <Button
                    onClick={() => setStep(2)}
                    disabled={!canProceedStep1}
                    className="h-12 px-8 text-base font-bold rounded-xl gradient-bg border-0 text-white shadow-lg hover:shadow-xl hover:scale-105 transition-all"
                  >
                    다음
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </>
          )}

          {/* ═══════════ Step 2: 학습 목표 ═══════════ */}
          {step === 2 && (
            <>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Target className="h-5 w-5 text-primary" />
                  학습 목표
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  이 수업에서 학생들이 달성해야 할 핵심 목표를 작성해주세요 (최대 5개)
                </p>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* 다중 학습 목표 */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold">
                      학습 목표 <RequiredBadge />
                    </Label>
                    <span className="text-xs text-muted-foreground">{goals.length}/5</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    AI가 학생의 학습 달성도를 평가하는 기준이 됩니다
                  </p>

                  {goals.map((goal, idx) => (
                    <div key={goal.id} className="group relative rounded-2xl border border-border/60 bg-card p-4 space-y-3 transition-all hover:border-primary/30 animate-fade-slide-up">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full gradient-bg text-xs font-bold text-white">
                          {idx + 1}
                        </div>
                        <Input
                          value={goal.text}
                          onChange={(e) => updateGoal(goal.id, "text", e.target.value)}
                          placeholder={idx === 0 ? "예: 광합성의 과정과 필요한 요소를 설명할 수 있다" : `학습 목표 ${idx + 1}`}
                          className="h-11 text-sm font-medium rounded-xl flex-1 border-0 bg-muted/50 focus-visible:bg-background"
                        />
                        {goals.length > 1 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                            onClick={() => removeGoal(goal.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      <Input
                        value={goal.description}
                        onChange={(e) => updateGoal(goal.id, "description", e.target.value)}
                        placeholder="세부 설명 (선택)"
                        className="h-9 text-xs rounded-lg border-0 bg-muted/30 text-muted-foreground"
                      />
                    </div>
                  ))}

                  {goals.length < 5 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={addGoal}
                      className="w-full h-11 rounded-2xl border-dashed border-2 border-primary/20 text-primary hover:bg-primary/5 hover:border-primary/40 transition-all"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      학습 목표 추가
                    </Button>
                  )}
                </div>

                {/* 수업 흐름 (선택) */}
                <div className="space-y-2">
                  <Label htmlFor="flow" className="text-sm font-semibold">
                    수업 흐름 <OptionalBadge />
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    AI 튜터가 이 흐름에 따라 대화를 이끌어갑니다. 작성하지 않으면 AI가 자율적으로 진행합니다.
                  </p>
                  <Textarea
                    id="flow"
                    value={lessonFlow}
                    onChange={(e) => setLessonFlow(e.target.value)}
                    placeholder={`예:\n1. 식물이 살아가는 데 필요한 것 질문\n2. 빛의 역할에 대해 탐구 유도\n3. 광합성 과정(빛 + 물 + CO₂ → 포도당 + O₂) 도출\n4. 광합성이 우리 생활에 미치는 영향 토론`}
                    className="min-h-[140px] resize-none text-sm rounded-2xl px-5 py-4"
                  />
                </div>

                {/* 미리보기 카드 */}
                {goals.some(g => g.text.trim()) && (
                  <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 space-y-3 animate-fade-slide-up">
                    <p className="text-xs font-bold text-primary uppercase tracking-wider">미리보기</p>
                    {goals.filter(g => g.text.trim()).map((goal, idx) => (
                      <div key={goal.id} className="flex items-start gap-3">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full gradient-bg text-xs font-bold text-white mt-0.5">
                          {idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-foreground">{goal.text}</p>
                          {goal.description.trim() && (
                            <p className="text-xs text-muted-foreground mt-0.5">{goal.description}</p>
                          )}
                        </div>
                      </div>
                    ))}
                    {lessonFlow.trim() && (
                      <p className="text-xs text-muted-foreground mt-2 whitespace-pre-line leading-relaxed pl-10 border-l-2 border-primary/20">
                        {lessonFlow}
                      </p>
                    )}
                  </div>
                )}

                <div className="pt-2 flex justify-between">
                  <Button variant="ghost" onClick={() => setStep(1)}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    이전
                  </Button>
                  <Button
                    onClick={() => setStep(3)}
                    disabled={!canProceedStep2}
                    className="h-12 px-8 text-base font-bold rounded-xl gradient-bg border-0 text-white shadow-lg hover:shadow-xl hover:scale-105 transition-all"
                  >
                    다음
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </>
          )}

          {/* ═══════════ Step 3: 추가 설정 ═══════════ */}
          {step === 3 && (
            <>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Sparkles className="h-5 w-5 text-primary" />
                  추가 설정
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  아래 항목은 모두 선택 사항입니다. 원하는 것만 설정하세요.
                </p>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* 수업 테마 컬러 선택 */}
                <div className="space-y-3 animate-fade-slide-up">
                  <Label className="text-sm font-semibold">
                    교실 테마 디자인 컬러 <OptionalBadge />
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    이 교실과 학생 대화방의 메인 포인트 테마 색상을 지정합니다
                  </p>
                  <div className="grid grid-cols-4 gap-3">
                    {([
                      { id: "indigo", label: "인디고 블루", colorClass: "bg-indigo-600" },
                      { id: "violet", label: "바이올렛 퍼플", colorClass: "bg-violet-600" },
                      { id: "emerald", label: "에메랄드 그린", colorClass: "bg-emerald-600" },
                      { id: "rose", label: "로즈 핑크", colorClass: "bg-rose-600" }
                    ] as const).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setThemeColor(t.id)}
                        className={`relative flex flex-col items-center justify-between p-3.5 rounded-2xl border transition-all duration-300 cursor-pointer hover:shadow-md hover:scale-[1.02] active:scale-95 ${
                          themeColor === t.id
                            ? "bg-card border-primary ring-2 ring-primary/20 shadow-sm"
                            : "bg-card hover:bg-muted border-border/50"
                        }`}
                      >
                        <div className={`h-8 w-8 rounded-full ${t.colorClass} shadow-inner flex items-center justify-center`}>
                          {themeColor === t.id && <Check className="h-4.5 w-4.5 text-white stroke-[3px] animate-scale-in" />}
                        </div>
                        <span className="text-[11px] font-bold text-foreground mt-2">{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* AI 페르소나 */}
                <div className="space-y-2">
                  <Label className="text-sm font-semibold">
                    AI 튜터 페르소나 <OptionalBadge />
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    {PERSONA_LIST.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => setPersona(p.id)}
                        className={`cursor-pointer rounded-2xl p-4 border transition-all duration-200 ${
                          persona === p.id
                            ? "bg-primary/10 border-primary shadow-sm"
                            : "bg-card hover:bg-muted border-border/50"
                        }`}
                      >
                        <p className="text-sm font-medium text-foreground">{p.emoji} {p.label}</p>
                        <p className="text-[10px] text-muted-foreground mt-1">{p.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 사용자 프롬프트 추가 설정 */}
                <div className="space-y-2">
                  <Label htmlFor="customPrompt" className="flex items-center gap-2 text-sm font-semibold">
                    <Sparkles className="h-4 w-4 text-muted-foreground" />
                    선생님 맞춤 프롬프트 <OptionalBadge />
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    AI 튜터에게 특별히 지시할 사항이 있다면 입력해주세요 (예: 존댓말 대신 친근한 반말 사용, 특정 개념 위주로 질문 등).
                  </p>
                  <Textarea
                    id="customPrompt"
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="맞춤 지시사항을 입력하세요..."
                    className="min-h-[80px] resize-none"
                  />
                </div>

                {/* 수업 시간 */}
                <div className="space-y-2">
                  <Label htmlFor="timer" className="flex items-center gap-2 text-sm font-semibold">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    수업 시간 (분) <OptionalBadge />
                  </Label>
                  <Input
                    id="timer"
                    type="number"
                    value={timerMinutes ?? ""}
                    onChange={(e) =>
                      setTimerMinutes(e.target.value ? Number(e.target.value) : null)
                    }
                    placeholder="미설정 시 타이머 없음"
                    min={1}
                    max={180}
                    className="h-12 rounded-xl text-base"
                  />
                </div>

                {/* 금칙어 */}
                <div className="space-y-2">
                  <Label htmlFor="banned" className="flex items-center gap-2 text-sm font-semibold">
                    <ShieldAlert className="h-4 w-4 text-muted-foreground" />
                    추가 금칙어 <OptionalBadge />
                  </Label>
                  <Textarea
                    id="banned"
                    value={bannedWordsInput}
                    onChange={(e) => setBannedWordsInput(e.target.value)}
                    placeholder="쉼표로 구분하여 입력 (기본 금칙어는 자동 포함됩니다)"
                    className="min-h-[60px] resize-none"
                  />
                </div>

                {/* 힌트 토글 */}
                <div className="flex items-center justify-between rounded-2xl bg-muted/50 p-4 border border-border/50">
                  <div>
                    <p className="text-sm font-semibold">힌트 기능 허용</p>
                    <p className="text-xs text-muted-foreground">
                      학생이 AI에게 힌트를 요청할 수 있습니다
                    </p>
                  </div>
                  <Button
                    variant={allowHints ? "default" : "outline"}
                    size="sm"
                    onClick={() => setAllowHints(!allowHints)}
                    className={allowHints ? "gradient-bg border-0 text-white" : ""}
                  >
                    {allowHints ? "허용" : "비허용"}
                  </Button>
                </div>

                {/* 최대 학생 수 */}
                <div className="space-y-2">
                  <Label htmlFor="maxStudents" className="text-sm font-semibold">
                    최대 학생 수 <OptionalBadge />
                  </Label>
                  <Input
                    id="maxStudents"
                    type="number"
                    value={maxStudents}
                    onChange={(e) => setMaxStudents(Number(e.target.value))}
                    min={1}
                    max={100}
                    className="h-12 rounded-xl text-base"
                  />
                </div>

                {/* 수업 요약 */}
                <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 space-y-3">
                  <p className="text-xs font-bold text-primary uppercase tracking-wider">수업 요약</p>
                  <div className="text-sm space-y-1.5">
                    <p><strong>주제:</strong> {title}</p>
                    <p><strong>대상:</strong> {gradeLevel} · {subject}</p>
                    <div>
                      <strong>학습목표:</strong>
                      <ul className="mt-1 space-y-1 pl-4">
                        {goals.filter(g => g.text.trim()).map((g) => (
                          <li key={g.id} className="text-sm list-disc">
                            {g.text}
                            {g.description && <span className="text-xs text-muted-foreground"> — {g.description}</span>}
                          </li>
                        ))}
                      </ul>
                    </div>
                    {lessonFlow.trim() && (
                      <p className="text-xs text-muted-foreground whitespace-pre-line mt-1 pl-3 border-l-2 border-primary/20">
                        {lessonFlow}
                      </p>
                    )}
                    <p><strong>시간:</strong> {timerMinutes ? `${timerMinutes}분` : "제한 없음"}</p>
                  </div>
                </div>

                {error && (
                  <p className="text-sm text-destructive text-center">{error}</p>
                )}

                <div className="pt-2 flex justify-between">
                  <Button variant="ghost" onClick={() => setStep(2)}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    이전
                  </Button>
                  <Button
                    onClick={handleSubmit}
                    disabled={isLoading}
                    className="h-12 px-8 text-base font-bold rounded-xl gradient-bg border-0 text-white shadow-lg hover:shadow-xl hover:scale-105 transition-all"
                  >
                    {isLoading ? (
                      <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                    ) : (
                      <Sparkles className="mr-2 h-4 w-4" />
                    )}
                    수업 시작하기
                  </Button>
                </div>
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
