import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/authStore";
import { motion } from "framer-motion";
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
  Eye,
  Zap,
  CheckCircle2,
  MessageCircle,
  Lock,
} from "lucide-react";
import { AuroraBackground } from "@/components/effects/AuroraBackground";
import { CountUpAnimation } from "@/components/effects/CountUpAnimation";

/* ─── Feature Data ─── */
const features = [
  {
    icon: Brain,
    title: "소크라테스식 AI 튜터",
    desc: "답을 알려주지 않고 질문으로 이끕니다. 학생 스스로 사고하고 발견하는 깊은 학습을 경험합니다.",
    detail: "7가지 AI 페르소나 · 맞춤 프롬프트",
    gradient: "from-violet-500 to-purple-600",
    bg: "bg-violet-500/8",
    accent: "text-violet-500",
  },
  {
    icon: Eye,
    title: "실시간 모니터링 대시보드",
    desc: "모든 학생의 대화를 한눈에 파악하세요. 라이브 워드클라우드와 감정 분석으로 수업 흐름을 실시간 추적합니다.",
    detail: "라이브 뷰 · 키워드 클라우드 · 감정 분석",
    gradient: "from-blue-500 to-cyan-600",
    bg: "bg-blue-500/8",
    accent: "text-blue-500",
  },
  {
    icon: Target,
    title: "AI 학습 목표 추적",
    desc: "설정한 학습 목표별 달성률을 AI가 자동 분석합니다. 학생별 진척도를 실시간으로 확인하세요.",
    detail: "목표별 달성률 · 자동 평가 · PDF 리포트",
    gradient: "from-amber-500 to-orange-500",
    bg: "bg-amber-500/8",
    accent: "text-amber-500",
  },
  {
    icon: Shield,
    title: "안전한 학습 환경",
    desc: "금칙어 필터링과 콘텐츠 가드레일이 안전한 대화 환경을 보장합니다. 교사 커스텀 금칙어도 지원합니다.",
    detail: "금칙어 감지 · 실시간 경고 · 교사 알림",
    gradient: "from-emerald-500 to-teal-600",
    bg: "bg-emerald-500/8",
    accent: "text-emerald-500",
  },
  {
    icon: Lightbulb,
    title: "적응형 힌트 시스템",
    desc: "학생이 막힐 때 직접적인 답 대신 적절한 힌트로 안내합니다. 스스로 해결하는 경험을 제공합니다.",
    detail: "단계별 힌트 · SOS 도움 요청",
    gradient: "from-rose-500 to-pink-600",
    bg: "bg-rose-500/8",
    accent: "text-rose-500",
  },
  {
    icon: MessageCircle,
    title: "교사-학생 실시간 소통",
    desc: "전체 공지, 돌발 퀴즈, 개별 메시지를 수업 중 실시간으로 전달합니다. 학생 채팅 제어도 가능합니다.",
    detail: "전체 공지 · 퀴즈 전송 · 1:1 메시지",
    gradient: "from-sky-500 to-indigo-600",
    bg: "bg-sky-500/8",
    accent: "text-sky-500",
  },
];

const steps = [
  {
    num: "01",
    title: "수업 설계",
    desc: "주제, 학교급, 학습 목표, AI 페르소나를 설정합니다.",
    icon: Sparkles,
    color: "from-violet-500 to-purple-600",
  },
  {
    num: "02",
    title: "학생 초대",
    desc: "QR코드 또는 6자리 입장 코드로 간편하게 참여합니다.",
    icon: Users,
    color: "from-blue-500 to-cyan-600",
  },
  {
    num: "03",
    title: "실시간 모니터링",
    desc: "대시보드에서 학습 현황과 목표 달성도를 추적합니다.",
    icon: BarChart3,
    color: "from-emerald-500 to-teal-600",
  },
];

const highlights = [
  { icon: Zap, text: "5분 안에 수업 시작" },
  { icon: Lock, text: "완전한 익명 참여" },
  { icon: CheckCircle2, text: "설치 없이 웹 접속" },
];

