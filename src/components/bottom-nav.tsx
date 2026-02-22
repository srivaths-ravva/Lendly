"use client";

import { cn } from "@/lib/utils";
import { Home, Search, PlusCircle, MessageCircle, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/search", icon: Search, label: "Search" },
  { href: "/list", icon: PlusCircle, label: "List" },
  { href: "/chat", icon: MessageCircle, label: "Chat" },
  { href: "/profile", icon: User, label: "Profile" },
];

export function BottomNav() {
  const pathname = usePathname();

  // Don't show on auth pages
  if (pathname === "/login" || pathname === "/signup") return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-neutral-dark/8 bg-white/95 backdrop-blur-md safe-area-inset-bottom">
      <div className="mx-auto flex max-w-lg items-center justify-around">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          const isListButton = item.href === "/list";

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 py-2 px-3 transition-colors duration-200",
                isListButton
                  ? "relative -top-3"
                  : isActive
                  ? "text-primary"
                  : "text-neutral-dark/40 hover:text-neutral-dark/70"
              )}
            >
              {isListButton ? (
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white shadow-lg shadow-accent/30 transition-transform hover:scale-105">
                  <Icon size={24} />
                </div>
              ) : (
                <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
              )}
              <span
                className={cn(
                  "text-[10px] font-medium",
                  isListButton && "mt-0.5"
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
