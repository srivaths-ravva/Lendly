"use client";

import { useState, useEffect } from "react";
import { ItemCard } from "@/components/item-card";
import { CategoryPills } from "@/components/category-pills";
import { useGeolocation } from "@/lib/hooks/use-geolocation";
import { getNearbyItems } from "@/lib/supabase/database";
import { Category, Item } from "@/lib/types";
import { Search, SlidersHorizontal, X, Loader2, RefreshCw } from "lucide-react";

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(false);
  const { location } = useGeolocation();

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchItems();
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, selectedCategory, maxPrice, location.lat, location.lng]);

  async function fetchItems() {
    setLoading(true);
    setFetchError(false);
    try {
      const data = await getNearbyItems({
        lat: location.lat,
        lng: location.lng,
        category: selectedCategory,
        searchQuery: query || null,
      });

      let mapped: Item[] = (data ?? []).map((row: Record<string, unknown>) => ({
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

      if (maxPrice !== null) {
        mapped = mapped.filter((item) => item.pricePerDay <= maxPrice * 100);
      }

      setItems(mapped);
    } catch {
      setFetchError(true);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="px-4 py-4">
      {/* Search bar */}
      <div className="mb-4 flex gap-2">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-dark/40"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for tools, clothes, games..."
            className="w-full rounded-xl border border-neutral-dark/15 bg-white py-3 pl-10 pr-10 text-neutral-dark placeholder:text-neutral-dark/40 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-dark/40 hover:text-neutral-dark"
            >
              <X size={16} />
            </button>
          )}
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center justify-center rounded-xl border px-3 transition-colors ${
            showFilters
              ? "border-primary bg-primary/5 text-primary"
              : "border-neutral-dark/15 text-neutral-dark/60 hover:border-primary/30"
          }`}
        >
          <SlidersHorizontal size={18} />
        </button>
      </div>

      {/* Filters panel */}
      {showFilters && (
        <div className="mb-4 rounded-xl border border-neutral-dark/10 bg-white p-4">
          <h3 className="text-sm font-semibold text-neutral-dark mb-3">
            Filters
          </h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-neutral-dark/60 mb-1 block">
                Max price per day
              </label>
              <div className="flex gap-2">
                {[5, 10, 20, 50].map((price) => (
                  <button
                    key={price}
                    onClick={() =>
                      setMaxPrice(maxPrice === price ? null : price)
                    }
                    className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                      maxPrice === price
                        ? "bg-primary text-white"
                        : "bg-neutral-dark/5 text-neutral-dark/60 hover:bg-neutral-dark/10"
                    }`}
                  >
                    ${price}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Category filter */}
      <div className="mb-5">
        <CategoryPills
          selected={selectedCategory}
          onSelect={setSelectedCategory}
        />
      </div>

      {/* Results count */}
      <p className="mb-3 text-sm text-neutral-dark/50">
        {loading ? "Searching..." : `${items.length} item${items.length !== 1 ? "s" : ""} found`}
        {query && ` for "${query}"`}
      </p>

      {/* Results grid */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={24} className="animate-spin text-primary" />
        </div>
      ) : fetchError ? (
        <div className="py-16 text-center">
          <p className="text-lg text-neutral-dark/40">
            Something went wrong loading results.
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
          <p className="text-lg text-neutral-dark/40">No items found.</p>
          <p className="mt-1 text-sm text-neutral-dark/30">
            Try different keywords or adjust your filters.
          </p>
        </div>
      )}
    </div>
  );
}
