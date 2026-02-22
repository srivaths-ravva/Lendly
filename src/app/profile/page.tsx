"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/supabase/auth-context";
import {
  getItemsByLender,
  getRentalsByUser,
  getReviewsForUser,
} from "@/lib/supabase/database";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { StarRating } from "@/components/ui/star-rating";
import { LeafPoints } from "@/components/ui/leaf-points";
import { ItemCard } from "@/components/item-card";
import { Button } from "@/components/ui/button";
import { cn, formatPrice } from "@/lib/utils";
import {
  Settings,
  Package,
  ShoppingBag,
  MessageSquare,
  Leaf,
  LogOut,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Tab = "listings" | "rentals" | "reviews";

export default function ProfilePage() {
  const router = useRouter();
  const { user, profile, loading: authLoading, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>("listings");
  const [listings, setListings] = useState<Record<string, unknown>[]>([]);
  const [rentals, setRentals] = useState<Record<string, unknown>[]>([]);
  const [reviews, setReviews] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const displayProfile = profile ?? {
    name: user?.user_metadata?.name ?? user?.email?.split("@")[0] ?? "User",
    avatar_url: user?.user_metadata?.avatar_url ?? `https://api.dicebear.com/9.x/avataaars/svg?seed=${user?.id ?? "default"}`,
    bio: "",
    renter_score: 0,
    renter_review_count: 0,
    lender_score: 0,
    lender_review_count: 0,
    leaf_points: 0,
  };

  useEffect(() => {
    if (authLoading) return;

    async function fetchData() {
      setLoading(true);
      const userId = user?.id;
      try {
        if (!userId) {
          setListings([]);
          setRentals([]);
          setReviews([]);
          setLoading(false);
          return;
        }
        const [itemsData, rentalsData, reviewsData] = await Promise.all([
          getItemsByLender(userId),
          getRentalsByUser(userId),
          getReviewsForUser(userId),
        ]);
        setListings(itemsData ?? []);
        setRentals(rentalsData ?? []);
        setReviews(reviewsData ?? []);
      } catch {
        // DB not ready — show empty state for new user
        setListings([]);
        setRentals([]);
        setReviews([]);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [user, authLoading]);

  const leafPoints = (displayProfile as Record<string, unknown>).leaf_points as number ?? 0;
  const tier =
    leafPoints >= 500
      ? { name: "Evergreen", color: "text-primary" }
      : leafPoints >= 200
      ? { name: "Sapling", color: "text-primary-light" }
      : leafPoints >= 50
      ? { name: "Sprout", color: "text-success" }
      : { name: "Seedling", color: "text-accent" };

  const tabs: { value: Tab; label: string; icon: typeof Package }[] = [
    { value: "listings", label: "My Listings", icon: Package },
    { value: "rentals", label: "My Rentals", icon: ShoppingBag },
    { value: "reviews", label: "Reviews", icon: MessageSquare },
  ];

  const dp = displayProfile as Record<string, unknown>;

  return (
    <div className="px-4 py-4">
      {/* Profile header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <Avatar
            src={(dp.avatar_url as string) || (dp.avatarUrl as string) || "https://api.dicebear.com/9.x/avataaars/svg?seed=default"}
            alt={(dp.name as string) ?? "User"}
            size="xl"
          />
          <div>
            <h1 className="text-xl font-bold text-neutral-dark font-heading">
              {(dp.name as string) ?? "User"}
            </h1>
            <p className="text-sm text-neutral-dark/60 mt-0.5 max-w-[200px]">
              {(dp.bio as string) ?? ""}
            </p>
          </div>
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => alert("Settings coming soon!")}
            className="rounded-xl p-2 text-neutral-dark/40 hover:text-neutral-dark hover:bg-neutral-dark/5 transition-colors"
          >
            <Settings size={20} />
          </button>
          <button
            onClick={() => signOut()}
            className="rounded-xl p-2 text-neutral-dark/40 hover:text-error hover:bg-error/5 transition-colors"
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="rounded-xl border border-neutral-dark/10 bg-white p-3 text-center">
          <p className="text-xs text-neutral-dark/50 mb-1">Renter Score</p>
          <StarRating
            rating={(dp.renter_score as number) ?? (dp.renterScore as number) ?? 0}
            count={(dp.renter_review_count as number) ?? (dp.renterReviewCount as number) ?? 0}
            className="justify-center"
          />
        </div>
        <div className="rounded-xl border border-neutral-dark/10 bg-white p-3 text-center">
          <p className="text-xs text-neutral-dark/50 mb-1">Lender Score</p>
          <StarRating
            rating={(dp.lender_score as number) ?? (dp.lenderScore as number) ?? 0}
            count={(dp.lender_review_count as number) ?? (dp.lenderReviewCount as number) ?? 0}
            className="justify-center"
          />
        </div>
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-center">
          <p className="text-xs text-primary/60 mb-1">LeafPoints</p>
          <LeafPoints
            points={leafPoints}
            size="md"
            className="justify-center"
          />
          <p className={cn("text-xs font-semibold mt-1", tier.color)}>
            {tier.name}
          </p>
        </div>
      </div>

      {/* LeafPoints impact */}
      <div className="mb-6 rounded-xl bg-primary/5 border border-primary/10 p-4 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
          <Leaf size={20} className="text-primary fill-primary-light" />
        </div>
        <div>
          <p className="text-sm font-semibold text-primary">
            You&apos;ve prevented ~{Math.round(leafPoints * 0.5)} lbs
            of waste
          </p>
          <p className="text-xs text-primary/60">
            Every rental keeps items in use and out of landfills
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-neutral-dark/10 mb-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 py-3 text-sm font-medium border-b-2 transition-colors",
                activeTab === tab.value
                  ? "border-primary text-primary"
                  : "border-transparent text-neutral-dark/40 hover:text-neutral-dark/60"
              )}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 size={24} className="animate-spin text-primary" />
        </div>
      ) : (
        <>
          {activeTab === "listings" && (
            <div>
              {listings.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {listings.map((item: Record<string, unknown>) => {
                    // Map Supabase or mock format to ItemCard
                    const mapped = {
                      id: (item.id as string) ?? "",
                      lenderId: (item.lender_id as string) ?? (item.lenderId as string) ?? "",
                      title: (item.title as string) ?? "",
                      description: (item.description as string) ?? "",
                      category: (item.category as string) ?? "other",
                      condition: (item.condition as string) ?? "good",
                      images: (item.images as string[]) ?? [],
                      pricePerDay: (item.price_per_day as number) ?? (item.pricePerDay as number) ?? 0,
                      depositAmount: (item.deposit_amount as number) ?? (item.depositAmount as number) ?? 0,
                      location: { lat: 0, lng: 0, city: (item.city as string) ?? "" },
                      isAvailable: (item.is_available as boolean) ?? (item.isAvailable as boolean) ?? true,
                      createdAt: (item.created_at as string) ?? (item.createdAt as string) ?? "",
                    };
                    return (
                      <ItemCard key={mapped.id} item={mapped as any} />
                    );
                  })}
                </div>
              ) : (
                <div className="py-12 text-center">
                  <p className="text-neutral-dark/40">No listings yet.</p>
                  <Link href="/list">
                    <Button variant="accent" size="sm" className="mt-3">
                      List Your First Item
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          )}

          {activeTab === "rentals" && (
            <div className="space-y-3">
              {rentals.length > 0 ? (
                rentals.map((rental: Record<string, unknown>) => {
                  const item = (rental.item as Record<string, unknown>) ?? {};
                  const status = (rental.status as string) ?? "";
                  const totalPrice = (rental.total_price as number) ?? (rental.totalPrice as number) ?? 0;
                  const lpe = (rental.leaf_points_earned as number) ?? (rental.leafPointsEarned as number) ?? 0;

                  return (
                    <div
                      key={rental.id as string}
                      className="rounded-xl border border-neutral-dark/10 bg-white p-4"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-neutral-dark">
                            {(item.title as string) ?? "Item"}
                          </p>
                          <p className="text-sm text-neutral-dark/50">
                            {new Date(
                              (rental.start_date as string) ?? (rental.startDate as string) ?? ""
                            ).toLocaleDateString()}{" "}
                            —{" "}
                            {new Date(
                              (rental.end_date as string) ?? (rental.endDate as string) ?? ""
                            ).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <Badge
                            variant={
                              status === "active"
                                ? "success"
                                : status === "completed"
                                ? "default"
                                : "warning"
                            }
                          >
                            {status}
                          </Badge>
                          <p className="text-sm font-medium text-neutral-dark mt-1">
                            {formatPrice(totalPrice)}
                          </p>
                        </div>
                      </div>
                      {lpe > 0 && (
                        <div className="mt-2 flex items-center gap-1 text-xs text-primary">
                          <Leaf size={12} className="fill-primary-light" />
                          Earned {lpe} LeafPoints
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="py-12 text-center">
                  <p className="text-neutral-dark/40">No rentals yet.</p>
                  <Link href="/">
                    <Button variant="primary" size="sm" className="mt-3">
                      Browse Items
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          )}

          {activeTab === "reviews" && (
            <div className="space-y-3">
              {reviews.length > 0 ? (
                reviews.map((review: Record<string, unknown>) => {
                  const reviewer = (review.reviewer as Record<string, unknown>) ?? {};
                  return (
                    <div
                      key={review.id as string}
                      className="rounded-xl border border-neutral-dark/10 bg-white p-4"
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <Avatar
                          src={
                            (reviewer.avatar_url as string) ??
                            (reviewer.avatarUrl as string) ??
                            "https://api.dicebear.com/9.x/avataaars/svg?seed=default"
                          }
                          alt={(reviewer.name as string) ?? "Reviewer"}
                          size="sm"
                        />
                        <div>
                          <p className="text-sm font-medium text-neutral-dark">
                            {(reviewer.name as string) ?? "Reviewer"}
                          </p>
                          <div className="flex items-center gap-2">
                            <StarRating
                              rating={(review.rating as number) ?? 0}
                              size="sm"
                            />
                            <Badge>as {(review.type as string) ?? ""}</Badge>
                          </div>
                        </div>
                      </div>
                      <p className="text-sm text-neutral-dark/70">
                        {(review.comment as string) ?? ""}
                      </p>
                    </div>
                  );
                })
              ) : (
                <div className="py-12 text-center">
                  <p className="text-neutral-dark/40">No reviews yet.</p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
