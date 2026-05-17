import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/authStore";
import {
  GraduationCap,
  Users,
  BarChart3,
  Shield,
  Brain,
  Sparkles,
  ArrowRight,
  MessageSquareText,
  Target,
  Lightbulb,
  ChevronRight,
} from "lucide-react";
import { AuroraBackground } from "@/components/effects/AuroraBackground";
import { CountUpAnimation } from "@/components/effects/CountUpAnimation";
import { BentoGrid, BentoCard } from "@/components/dashboard/BentoGrid";

const features = [
  {
    icon: Brain,
    title: "소크라테스식 AI 튜터",
    desc: "학생 스스로 사고하도록 이끄는 질문법으로 깊은 이해를 돕습니다.",
    gradient: "from-violet-500 to-purple-600",
    span: 2 as const,
  },
  {
    icon: Shield,
    title: "안전한 학습 환경",
    desc: "금칙어 필터링과 콘텐츠 가드레일로 안심하세요.",
    gradient: "from-emerald-500 to-teal-600",
    span: 1 as const,
  },
  {
    icon: BarChart3,
    title: "실시간 모니터링",
    desc: "학생별 대화 내용과 학습 목표 달성도를 실시간으로 확인합니다.",
    gradient: "from-blue-500 to-cyan-600",
    span: 1 as const,
  },
  {
    icon: Target,
    title: "학습 목표 추적",
    desc: "AI가 자동으로 학습 목표 달성도를 분석하고 보고합니다.",
    gradient: "from-amber-500 to-orange-500",
    span: 1 as const,
  },
  {
    icon: Lightbulb,
    title: "적응형 힌트 시스템",
    desc: "학생이 막힐 때 답을 알려주지 않고, 적절한 힌트로 안내합니다.",
    gradient: "from-rose-500 to-pink-600",
    span: 1 as const,
  },
];

const steps = [
  { num: "01", title: "수업 생성", desc: "주제, 학습 목표, AI 페르소나를 설정하세요.", icon: Sparkles },
  { num: "02", title: "학생 초대", desc: "QR코드 또는 입장 코드로 간편하게 참여시킵니다.", icon: Users },
  { num: "03", title: "모니터링", desc: "실시간 대시보드에서 학생 참여와 이해도를 추적합니다.", icon: BarChart3 },
];

