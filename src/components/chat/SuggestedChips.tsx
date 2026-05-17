interface SuggestedChipsProps {
  /** List of suggestion texts */
  suggestions: string[];
  /** Called when a chip is clicked */
  onSelect: (text: string) => void;
  /** Disable interaction */
  disabled?: boolean;
  className?: string;
}

/**
 * Suggested question chips shown in empty chat state.
 * Provides starter prompts for students who don't know what to ask.
 */
export function SuggestedChips({
  suggestions,
  onSelect,
  disabled = false,
  className = "",
}: SuggestedChipsProps) {
  if (suggestions.length === 0) return null;

  return (
    <div className={`flex flex-wrap gap-2 justify-center ${className}`}>
      {suggestions.map((text, i) => (
        <button
          key={i}
          onClick={() => onSelect(text)}
          disabled={disabled}
          className="
            px-4 py-2 text-sm rounded-full
            border border-primary/20 bg-primary/5
            text-primary hover:bg-primary/10
            transition-all duration-200
            hover:scale-[1.03] hover:shadow-md hover:shadow-primary/10
            active:scale-[0.97]
            disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100
            animate-fade-slide-up
          "
          style={{ animationDelay: `${i * 80}ms` }}
        >
          💬 {text}
        </button>
      ))}
    </div>
  );
}
