import { cn } from "@/lib/utils";
import { Star } from "lucide-react";

interface StarRatingProps {
  rating: number;
  count?: number;
  size?: "sm" | "md";
  className?: string;
}

export function StarRating({ rating, count, size = "sm", className }: StarRatingProps) {
  const iconSize = size === "sm" ? 14 : 18;

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Star
        size={iconSize}
        className="fill-warning text-warning"
      />
      <span className={cn("font-semibold", size === "sm" ? "text-sm" : "text-base")}>
        {rating.toFixed(1)}
      </span>
      {count !== undefined && (
        <span className={cn("text-neutral-dark/50", size === "sm" ? "text-xs" : "text-sm")}>
          ({count})
        </span>
      )}
    </div>
  );
}