export function Landing() {
  const { role } = useAuthStore();

  return (
    <div className="min-h-screen">
      {/* ─── Hero Section ─── */}
      <AuroraBackground parallax className="min-h-screen flex items-center justify-center pt-16">
        <div className="mx-auto max-w-5xl px-4 text-center">
          {/* Announcement chip */}
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 border border-primary/20 px-4 py-1.5 text-sm text-primary mb-8 animate-fade-slide-up">
            <Sparkles className="h-3.5 w-3.5" />
            AI 기반 소크라테스 학습 플랫폼
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.15] tracking-tight animate-fade-slide-up" style={{ animationDelay: "100ms" }}>
            질문으로 이끄는{" "}
            <span className="gradient-text">AI 학습</span>
            <br />
            교실의 모든 학생과 함께
          </h1>

          <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed animate-fade-slide-up" style={{ animationDelay: "200ms" }}>
            교사가 설계한 학습 목표에 맞춰, AI가 소크라테스식 질문법으로
            학생 한 명 한 명의 사고를 자극합니다. 실시간 모니터링과 분석으로
            효과적인 수업을 만들어보세요.
          </p>

          {/* CTA Buttons */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-slide-up" style={{ animationDelay: "300ms" }}>
            {role === "teacher" ? (
              <Link to="/dashboard">
                <Button size="lg" className="gradient-bg border-0 text-white gap-2 shadow-xl shadow-primary/25 hover:shadow-2xl hover:shadow-primary/30 transition-all hover:scale-[1.03] text-base px-8 h-12">
                  대시보드로 이동
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button size="lg" className="gradient-bg border-0 text-white gap-2 shadow-xl shadow-primary/25 hover:shadow-2xl hover:shadow-primary/30 transition-all hover:scale-[1.03] text-base px-8 h-12">
                    <GraduationCap className="h-5 w-5" />
                    교사로 시작하기
                  </Button>
                </Link>
                <Link to="/join">
                  <Button size="lg" variant="outline" className="gap-2 hover:bg-primary/5 text-base px-8 h-12 border-primary/20">
                    <MessageSquareText className="h-5 w-5" />
                    학생으로 입장하기
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Stats counters */}
          <div className="mt-16 flex justify-center gap-12 animate-fade-slide-up" style={{ animationDelay: "400ms" }}>
            {[
              { end: 7, suffix: "가지", label: "AI 페르소나" },
              { end: 100, suffix: "%", label: "익명 참여" },
              { end: 24, suffix: "시간", label: "학습 분석" },
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <div className="text-2xl font-bold gradient-text">
                  <CountUpAnimation end={stat.end} suffix={stat.suffix} duration={1500} />
                </div>
                <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </AuroraBackground>

      {/* ─── Features (Bento Grid) ─── */}
      <section className="py-24 px-4">
        <div className="mx-auto max-w-5xl">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold">교실을 위한 <span className="gradient-text">스마트 기능</span></h2>
            <p className="mt-3 text-muted-foreground max-w-lg mx-auto">
              안전하고 효과적인 AI 학습 경험을 위한 모든 것이 준비되어 있습니다.
            </p>
          </div>

          <BentoGrid className="lg:grid-cols-3">
            {features.map((f, i) => (
              <BentoCard key={i} span={f.span} className="animate-fade-slide-up" >
                <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${f.gradient} flex items-center justify-center mb-4 shadow-lg`}>
                  <f.icon className="h-5 w-5 text-white" />
                </div>
                <h3 className="font-semibold text-base mb-1.5">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </BentoCard>
            ))}
          </BentoGrid>
        </div>
      </section>

      {/* ─── How it works ─── */}
      <section className="py-24 px-4 bg-muted/30">
        <div className="mx-auto max-w-4xl">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold">
              <span className="gradient-text">3단계</span>로 시작하세요
            </h2>
            <p className="mt-3 text-muted-foreground">
              5분이면 AI 수업을 시작할 수 있습니다.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-6">
            {steps.map((step, i) => (
              <div
                key={i}
                className="relative group rounded-2xl border border-border/50 bg-card/80 backdrop-blur-sm p-6 text-center transition-all hover:shadow-lg hover:-translate-y-1 animate-fade-slide-up"
                style={{ animationDelay: `${i * 120}ms` }}
              >
                {/* Number badge */}
                <div className="mx-auto mb-4 h-12 w-12 rounded-2xl gradient-bg flex items-center justify-center shadow-lg shadow-primary/20">
                  <step.icon className="h-5 w-5 text-white" />
                </div>
                <div className="text-xs font-mono text-primary/60 mb-2">{step.num}</div>
                <h3 className="font-semibold text-base mb-1.5">{step.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>

                {/* Connector arrow */}
                {i < steps.length - 1 && (
                  <div className="hidden sm:block absolute top-1/2 -right-3 transform -translate-y-1/2 z-10">
                    <ChevronRight className="h-5 w-5 text-muted-foreground/30" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA Section ─── */}
      <section className="py-24 px-4">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-bold mb-4">
            지금 바로 <span className="gradient-text">시작하세요</span>
          </h2>
          <p className="text-muted-foreground mb-8 max-w-lg mx-auto">
            모든 학생이 자신만의 속도로 깊이 있는 학습을 경험할 수 있도록,
            AI가 옆에서 도와줍니다.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/login">
              <Button size="lg" className="gradient-bg border-0 text-white gap-2 shadow-xl shadow-primary/25 hover:shadow-2xl hover:shadow-primary/30 transition-all hover:scale-[1.03] text-base px-8 h-12">
                무료로 시작하기
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="border-t border-border/50 py-8 px-4">
        <div className="mx-auto max-w-5xl flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg gradient-bg flex items-center justify-center">
              <GraduationCap className="h-4 w-4 text-white" />
            </div>
            <span className="font-semibold gradient-text">EduChat</span>
          </div>
          <p>© 2026 EduChat. 교육을 위한 AI 학습 플랫폼.</p>
        </div>
      </footer>
    </div>
  );
}
