import { BookOpen, GraduationCap, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  variant?: "rooms" | "students" | "messages";
  title?: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyState({
  variant = "rooms",
  title,
  description,
  action,
}: EmptyStateProps) {
  const configs = {
    rooms: {
      icon: GraduationCap,
      defaultTitle: "아직 수업이 없습니다",
      defaultDescription: "새 수업을 만들어 AI 기반 학습을 시작해보세요.",
    },
    students: {
      icon: BookOpen,
      defaultTitle: "참여 중인 학생이 없습니다",
      defaultDescription: "학생들에게 수업 코드를 공유해보세요.",
    },
    messages: {
      icon: BookOpen,
      defaultTitle: "메시지가 없습니다",
      defaultDescription: "학생들이 채팅을 시작하면 여기에 표시됩니다.",
    },
  };

  const config = configs[variant];
  const Icon = config.icon;

  return (
    <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-slide-up">
      <div className="relative mb-6">
        <div className="absolute inset-0 bg-primary/10 rounded-full blur-2xl scale-150" />
        <div className="relative h-20 w-20 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center border border-primary/10">
          <Icon className="h-10 w-10 text-primary/40" />
        </div>
      </div>
      <h3 className="text-lg font-semibold mb-2">{title || config.defaultTitle}</h3>
      <p className="text-sm text-muted-foreground max-w-sm mb-6">
        {description || config.defaultDescription}
      </p>
      {action && (
        <Button
          onClick={action.onClick}
          className="gradient-bg text-white border-0 shadow-lg shadow-primary/20"
        >
          <Plus className="mr-2 h-4 w-4" />
          {action.label}
        </Button>
      )}
    </div>
  );
}
