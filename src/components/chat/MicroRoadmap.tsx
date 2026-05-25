import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Check, Target, HelpCircle } from "lucide-react";
import type { LearningGoal } from "@/types";
import { useState } from "react";

interface MicroRoadmapProps {
  learningGoals: LearningGoal[];
  goalProgress: Record<string, number>;
}

export function MicroRoadmap({ learningGoals, goalProgress }: MicroRoadmapProps) {
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null);

  if (!learningGoals || learningGoals.length === 0) return null;

  return (
    <div className="shrink-0 border-b border-border/50 px-4 py-3 bg-muted/20 relative">
      <div className="mx-auto max-w-2xl flex flex-col gap-2">
        {/* Roadmap Line and Nodes */}
        <div className="flex items-center justify-between relative px-2 py-1">
          {/* Background Connecting Line */}
          <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-[3px] bg-muted z-0 rounded-full" />

          {learningGoals.map((goal, idx) => {
            const progress = goalProgress[goal.id] ?? 0;
            const isCompleted = progress >= 70;
            const isActive = activeGoalId === goal.id;

            return (
              <div
                key={goal.id}
                className="flex flex-col items-center relative z-10"
              >
                {/* Node circle */}
                <motion.button
                  onClick={() => setActiveGoalId(isActive ? null : goal.id)}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className={`h-9 w-9 rounded-full flex items-center justify-center font-bold text-xs shadow-sm cursor-pointer transition-all border-2 relative ${
                    isCompleted
                      ? "bg-success border-success text-white shadow-success/20"
                      : progress > 0
                        ? "bg-primary/10 border-primary text-primary shadow-primary/10"
                        : "bg-background border-muted-foreground/30 text-muted-foreground"
                  }`}
                >
                  {/* Progress overlay (sector fill) */}
                  {!isCompleted && progress > 0 && (
                    <svg className="absolute inset-0 h-full w-full rotate-[-90deg]">
                      <circle
                        cx="16"
                        cy="16"
                        r="16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeDasharray={100.5}
                        strokeDashoffset={100.5 - progress}
                        className="text-primary/30"
                        style={{ transform: "translate(2px, 2px)" }}
                      />
                    </svg>
                  )}
                  {isCompleted ? <Check className="h-4.5 w-4.5 stroke-[3]" /> : idx + 1}

                  {/* Pulsing indicator if active or currently selected */}
                  {isActive && (
                    <span className="absolute -inset-1.5 rounded-full border border-primary/40 animate-ping pointer-events-none" />
                  )}
                </motion.button>

                {/* Mini index/progress text below circle */}
                <span className="text-[10px] font-bold mt-1 text-muted-foreground">
                  {progress}%
                </span>
              </div>
            );
          })}
        </div>

        {/* Dynamic Detail Overlay */}
        <div className="min-h-[36px] flex items-center justify-center">
          {activeGoalId ? (
            (() => {
              const goal = learningGoals.find((g) => g.id === activeGoalId);
              const progress = goalProgress[activeGoalId] ?? 0;
              if (!goal) return null;
              return (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="w-full bg-background border border-border/60 rounded-xl p-2.5 px-3.5 flex items-start gap-2.5 shadow-sm text-xs"
                >
                  <Target className="h-4.5 w-4.5 text-primary shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="font-bold truncate">{goal.text}</p>
                      <Badge
                        variant={progress >= 70 ? "default" : "outline"}
                        className={`text-[9px] h-4.5 px-1 font-bold shrink-0 ${
                          progress >= 70
                            ? "bg-success hover:bg-success text-white border-0"
                            : progress > 0
                              ? "text-primary border-primary/30 bg-primary/5"
                              : "text-muted-foreground border-muted-foreground/30"
                        }`}
                      >
                        {progress >= 70 ? "달성 완료" : progress > 0 ? "학습 중" : "대기 중"}
                      </Badge>
                    </div>
                    {goal.description && (
                      <p className="text-[10px] text-muted-foreground mt-0.5 leading-normal">
                        {goal.description}
                      </p>
                    )}
                  </div>
                </motion.div>
              );
            })()
          ) : (
            <p className="text-[10.5px] text-muted-foreground/80 flex items-center gap-1.5 justify-center py-1">
              <HelpCircle className="h-3.5 w-3.5 text-primary" />
              각 단계 노드를 클릭하면 해당 학습 목표의 상세 정보와 힌트를 볼 수 있습니다.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
