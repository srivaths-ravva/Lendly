"use client";

import { cn } from "@/lib/utils";
import { CATEGORIES, Category } from "@/lib/types";

interface CategoryPillsProps {
  selected?: Category | null;
  onSelect: (category: Category | null) => void;
}

export function CategoryPills({ selected, onSelect }: CategoryPillsProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
      <button
        onClick={() => onSelect(null)}
        className={cn(
          "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200",
          !selected
            ? "bg-primary text-white shadow-sm"
            : "bg-white text-neutral-dark/70 border border-neutral-dark/10 hover:border-primary/30 hover:text-primary"
        )}
      >
        All
      </button>
      {CATEGORIES.map((cat) => (
        <button
          key={cat.value}
          onClick={() => onSelect(selected === cat.value ? null : cat.value)}
          className={cn(
            "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200",
            selected === cat.value
              ? "bg-primary text-white shadow-sm"
              : "bg-white text-neutral-dark/70 border border-neutral-dark/10 hover:border-primary/30 hover:text-primary"
          )}
        >
          {cat.emoji} {cat.label}
        </button>
      ))}
    </div>
  );
}
