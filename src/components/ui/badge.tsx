import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface BadgeProps {
  variant?: "default" | "success" | "warning" | "error" | "accent" | "leaf";
  children: ReactNode;
  className?: string;
}

export function Badge({ variant = "default", children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        {
          "bg-neutral-dark/10 text-neutral-dark": variant === "default",
          "bg-success/15 text-success": variant === "success",
          "bg-warning/15 text-warning": variant === "warning",
          "bg-error/15 text-error": variant === "error",
          "bg-accent/15 text-accent": variant === "accent",
          "bg-primary-light/15 text-primary": variant === "leaf",
        },
        className
      )}
    >
      {children}
    </span>
  );
}
