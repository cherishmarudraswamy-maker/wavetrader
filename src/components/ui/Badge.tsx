"use client";

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface BadgeProps {
  children: ReactNode;
  variant?: "default" | "success" | "danger" | "warning" | "info" | "purple" | "custom";
  size?: "sm" | "md";
  className?: string;
}

const variantStyles: Record<string, string> = {
  default: "bg-slate-400/10 text-slate-400 border-slate-400/20",
  success: "bg-emerald-400/10 text-emerald-400 border-emerald-400/20",
  danger: "bg-red-400/10 text-red-400 border-red-400/20",
  warning: "bg-amber-400/10 text-amber-400 border-amber-400/20",
  info: "bg-blue-400/10 text-blue-400 border-blue-400/20",
  purple: "bg-purple-400/10 text-purple-400 border-purple-400/20",
};

export function Badge({ children, variant = "default", size = "sm", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border font-medium",
        size === "sm" ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-1 text-xs",
        variantStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

interface StatBadgeProps {
  value: number;
  suffix?: string;
  showSign?: boolean;
  size?: "sm" | "md";
}

export function StatBadge({ value, suffix = "%", showSign = true, size = "sm" }: StatBadgeProps) {
  const isPositive = value > 0;
  const isNegative = value < 0;
  const sign = showSign && isPositive ? "+" : "";

  return (
    <Badge
      variant={isPositive ? "success" : isNegative ? "danger" : "default"}
      size={size}
    >
      {sign}{value.toFixed(2)}{suffix}
    </Badge>
  );
}
