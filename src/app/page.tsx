"use client";

import { useState, useEffect } from "react";
import { ItemCard } from "@/components/item-card";
import { CategoryPills } from "@/components/category-pills";
import { useGeolocation } from "@/lib/hooks/use-geolocation";
import { getNearbyItems } from "@/lib/supabase/database";
import { Category, Item } from "@/lib/types";
import Image from "next/image";
import { MapPin, TrendingDown, Loader2, RefreshCw } from "lucide-react";

export default function HomePage() {
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [fetchError, setFetchError] = useState(false);
  const { location } = useGeolocation();

  const fetchItems = async () => {
    if (!hasLoaded) setLoading(true);
    setFetchError(false);
    try {
      const data = await getNearbyItems({
        lat: location.lat,
        lng: location.lng,
        category: selectedCategory,
      });

      const mapped: Item[] = (data ?? []).map((row: Record<string, unknown>) => ({
        id: row.id as string,
        lenderId: row.lender_id as string,
        lender: {
          id: row.lender_id as string,
          name: row.lender_name as string,
          email: "",
          avatarUrl: row.lender_avatar_url as string,
          bio: "",
          location: { lat: 0, lng: 0, city: "" },
          renterScore: 0,
          renterReviewCount: 0,
          lenderScore: row.lender_score as number,
          lenderReviewCount: row.lender_review_count as number,
          leafPoints: row.lender_leaf_points as number,
          createdAt: "",
        },
        title: row.title as string,
        description: row.description as string,
        category: row.category as Category,
        condition: row.condition as Item["condition"],
        images: row.images as string[],
        pricePerDay: row.price_per_day as number,
        depositAmount: row.deposit_amount as number,
        location: { lat: 0, lng: 0, city: row.city as string },
        isAvailable: row.is_available as boolean,
        createdAt: row.created_at as string,
        distance: row.distance_miles as number,
      }));
      setItems(mapped);
    } catch (err) {
      console.error("[Lendly] Home fetch error:", err);
      setFetchError(true);
      setItems([]);
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  };

  useEffect(() => {
    fetchItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.lat, location.lng, selectedCategory]);

  const cityName = location?.city ?? "your area";

  return (
    <div className="px-4 py-4">
      {/* Hero section */}
      <div className="mb-6">
        <div className="flex items-center gap-1.5 text-sm text-neutral-dark/60 mb-2">
          <MapPin size={14} />
          <span>Items near {cityName}</span>
        </div>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h1 className="text-3xl font-bold text-primary-dark leading-tight shrink-0">
            Borrow better.<br />
            <span className="text-primary-light">Waste less.</span>
          </h1>
          <Image
            src="/hero.png"
            alt=""
            width={400}
            height={400}
            className="h-auto w-[200px] sm:w-[240px] md:w-[280px] shrink-0 ml-auto"
          />
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-primary/5 px-3 py-2 text-sm text-primary">
          <TrendingDown size={16} />
          <span>
            <strong>2,340 lbs</strong> of waste prevented by our community
          </span>
        </div>
      </div>

      {/* Category filter */}
      <div className="mb-5">
        <CategoryPills
          selected={selectedCategory}
          onSelect={setSelectedCategory}
        />
      </div>

      {/* Items grid */}
      {loading || !hasLoaded ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={24} className="animate-spin text-primary" />
        </div>
      ) : fetchError ? (
        <div className="py-16 text-center">
          <p className="text-lg text-neutral-dark/40">
            Something went wrong loading items.
          </p>
          <button
            onClick={fetchItems}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/20 transition-colors"
          >
            <RefreshCw size={16} />
            Tap to retry
          </button>
        </div>
      ) : items.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="py-16 text-center">
          <p className="text-lg text-neutral-dark/40">
            No items available nearby yet.
          </p>
          <p className="mt-1 text-sm text-neutral-dark/30">
            Be the first to list an item!
          </p>
        </div>
      )}
    </div>
  );
}