/* ─── Animation Variants ─── */
const fadeUp = {
  hidden: { opacity: 0, y: 24, filter: "blur(6px)" },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.6, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] as const },
  }),
} as const;

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

export function Landing() {
  const { role } = useAuthStore();

  return (
    <div className="min-h-screen overflow-hidden">
      {/* ════════════════════════════════════════════════
          HERO SECTION
      ════════════════════════════════════════════════ */}
      <AuroraBackground parallax className="min-h-[100dvh] flex items-center justify-center pt-16 pb-20">
        <div className="mx-auto max-w-5xl px-4 text-center relative">
          {/* Floating badge */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full bg-primary/10 border border-primary/20 px-5 py-2 text-sm font-medium text-primary mb-10"
          >
            <Sparkles className="h-3.5 w-3.5" />
            교실을 위한 AI 학습 플랫폼
          </motion.div>

          {/* Hero heading */}
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-[1.1] tracking-tight"
          >
            질문으로 이끄는
            <br />
            <span className="gradient-text">AI 학습 경험</span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="mt-7 text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed font-medium"
          >
            교사가 설계한 학습 목표에 맞춰 AI가 소크라테스식 질문법으로
            <br className="hidden sm:inline" />
            학생 한 명 한 명의 사고를 자극합니다
          </motion.p>

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            {role === "teacher" ? (
              <Link to="/dashboard">
                <Button size="lg" className="gradient-bg border-0 text-white gap-2.5 shadow-xl shadow-primary/25 hover:shadow-2xl hover:shadow-primary/30 transition-all hover:scale-[1.03] text-base px-10 h-13 rounded-2xl font-bold">
                  대시보드로 이동
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button size="lg" className="gradient-bg border-0 text-white gap-2.5 shadow-xl shadow-primary/25 hover:shadow-2xl hover:shadow-primary/30 transition-all hover:scale-[1.03] text-base px-10 h-13 rounded-2xl font-bold">
                    <GraduationCap className="h-5 w-5" />
                    교사로 시작하기
                  </Button>
                </Link>
                <Link to="/join">
                  <Button size="lg" variant="outline" className="gap-2.5 hover:bg-primary/5 text-base px-10 h-13 rounded-2xl border-primary/20 font-bold">
                    <MessageSquareText className="h-5 w-5" />
                    학생으로 입장
                  </Button>
                </Link>
              </>
            )}
          </motion.div>

          {/* Quick highlights */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.55 }}
            className="mt-8 flex items-center justify-center gap-6 flex-wrap"
          >
            {highlights.map((h, i) => (
              <div key={i} className="flex items-center gap-1.5 text-sm text-muted-foreground font-medium">
                <h.icon className="h-3.5 w-3.5 text-primary" />
                {h.text}
              </div>
            ))}
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.65 }}
            className="mt-16 grid grid-cols-3 max-w-md mx-auto gap-4"
          >
            {[
              { end: 7, suffix: "가지", label: "AI 페르소나" },
              { end: 100, suffix: "%", label: "익명 참여" },
              { end: 5, suffix: "분", label: "수업 준비" },
            ].map((stat, i) => (
              <div key={i} className="text-center rounded-2xl bg-card/50 backdrop-blur-sm border border-border/30 py-4 px-2">
                <div className="text-2xl sm:text-3xl font-extrabold gradient-text tracking-tight">
                  <CountUpAnimation end={stat.end} suffix={stat.suffix} duration={1500} />
                </div>
                <p className="text-[11px] sm:text-xs text-muted-foreground mt-1 font-semibold">{stat.label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </AuroraBackground>

      {/* ════════════════════════════════════════════════
          FEATURES SECTION — Modern Card Grid
      ════════════════════════════════════════════════ */}
      <section className="py-28 px-4 relative">
        {/* Decorative bg blobs */}
        <div className="pointer-events-none absolute top-20 left-0 w-96 h-96 rounded-full bg-primary/5 blur-3xl" />
        <div className="pointer-events-none absolute bottom-20 right-0 w-80 h-80 rounded-full bg-accent/5 blur-3xl" />

        <div className="mx-auto max-w-6xl relative">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            className="text-center mb-16"
          >
            <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 rounded-full bg-primary/8 border border-primary/15 px-4 py-1.5 text-xs font-bold text-primary uppercase tracking-widest mb-5">
              핵심 기능
            </motion.div>
            <motion.h2 variants={fadeUp} custom={1} className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              교실을 위한 <span className="gradient-text">올인원 AI 수업 도구</span>
            </motion.h2>
            <motion.p variants={fadeUp} custom={2} className="mt-4 text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
              안전하고 효과적인 AI 학습 경험에 필요한 모든 것이 하나의 플랫폼에 준비되어 있습니다.
            </motion.p>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {features.map((f, i) => (
              <motion.div
                key={i}
                variants={fadeUp}
                custom={i}
                className="group relative rounded-3xl border border-border/50 bg-card/80 backdrop-blur-sm p-6 transition-all duration-300 hover:shadow-xl hover:shadow-primary/5 hover:border-primary/20"
              >
                {/* Gradient corner accent */}
                <div className={`absolute top-0 right-0 w-32 h-32 rounded-full ${f.bg} blur-2xl opacity-60 pointer-events-none transition-opacity group-hover:opacity-100`} />

                <div className="relative z-10">
                  {/* Icon */}
                  <div className={`h-12 w-12 rounded-2xl bg-gradient-to-br ${f.gradient} flex items-center justify-center mb-5 shadow-lg`}>
                    <f.icon className="h-6 w-6 text-white" />
                  </div>

                  {/* Title */}
                  <h3 className="font-bold text-lg mb-2 tracking-tight">{f.title}</h3>

                  {/* Description */}
                  <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                    {f.desc}
                  </p>

                  {/* Detail tag */}
                  <div className={`inline-flex items-center text-[11px] font-bold ${f.accent} bg-current/5 rounded-full px-3 py-1 border border-current/10`}>
                    {f.detail}
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════
          HOW IT WORKS — Timeline style
      ════════════════════════════════════════════════ */}
      <section className="py-28 px-4 relative bg-muted/20">
        {/* Decorative */}
        <div className="pointer-events-none absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
        <div className="pointer-events-none absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-border to-transparent" />

        <div className="mx-auto max-w-5xl relative">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            className="text-center mb-16"
          >
            <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 rounded-full bg-primary/8 border border-primary/15 px-4 py-1.5 text-xs font-bold text-primary uppercase tracking-widest mb-5">
              시작하기
            </motion.div>
            <motion.h2 variants={fadeUp} custom={1} className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              <span className="gradient-text">3단계</span>로 AI 수업 시작
            </motion.h2>
            <motion.p variants={fadeUp} custom={2} className="mt-4 text-lg text-muted-foreground">
              복잡한 설정 없이, 5분이면 충분합니다
            </motion.p>
          </motion.div>

          <div className="relative">
            {/* Connection line (desktop) */}
            <div className="hidden sm:block absolute top-1/2 left-[10%] right-[10%] h-px bg-gradient-to-r from-primary/20 via-primary/40 to-primary/20 -translate-y-1/2 z-0" />

            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              className="grid sm:grid-cols-3 gap-8 relative z-10"
            >
              {steps.map((step, i) => (
                <motion.div
                  key={i}
                  variants={fadeUp}
                  custom={i}
                  className="flex flex-col items-center text-center"
                >
                  {/* Step number ring */}
                  <div className="relative mb-6">
                    <div className={`h-20 w-20 rounded-3xl bg-gradient-to-br ${step.color} flex items-center justify-center shadow-xl shadow-primary/15`}>
                      <step.icon className="h-8 w-8 text-white" />
                    </div>
                    <div className="absolute -top-2 -right-2 h-8 w-8 rounded-full gradient-bg flex items-center justify-center text-white text-xs font-black shadow-lg ring-4 ring-background">
                      {step.num}
                    </div>
                  </div>

                  <h3 className="font-bold text-lg mb-2">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed max-w-[240px]">
                    {step.desc}
                  </p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════
          SOCIAL PROOF / TRUST SECTION
      ════════════════════════════════════════════════ */}
      <section className="py-24 px-4">
        <div className="mx-auto max-w-5xl">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            className="rounded-3xl border border-border/50 bg-card/60 backdrop-blur-xl p-8 sm:p-12 relative overflow-hidden"
          >
            {/* Bg decoration */}
            <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-primary/8 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-accent/8 blur-3xl pointer-events-none" />

            <div className="relative z-10 grid sm:grid-cols-4 gap-8 text-center">
              {[
                { icon: Brain, label: "AI 페르소나", value: "7종", desc: "수업 특성에 맞는 AI 튜터" },
                { icon: Shield, label: "안전 필터링", value: "실시간", desc: "금칙어 감지 및 경고" },
                { icon: BarChart3, label: "학습 분석", value: "자동화", desc: "목표별 달성률 AI 평가" },
                { icon: Users, label: "참여 방식", value: "익명", desc: "코드 입력만으로 간편 참여" },
              ].map((item, i) => (
                <motion.div key={i} variants={fadeUp} custom={i} className="flex flex-col items-center gap-3">
                  <div className="h-14 w-14 rounded-2xl gradient-bg-subtle flex items-center justify-center">
                    <item.icon className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold gradient-text">{item.value}</p>
                    <p className="text-sm font-bold mt-0.5">{item.label}</p>
                    <p className="text-xs text-muted-foreground mt-1">{item.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════
          FINAL CTA SECTION
      ════════════════════════════════════════════════ */}
      <section className="py-28 px-4 relative">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-primary/6 blur-3xl" />
        </div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mx-auto max-w-3xl text-center relative"
        >
          <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 rounded-full bg-primary/8 border border-primary/15 px-4 py-1.5 text-xs font-bold text-primary uppercase tracking-widest mb-6">
            무료로 시작하세요
          </motion.div>
          <motion.h2 variants={fadeUp} custom={1} className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-5">
            모든 학생에게 <span className="gradient-text">깊은 학습</span>을
          </motion.h2>
          <motion.p variants={fadeUp} custom={2} className="text-lg text-muted-foreground mb-10 max-w-lg mx-auto leading-relaxed">
            학생 한 명 한 명이 자신만의 속도로 사고하고, 발견하고, 성장하는 수업을 경험해보세요.
          </motion.p>
          <motion.div variants={fadeUp} custom={3} className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/login">
              <Button size="lg" className="gradient-bg border-0 text-white gap-2.5 shadow-xl shadow-primary/25 hover:shadow-2xl hover:shadow-primary/30 transition-all hover:scale-[1.03] text-base px-10 h-13 rounded-2xl font-bold">
                무료로 시작하기
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/join">
              <Button size="lg" variant="outline" className="gap-2.5 hover:bg-primary/5 text-base px-10 h-13 rounded-2xl border-primary/20 font-bold">
                학생으로 체험하기
              </Button>
            </Link>
          </motion.div>
        </motion.div>
      </section>

      {/* ════════════════════════════════════════════════
          FOOTER
      ════════════════════════════════════════════════ */}
      <footer className="border-t border-border/30 py-10 px-4 bg-muted/10">
        <div className="mx-auto max-w-5xl flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl gradient-bg flex items-center justify-center shadow-sm">
              <GraduationCap className="h-4 w-4 text-white" />
            </div>
            <span className="text-base font-bold gradient-text">EduChat</span>
          </div>
          <p className="text-xs">© 2026 EduChat. 교육을 위한 AI 학습 플랫폼.</p>
        </div>
      </footer>
    </div>
  );
}
