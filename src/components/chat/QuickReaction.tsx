import { Button } from "@/components/ui/button";
import { ThumbsUp, HelpCircle } from "lucide-react";
import { useState } from "react";

interface QuickReactionProps {
  messageId: string;
  onReact: (messageId: string, reaction: "understood" | "confused") => void;
  disabled?: boolean;
}

/**
 * Quick reaction buttons below AI messages.
 * Allows students to quickly signal understanding or confusion.
 */
export function QuickReaction({ messageId, onReact, disabled = false }: QuickReactionProps) {
  const [selected, setSelected] = useState<string | null>(null);

  const handleReact = (reaction: "understood" | "confused") => {
    if (selected) return;
    setSelected(reaction);
    onReact(messageId, reaction);
  };

  return (
    <div className="flex items-center gap-1.5">
      <Button
        variant="ghost"
        size="sm"
        className={`h-7 px-2.5 text-xs gap-1.5 rounded-full transition-all ${
          selected === "understood"
            ? "bg-success/15 text-success hover:bg-success/20 scale-105"
            : selected
            ? "opacity-40"
            : "hover:bg-success/10 text-muted-foreground hover:text-success"
        }`}
        onClick={() => handleReact("understood")}
        disabled={disabled || !!selected}
      >
        <ThumbsUp className="h-3 w-3" />
        이해했어요
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className={`h-7 px-2.5 text-xs gap-1.5 rounded-full transition-all ${
          selected === "confused"
            ? "bg-warning/15 text-warning hover:bg-warning/20 scale-105"
            : selected
            ? "opacity-40"
            : "hover:bg-warning/10 text-muted-foreground hover:text-warning"
        }`}
        onClick={() => handleReact("confused")}
        disabled={disabled || !!selected}
      >
        <HelpCircle className="h-3 w-3" />
        아직 모르겠어요
      </Button>
    </div>
  );
}
