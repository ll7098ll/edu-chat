import type { ReactNode } from "react";
import { CountUpAnimation } from "@/components/effects/CountUpAnimation";

interface StatItem {
  label: string;
  value: number;
  suffix?: string;
  icon: ReactNode;
  trend?: { value: number; isUp: boolean };
  color?: string;
}

interface StatsOverviewProps {
  stats: StatItem[];
  className?: string;
}

/**
 * Dashboard stats overview with animated counters.
 * Renders 2-4 stat cards in a responsive grid.
 */
export function StatsOverview({ stats, className = "" }: StatsOverviewProps) {
  return (
    <div className={`grid grid-cols-2 lg:grid-cols-4 gap-4 ${className}`}>
      {stats.map((stat, i) => (
        <div
          key={i}
          className="
            relative overflow-hidden
            rounded-3xl border border-border/50
            glass
            p-5 flex flex-col gap-4
            hover-lift
            animate-fade-slide-up
          "
          style={{ animationDelay: `${i * 80}ms` }}
        >
          {/* Icon */}
          <div className={`
            h-12 w-12 rounded-2xl flex items-center justify-center
            ${stat.color ?? "gradient-bg-subtle text-primary"}
          `}>
            {stat.icon}
          </div>

          {/* Value */}
          <div>
            <div className="text-3xl font-extrabold tracking-tight text-foreground">
              <CountUpAnimation end={stat.value} suffix={stat.suffix} duration={1200} />
            </div>
            <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
          </div>

          {/* Trend indicator */}
          {stat.trend && (
            <div className={`text-xs font-semibold mt-auto ${stat.trend.isUp ? "text-success" : "text-destructive"}`}>
              {stat.trend.isUp ? "↑" : "↓"} {stat.trend.value}%
            </div>
          )}

          {/* Decorative gradient orb */}
          <div
            className="absolute -top-6 -right-6 h-24 w-24 rounded-full opacity-10 pointer-events-none"
            style={{
              background: `radial-gradient(circle, var(--primary) 0%, transparent 70%)`,
            }}
            aria-hidden
          />
        </div>
      ))}
    </div>
  );
}
