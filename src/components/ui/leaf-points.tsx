import { cn } from "@/lib/utils";
import { Leaf } from "lucide-react";

interface LeafPointsProps {
  points: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

export function LeafPoints({
  points,
  size = "sm",
  showLabel = false,
  className,
}: LeafPointsProps) {
  const iconSize = { sm: 14, md: 18, lg: 24 };
  const textSize = { sm: "text-sm", md: "text-base", lg: "text-xl" };

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Leaf
        size={iconSize[size]}
        className="fill-primary-light text-primary"
      />
      <span className={cn("font-bold text-primary", textSize[size])}>
        {points.toLocaleString()}
      </span>
      {showLabel && (
        <span className={cn("text-primary/70", size === "lg" ? "text-base" : "text-xs")}>
          LeafPoints
        </span>
      )}
    </div>
  );
}
