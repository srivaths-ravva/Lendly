"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/supabase/auth-context";
import {
  getItemsByLender,
  getRentalsByUser,
  getReviewsForUser,
  updateRentalStatus,
  deleteItem,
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
  Trash2,
  RefreshCw,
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
  const [fetchError, setFetchError] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [rentalIdUpdating, setRentalIdUpdating] = useState<string | null>(null);
  const [removingListingId, setRemovingListingId] = useState<string | null>(null);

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

  const fetchProfileData = async () => {
    setLoading(true);
    setFetchError(false);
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
      setFetchError(true);
      setListings([]);
      setRentals([]);
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    fetchProfileData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  const userId = user?.id ?? "";
  const refetchRentals = async () => {
    if (!userId) return;
    try {
      const rentalsData = await getRentalsByUser(userId);
      setRentals(rentalsData ?? []);
    } catch {
      // keep existing state on error
    }
  };

  const refetchListings = async () => {
    if (!userId) return;
    try {
      const itemsData = await getItemsByLender(userId);
      setListings(itemsData ?? []);
    } catch {
      // keep existing state on error
    }
  };

  const handleRemoveListing = async (itemId: string) => {
    setRemovingListingId(itemId);
    try {
      await deleteItem(itemId);
      await refetchListings();
    } catch {
      setActionMessage("Could not remove listing. Try again.");
      setTimeout(() => setActionMessage(null), 3000);
    } finally {
      setRemovingListingId(null);
    }
  };

  // Derive rental groups (handle snake_case from DB)
  const incomingRequests = rentals.filter((r: Record<string, unknown>) => {
    const lid = (r.lender_id as string) ?? (r.lenderId as string);
    const status = (r.status as string) ?? "";
    return lid === userId && status === "requested";
  });
  const myRentalsAsRenter = rentals.filter((r: Record<string, unknown>) => {
    const rid = (r.renter_id as string) ?? (r.renterId as string);
    return rid === userId;
  });
  const otherAsLender = rentals.filter((r: Record<string, unknown>) => {
    const lid = (r.lender_id as string) ?? (r.lenderId as string);
    const status = (r.status as string) ?? "";
    return lid === userId && status !== "requested";
  });

  // Pending request count per item (lender + requested) for My Listings badges
  const pendingCountByItemId: Record<string, number> = {};
  rentals.forEach((r: Record<string, unknown>) => {
    const lid = (r.lender_id as string) ?? (r.lenderId as string);
    const status = (r.status as string) ?? "";
    const itemId = (r.item_id as string) ?? (r.itemId as string);
    if (lid === userId && status === "requested" && itemId) {
      pendingCountByItemId[itemId] = (pendingCountByItemId[itemId] ?? 0) + 1;
    }
  });

  const handleUpdateRentalStatus = async (rentalId: string, status: string) => {
    setRentalIdUpdating(rentalId);
    setActionMessage(null);
    try {
      await updateRentalStatus(rentalId, status);
      await refetchRentals();
      setActionMessage(status === "approved" ? "Request approved." : "Request declined.");
      setTimeout(() => setActionMessage(null), 3000);
    } catch {
      setActionMessage("Something went wrong. Please try again.");
      setTimeout(() => setActionMessage(null), 3000);
    } finally {
      setRentalIdUpdating(null);
    }
  };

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
      ) : fetchError ? (
        <div className="py-12 text-center">
          <p className="text-lg text-neutral-dark/40">
            Something went wrong loading your data.
          </p>
          <button
            onClick={fetchProfileData}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/20 transition-colors"
          >
            <RefreshCw size={16} />
            Tap to retry
          </button>
        </div>
      ) : (
        <>
          {activeTab === "listings" && (
            <div>
              {listings.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {listings.map((item: Record<string, unknown>) => {
                    const itemId = (item.id as string) ?? "";
                    const pendingCount = pendingCountByItemId[itemId] ?? 0;
                    const mapped = {
                      id: itemId,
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
                      <div key={mapped.id} className="relative space-y-2">
                        <div className="relative">
                          <ItemCard item={mapped as any} />
                          {pendingCount > 0 && (
                            <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
                              <Badge variant="warning" className="bg-amber-500/95 text-white border-0">
                                {pendingCount === 1 ? "1 request" : `${pendingCount} pending`}
                              </Badge>
                              <Button
                                variant="secondary"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setActiveTab("rentals");
                                }}
                              >
                                View requests
                              </Button>
                            </div>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full text-neutral-dark/60 hover:text-error hover:bg-error/5 text-xs"
                          disabled={removingListingId === mapped.id}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleRemoveListing(mapped.id);
                          }}
                        >
                          {removingListingId === mapped.id ? (
                            <Loader2 size={14} className="animate-spin mx-auto" />
                          ) : (
                            <>
                              <Trash2 size={14} />
                              Remove listing
                            </>
                          )}
                        </Button>
                      </div>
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
            <div className="space-y-4">
              {actionMessage && (
                <p className="text-sm font-medium text-primary bg-primary/10 rounded-lg px-3 py-2">
                  {actionMessage}
                </p>
              )}
              {rentals.length > 0 ? (
                <>
                  {incomingRequests.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-neutral-dark/70 mb-2">
                        Requests for your items
                      </h3>
                      <div className="space-y-3">
                        {incomingRequests.map((rental: Record<string, unknown>) => {
                          const item = (rental.item as Record<string, unknown>) ?? {};
                          const renter = (rental.renter as Record<string, unknown>) ?? {};
                          const status = (rental.status as string) ?? "";
                          const totalPrice = (rental.total_price as number) ?? (rental.totalPrice as number) ?? 0;
                          const rentalId = rental.id as string;
                          const isUpdating = rentalIdUpdating === rentalId;
                          return (
                            <div
                              key={rentalId}
                              className="rounded-xl border border-primary/20 bg-primary/5 p-4"
                            >
                              <div className="flex items-center gap-3 mb-2">
                                <Avatar
                                  src={(renter.avatar_url as string) ?? (renter.avatarUrl as string) ?? "https://api.dicebear.com/9.x/avataaars/svg?seed=default"}
                                  alt={(renter.name as string) ?? "Renter"}
                                  size="sm"
                                />
                                <p className="text-sm text-neutral-dark/70">
                                  <span className="font-medium text-neutral-dark">{(renter.name as string) ?? "Someone"}</span>
                                  {" "}wants to rent
                                </p>
                              </div>
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-semibold text-neutral-dark">
                                    {(item.title as string) ?? "Item"}
                                  </p>
                                  <p className="text-sm text-neutral-dark/50">
                                    {new Date((rental.start_date as string) ?? (rental.startDate as string) ?? "").toLocaleDateString()}
                                    {" — "}
                                    {new Date((rental.end_date as string) ?? (rental.endDate as string) ?? "").toLocaleDateString()}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <Badge variant="warning">{status}</Badge>
                                  <p className="text-sm font-medium text-neutral-dark mt-1">{formatPrice(totalPrice)}</p>
                                  <div className="flex gap-2 mt-2 justify-end">
                                    <Button
                                      variant="primary"
                                      size="sm"
                                      disabled={isUpdating}
                                      onClick={() => handleUpdateRentalStatus(rentalId, "approved")}
                                    >
                                      {isUpdating ? <Loader2 size={14} className="animate-spin" /> : "Approve"}
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      disabled={isUpdating}
                                      onClick={() => handleUpdateRentalStatus(rentalId, "cancelled")}
                                    >
                                      Decline
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  {myRentalsAsRenter.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-neutral-dark/70 mb-2">
                        Your rentals
                      </h3>
                      <div className="space-y-3">
                        {myRentalsAsRenter.map((rental: Record<string, unknown>) => {
                          const item = (rental.item as Record<string, unknown>) ?? {};
                          const lender = (rental.lender as Record<string, unknown>) ?? {};
                          const status = (rental.status as string) ?? "";
                          const totalPrice = (rental.total_price as number) ?? (rental.totalPrice as number) ?? 0;
                          const lpe = (rental.leaf_points_earned as number) ?? (rental.leafPointsEarned as number) ?? 0;
                          return (
                            <div
                              key={rental.id as string}
                              className="rounded-xl border border-neutral-dark/10 bg-white p-4"
                            >
                              <div className="flex items-center gap-3 mb-2">
                                <Avatar
                                  src={(lender.avatar_url as string) ?? (lender.avatarUrl as string) ?? "https://api.dicebear.com/9.x/avataaars/svg?seed=default"}
                                  alt={(lender.name as string) ?? "Lender"}
                                  size="sm"
                                />
                                <p className="text-sm text-neutral-dark/70">
                                  From <span className="font-medium text-neutral-dark">{(lender.name as string) ?? "Lender"}</span>
                                </p>
                              </div>
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-semibold text-neutral-dark">{(item.title as string) ?? "Item"}</p>
                                  <p className="text-sm text-neutral-dark/50">
                                    {new Date((rental.start_date as string) ?? (rental.startDate as string) ?? "").toLocaleDateString()}
                                    {" — "}
                                    {new Date((rental.end_date as string) ?? (rental.endDate as string) ?? "").toLocaleDateString()}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <Badge
                                    variant={status === "active" ? "success" : status === "completed" ? "default" : "warning"}
                                  >
                                    {status}
                                  </Badge>
                                  <p className="text-sm font-medium text-neutral-dark mt-1">{formatPrice(totalPrice)}</p>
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
                        })}
                      </div>
                    </div>
                  )}
                  {otherAsLender.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-neutral-dark/70 mb-2">
                        Lent out
                      </h3>
                      <div className="space-y-3">
                        {otherAsLender.map((rental: Record<string, unknown>) => {
                          const item = (rental.item as Record<string, unknown>) ?? {};
                          const renter = (rental.renter as Record<string, unknown>) ?? {};
                          const status = (rental.status as string) ?? "";
                          const totalPrice = (rental.total_price as number) ?? (rental.totalPrice as number) ?? 0;
                          const lpe = (rental.leaf_points_earned as number) ?? (rental.leafPointsEarned as number) ?? 0;
                          return (
                            <div
                              key={rental.id as string}
                              className="rounded-xl border border-neutral-dark/10 bg-white p-4"
                            >
                              <div className="flex items-center gap-3 mb-2">
                                <Avatar
                                  src={(renter.avatar_url as string) ?? (renter.avatarUrl as string) ?? "https://api.dicebear.com/9.x/avataaars/svg?seed=default"}
                                  alt={(renter.name as string) ?? "Renter"}
                                  size="sm"
                                />
                                <p className="text-sm text-neutral-dark/70">
                                  Rented by <span className="font-medium text-neutral-dark">{(renter.name as string) ?? "Renter"}</span>
                                </p>
                              </div>
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-semibold text-neutral-dark">{(item.title as string) ?? "Item"}</p>
                                  <p className="text-sm text-neutral-dark/50">
                                    {new Date((rental.start_date as string) ?? (rental.startDate as string) ?? "").toLocaleDateString()}
                                    {" — "}
                                    {new Date((rental.end_date as string) ?? (rental.endDate as string) ?? "").toLocaleDateString()}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <Badge
                                    variant={status === "active" ? "success" : status === "completed" ? "default" : "warning"}
                                  >
                                    {status}
                                  </Badge>
                                  <p className="text-sm font-medium text-neutral-dark mt-1">{formatPrice(totalPrice)}</p>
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
                        })}
                      </div>
                    </div>
                  )}
                </>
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
