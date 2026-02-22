"use client";

import { LeafPoints } from "./ui/leaf-points";
import { useAuth } from "@/lib/supabase/auth-context";
import { MapPin, Leaf } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function TopBar() {
  const pathname = usePathname();
  const { profile } = useAuth();

  // Don't show on auth pages
  if (pathname === "/login" || pathname === "/signup") return null;

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-dark/8 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-1.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <Leaf size={18} className="text-white" />
          </div>
          <span className="font-heading text-xl font-bold text-primary-dark">
            Lendly
          </span>
        </Link>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {/* Location */}
          {profile?.city && (
            <div className="hidden sm:flex items-center gap-1 text-sm text-neutral-dark/60">
              <MapPin size={14} />
              <span>{profile.city}</span>
            </div>
          )}

          {/* LeafPoints */}
          <LeafPoints points={profile?.leaf_points ?? 0} size="sm" />
        </div>
      </div>
    </header>
  );
}
