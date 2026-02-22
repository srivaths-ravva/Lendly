"use client";

import { use, useState, useEffect } from "react";
import { getProfile, getItemsByLender, getReviewsForUser } from "@/lib/supabase/database";
import { Avatar } from "@/components/ui/avatar";
import { StarRating } from "@/components/ui/star-rating";
import { LeafPoints } from "@/components/ui/leaf-points";
import { ItemCard } from "@/components/item-card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ArrowLeft, Loader2, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [profileData, setProfileData] = useState<Record<string, unknown> | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [userListings, setUserListings] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [userReviews, setUserReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setFetchError(false);
    try {
      const [prof, items, revs] = await Promise.all([
        getProfile(id),
        getItemsByLender(id),
        getReviewsForUser(id),
      ]);
      setProfileData(prof);
      setUserListings(items ?? []);
      setUserReviews(revs ?? []);
    } catch {
      setFetchError(true);
      setProfileData(null);
      setUserListings([]);
      setUserReviews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 size={24} className="animate-spin text-primary" />
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <p className="text-lg text-neutral-dark/40">
            {fetchError ? "Something went wrong loading this profile." : "User not found."}
          </p>
          {fetchError ? (
            <button
              onClick={fetchData}
              className="mt-3 inline-flex items-center gap-2 rounded-xl bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/20 transition-colors"
            >
              <RefreshCw size={16} />
              Tap to retry
            </button>
          ) : (
            <Link href="/" className="mt-2 inline-block text-primary hover:underline text-sm">
              Back to home
            </Link>
          )}
        </div>
      </div>
    );
  }

  const dp = profileData;
  const leafPoints = (dp.leaf_points as number) ?? 0;
  const tier =
    leafPoints >= 500
      ? { name: "Evergreen", color: "text-primary" }
      : leafPoints >= 200
      ? { name: "Sapling", color: "text-primary-light" }
      : leafPoints >= 50
      ? { name: "Sprout", color: "text-success" }
      : { name: "Seedling", color: "text-accent" };

  return (
    <div className="px-4 py-4">
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1 text-sm text-neutral-dark/60 hover:text-neutral-dark transition-colors mb-4"
      >
        <ArrowLeft size={16} />
        Back
      </button>

      <div className="flex items-center gap-4 mb-6">
        <Avatar
          src={(dp.avatar_url as string) ?? "https://api.dicebear.com/9.x/avataaars/svg?seed=default"}
          alt={(dp.name as string) ?? "User"}
          size="xl"
        />
        <div>
          <h1 className="text-xl font-bold text-neutral-dark font-heading">
            {(dp.name as string) ?? "User"}
          </h1>
          <p className="text-sm text-neutral-dark/60 mt-0.5">
            {(dp.bio as string) ?? ""}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <LeafPoints points={leafPoints} size="sm" />
            <Badge variant="leaf" className={tier.color}>
              {tier.name}
            </Badge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="rounded-xl border border-neutral-dark/10 bg-white p-4 text-center">
          <p className="text-xs text-neutral-dark/50 mb-1">Renter Score</p>
          <StarRating
            rating={(dp.renter_score as number) ?? 0}
            count={(dp.renter_review_count as number) ?? 0}
            size="md"
            className="justify-center"
          />
        </div>
        <div className="rounded-xl border border-neutral-dark/10 bg-white p-4 text-center">
          <p className="text-xs text-neutral-dark/50 mb-1">Lender Score</p>
          <StarRating
            rating={(dp.lender_score as number) ?? 0}
            count={(dp.lender_review_count as number) ?? 0}
            size="md"
            className="justify-center"
          />
        </div>
      </div>

      <h2 className="text-lg font-bold text-neutral-dark font-heading mb-3">
        Listings
      </h2>
      {userListings.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mb-8">
          {userListings.map((item: Record<string, unknown>) => {
            const mapped = {
              id: (item.id as string) ?? "",
              lenderId: (item.lender_id as string) ?? "",
              title: (item.title as string) ?? "",
              description: (item.description as string) ?? "",
              category: (item.category as string) ?? "other",
              condition: (item.condition as string) ?? "good",
              images: (item.images as string[]) ?? [],
              pricePerDay: (item.price_per_day as number) ?? 0,
              depositAmount: (item.deposit_amount as number) ?? 0,
              location: { lat: 0, lng: 0, city: "" },
              isAvailable: true,
              createdAt: "",
            };
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            return <ItemCard key={mapped.id} item={mapped as any} />;
          })}
        </div>
      ) : (
        <p className="text-neutral-dark/40 text-sm mb-8">No listings yet.</p>
      )}

      {/* Reviews */}
      <h2 className="text-lg font-bold text-neutral-dark font-heading mb-3">
        Reviews
      </h2>
      {userReviews.length > 0 ? (
        <div className="space-y-3">
          {userReviews.map((review: Record<string, unknown>) => {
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
          })}
        </div>
      ) : (
        <p className="text-neutral-dark/40 text-sm">No reviews yet.</p>
      )}
    </div>
  );
}
