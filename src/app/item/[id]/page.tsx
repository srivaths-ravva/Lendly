"use client";

import { use, useState, useEffect } from "react";
import { useAuth } from "@/lib/supabase/auth-context";
import { useGeolocation } from "@/lib/hooks/use-geolocation";
import { getItemById, createRental, getOrCreateConversation } from "@/lib/supabase/database";
import { formatPrice, formatDistance } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StarRating } from "@/components/ui/star-rating";
import { LeafPoints } from "@/components/ui/leaf-points";
import {
  ArrowLeft,
  MapPin,
  Shield,
  Calendar,
  Leaf,
  MessageCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Package,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CATEGORIES, Item } from "@/lib/types";

export default function ItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { location } = useGeolocation();
  const [showRentModal, setShowRentModal] = useState(false);
  const [rentDays, setRentDays] = useState(1);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [item, setItem] = useState<(Item & { distance?: number }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [renting, setRenting] = useState(false);

  useEffect(() => {
    async function fetchItem() {
      setLoading(true);
      try {
        const data = await getItemById(id);
        if (!data) throw new Error("Not found");

        const lenderData = data.lender as Record<string, unknown>;
        setItem({
          id: data.id,
          lenderId: data.lender_id,
          lender: lenderData
            ? {
                id: lenderData.id as string,
                name: lenderData.name as string,
                email: "",
                avatarUrl: lenderData.avatar_url as string,
                bio: "",
                location: { lat: 0, lng: 0, city: "" },
                renterScore: 0,
                renterReviewCount: 0,
                lenderScore: lenderData.lender_score as number,
                lenderReviewCount: lenderData.lender_review_count as number,
                leafPoints: lenderData.leaf_points as number,
                createdAt: "",
              }
            : undefined,
          title: data.title,
          description: data.description,
          category: data.category,
          condition: data.condition,
          images: data.images,
          pricePerDay: data.price_per_day,
          depositAmount: data.deposit_amount,
          location: { lat: 0, lng: 0, city: data.city },
          isAvailable: data.is_available,
          createdAt: data.created_at,
        });
      } catch {
        setItem(null);
      } finally {
        setLoading(false);
      }
    }

    fetchItem();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 size={24} className="animate-spin text-primary" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <p className="text-lg text-neutral-dark/40">Item not found.</p>
          <Link href="/" className="mt-2 text-primary hover:underline text-sm">
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  const categoryInfo = CATEGORIES.find((c) => c.value === item.category);
  const leafPointsEarn = Math.ceil((item.pricePerDay * rentDays) / 100);
  const totalPrice = item.pricePerDay * rentDays;

  const conditionLabels: Record<string, string> = {
    like_new: "Like New",
    good: "Good",
    fair: "Fair",
    worn: "Worn",
  };

  const handleRent = async () => {
    if (!user) {
      setShowRentModal(false);
      router.push("/login");
      return;
    }
    if (!item.lender) return;
    setRenting(true);
    try {
      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + rentDays);

      await createRental({
        item_id: item.id,
        renter_id: user.id,
        lender_id: item.lenderId,
        start_date: startDate.toISOString().split("T")[0],
        end_date: endDate.toISOString().split("T")[0],
        total_price: totalPrice,
        deposit_amount: item.depositAmount,
      });

      const conv = await getOrCreateConversation(
        item.id,
        user.id,
        item.lenderId
      );

      setShowRentModal(false);
      router.push(`/chat/${conv.id}`);
    } catch (err) {
      setShowRentModal(false);
      const message =
        err instanceof Error ? err.message : "Something went wrong";
      alert(`Failed to create rental: ${message}`);
    } finally {
      setRenting(false);
    }
  };

  const handleChat = async () => {
    if (!item.lender) return;

    if (!user) {
      router.push("/chat");
      return;
    }

    try {
      const conv = await getOrCreateConversation(
        item.id,
        user.id,
        item.lenderId
      );
      router.push(`/chat/${conv.id}`);
    } catch {
      router.push("/chat");
    }
  };

  return (
    <div className="pb-40">
      <div className="px-4 py-3">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1 text-sm text-neutral-dark/60 hover:text-neutral-dark transition-colors"
        >
          <ArrowLeft size={16} />
          Back
        </button>
      </div>

      <div className="px-4">
        <div className="relative mx-auto max-w-md aspect-[4/3] overflow-hidden rounded-2xl bg-secondary/30">
          <Image
            src={item.images[currentImageIndex]}
            alt={`${item.title} — photo ${currentImageIndex + 1}`}
            fill
            className="object-cover"
            priority
            sizes="(max-width: 448px) 100vw, 448px"
          />

          {item.images.length > 1 && (
            <>
              <button
                onClick={() =>
                  setCurrentImageIndex((prev) =>
                    prev === 0 ? item.images.length - 1 : prev - 1
                  )
                }
                className="absolute left-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/60 transition-colors"
                aria-label="Previous image"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                onClick={() =>
                  setCurrentImageIndex((prev) =>
                    prev === item.images.length - 1 ? 0 : prev + 1
                  )
                }
                className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/60 transition-colors"
                aria-label="Next image"
              >
                <ChevronRight size={18} />
              </button>

              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                {item.images.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentImageIndex(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === currentImageIndex
                        ? "w-4 bg-white"
                        : "w-1.5 bg-white/50 hover:bg-white/75"
                    }`}
                    aria-label={`Go to image ${idx + 1}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="px-4 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              {categoryInfo && (
                <Badge>
                  {categoryInfo.emoji} {categoryInfo.label}
                </Badge>
              )}
              <Badge variant="success">{conditionLabels[item.condition]}</Badge>
            </div>
            <h1 className="text-2xl font-bold text-neutral-dark font-heading">
              {item.title}
            </h1>
          </div>
          <div className="text-right shrink-0">
            <p className="text-2xl font-bold text-primary">
              {formatPrice(item.pricePerDay)}
            </p>
            <p className="text-xs text-neutral-dark/50">per day</p>
          </div>
        </div>

        {item.distance !== undefined && (
          <div className="mt-2 flex items-center gap-1 text-sm text-neutral-dark/60">
            <MapPin size={14} />
            <span>{formatDistance(item.distance)}</span>
          </div>
        )}

        <div className="mt-4 flex items-center gap-2 rounded-xl bg-primary/5 px-4 py-3">
          <Leaf size={20} className="fill-primary-light text-primary" />
          <div>
            <p className="text-sm font-semibold text-primary">
              Earn {leafPointsEarn} LeafPoints
            </p>
            <p className="text-xs text-primary/60">
              Both you and the lender earn points for reducing waste
            </p>
          </div>
        </div>

        <div className="mt-5">
          <h2 className="text-sm font-semibold text-neutral-dark mb-1">
            Description
          </h2>
          <p className="text-neutral-dark/70 leading-relaxed">
            {item.description}
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-xl border border-neutral-dark/10 px-4 py-3">
          <Shield size={18} className="text-primary shrink-0" />
          <div>
            <p className="text-sm font-medium text-neutral-dark">
              Security deposit: {formatPrice(item.depositAmount)}
            </p>
            <p className="text-xs text-neutral-dark/50">
              Fully refundable upon safe return of the item
            </p>
          </div>
        </div>

        {item.lender && (
          <Link
            href={`/profile/${item.lender.id}`}
            className="mt-5 flex items-center gap-3 rounded-xl border border-neutral-dark/10 p-4 hover:border-primary/20 transition-colors"
          >
            <Avatar
              src={item.lender.avatarUrl}
              alt={item.lender.name}
              size="lg"
            />
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-neutral-dark">
                {item.lender.name}
              </p>
              <div className="flex items-center gap-3 mt-1">
                <StarRating
                  rating={item.lender.lenderScore}
                  count={item.lender.lenderReviewCount}
                />
                <LeafPoints points={item.lender.leafPoints} size="sm" />
              </div>
            </div>
          </Link>
        )}
      </div>

      {user?.id === item.lenderId ? (
        <div className="fixed bottom-20 left-0 right-0 z-30 border-t border-neutral-dark/8 bg-white/95 backdrop-blur-md px-4 py-3">
          <div className="mx-auto flex max-w-5xl items-center justify-center gap-2 text-sm text-neutral-dark/50">
            <Package size={16} />
            <span>This is your listing</span>
          </div>
        </div>
      ) : (
        <div className="fixed bottom-20 left-0 right-0 z-30 border-t border-neutral-dark/8 bg-white/95 backdrop-blur-md px-4 py-3">
          <div className="mx-auto flex max-w-5xl items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-neutral-dark/15 px-3 py-2">
              <Calendar size={16} className="text-neutral-dark/50" />
              <select
                value={rentDays}
                onChange={(e) => setRentDays(Number(e.target.value))}
                className="bg-transparent text-sm font-medium text-neutral-dark focus:outline-none"
              >
                {[1, 2, 3, 5, 7, 14].map((d) => (
                  <option key={d} value={d}>
                    {d} day{d > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 text-right">
              <p className="text-xs text-neutral-dark/50">Total</p>
              <p className="text-lg font-bold text-primary">
                {formatPrice(totalPrice)}
              </p>
            </div>

            <Button
              variant="secondary"
              size="md"
              className="shrink-0"
              onClick={handleChat}
            >
              <MessageCircle size={18} />
            </Button>

            <Button
              variant="accent"
              size="lg"
              onClick={() => user ? setShowRentModal(true) : router.push("/login")}
              disabled={authLoading}
            >
              {authLoading ? "Loading..." : user ? "Rent Now" : "Sign in to Rent"}
            </Button>
          </div>
        </div>
      )}

      {showRentModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6">
            <h2 className="text-xl font-bold text-neutral-dark font-heading">
              Confirm Rental
            </h2>
            <div className="mt-4 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-neutral-dark/60">Item</span>
                <span className="font-medium">{item.title}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-neutral-dark/60">Duration</span>
                <span className="font-medium">
                  {rentDays} day{rentDays > 1 ? "s" : ""}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-neutral-dark/60">Rental cost</span>
                <span className="font-medium">{formatPrice(totalPrice)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-neutral-dark/60">Security deposit</span>
                <span className="font-medium">
                  {formatPrice(item.depositAmount)}
                </span>
              </div>
              <div className="border-t border-neutral-dark/10 pt-3 flex justify-between">
                <span className="font-semibold">Total charge</span>
                <span className="font-bold text-primary text-lg">
                  {formatPrice(totalPrice + item.depositAmount)}
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-primary/5 px-3 py-2 text-sm text-primary">
                <Leaf size={16} className="fill-primary-light" />
                You&apos;ll earn {leafPointsEarn} LeafPoints!
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <Button
                variant="ghost"
                className="flex-1"
                onClick={() => setShowRentModal(false)}
                disabled={renting}
              >
                Cancel
              </Button>
              <Button
                variant="accent"
                className="flex-1"
                onClick={handleRent}
                disabled={renting}
              >
                {renting ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  "Pay & Rent"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
