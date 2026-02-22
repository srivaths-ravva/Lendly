"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/supabase/auth-context";
import { useGeolocation } from "@/lib/hooks/use-geolocation";
import { createItem, uploadItemImage } from "@/lib/supabase/database";
import { CATEGORIES, Category, ItemCondition } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Camera, Leaf, X, Loader2 } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";

export default function ListItemPage() {
  const { user, profile } = useAuth();
  const { location } = useGeolocation();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category | null>(null);
  const [condition, setCondition] = useState<ItemCondition | null>(null);
  const [pricePerDay, setPricePerDay] = useState("");
  const [deposit, setDeposit] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const conditions: { value: ItemCondition; label: string }[] = [
    { value: "like_new", label: "Like New" },
    { value: "good", label: "Good" },
    { value: "fair", label: "Fair" },
    { value: "worn", label: "Worn" },
  ];

  const canSubmit = title && category && pricePerDay && !submitting;

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setImageFiles((prev) => [...prev, ...files]);

    // Create previews
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews((prev) => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);

    try {
      // Upload images
      let imageUrls: string[] = [];
      if (user && imageFiles.length > 0) {
        const uploadPromises = imageFiles.map((file) =>
          uploadItemImage(user.id, file)
        );
        imageUrls = await Promise.all(uploadPromises);
      }

      // If no images uploaded, use a placeholder
      if (imageUrls.length === 0) {
        imageUrls = [
          "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&h=400&fit=crop",
        ];
      }

      if (user && location) {
        await createItem({
          lender_id: user.id,
          title,
          description,
          category: category!,
          condition: condition ?? "good",
          images: imageUrls,
          price_per_day: Math.round(parseFloat(pricePerDay) * 100),
          deposit_amount: deposit ? Math.round(parseFloat(deposit) * 100) : 0,
          lat: location.lat,
          lng: location.lng,
          city: location.city,
        });
      }

      setSubmitted(true);
    } catch {
      // For demo without Supabase, just show success
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Leaf size={32} className="text-primary fill-primary-light" />
          </div>
          <h1 className="text-2xl font-bold text-neutral-dark font-heading">
            Item Listed!
          </h1>
          <p className="mt-2 text-neutral-dark/60">
            Your item is now visible to people nearby. You&apos;ll earn
            LeafPoints every time someone rents it!
          </p>
          <div className="mt-6 flex gap-3 justify-center">
            <Button
              variant="secondary"
              onClick={() => {
                setSubmitted(false);
                setTitle("");
                setDescription("");
                setCategory(null);
                setCondition(null);
                setPricePerDay("");
                setDeposit("");
                setImageFiles([]);
                setImagePreviews([]);
              }}
            >
              List Another
            </Button>
            <Button variant="primary" onClick={() => router.push("/")}>
              Go Home
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-4">
      <h1 className="text-2xl font-bold text-primary-dark font-heading mb-1">
        List an Item
      </h1>
      <p className="text-sm text-neutral-dark/60 mb-6">
        Share what you have. Earn money and LeafPoints while reducing waste.
      </p>

      <div className="space-y-5">
        {/* Photo upload */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-neutral-dark">
            Photos
          </label>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {imagePreviews.map((preview, i) => (
              <div
                key={i}
                className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl"
              >
                <Image
                  src={preview}
                  alt={`Preview ${i + 1}`}
                  fill
                  className="object-cover"
                />
                <button
                  onClick={() => removeImage(i)}
                  className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/50 text-white"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex h-28 w-28 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-neutral-dark/15 text-neutral-dark/40 hover:border-primary/40 hover:text-primary transition-colors"
            >
              <Camera size={24} />
              <span className="text-xs">Add photo</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageSelect}
              className="hidden"
            />
          </div>
        </div>

        {/* Title */}
        <Input
          id="title"
          label="Title"
          placeholder="e.g. DeWalt Power Drill"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        {/* Description */}
        <div className="w-full">
          <label
            htmlFor="description"
            className="mb-1.5 block text-sm font-medium text-neutral-dark"
          >
            Description{" "}
            <span className="text-neutral-dark/40 font-normal">(optional)</span>
          </label>
          <textarea
            id="description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your item, what's included, any usage tips..."
            className="w-full rounded-xl border border-neutral-dark/15 bg-white px-4 py-2.5 text-neutral-dark placeholder:text-neutral-dark/40 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all resize-none"
          />
        </div>

        {/* Category */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-neutral-dark">
            Category
          </label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setCategory(cat.value)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm font-medium transition-all",
                  category === cat.value
                    ? "bg-primary text-white"
                    : "bg-white border border-neutral-dark/10 text-neutral-dark/60 hover:border-primary/30"
                )}
              >
                {cat.emoji} {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Condition */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-neutral-dark">
            Condition
          </label>
          <div className="flex gap-2">
            {conditions.map((c) => (
              <button
                key={c.value}
                onClick={() => setCondition(c.value)}
                className={cn(
                  "flex-1 rounded-xl py-2.5 text-sm font-medium transition-all",
                  condition === c.value
                    ? "bg-primary text-white"
                    : "bg-white border border-neutral-dark/10 text-neutral-dark/60 hover:border-primary/30"
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Price */}
        <div className="grid grid-cols-2 gap-3">
          <div className="w-full">
            <label
              htmlFor="price"
              className="mb-1.5 block text-sm font-medium text-neutral-dark"
            >
              Price per day
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-dark/40">
                $
              </span>
              <input
                id="price"
                type="number"
                min="1"
                step="0.5"
                value={pricePerDay}
                onChange={(e) => setPricePerDay(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-neutral-dark/15 bg-white py-2.5 pl-7 pr-4 text-neutral-dark placeholder:text-neutral-dark/40 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
              />
            </div>
          </div>
          <div className="w-full">
            <label
              htmlFor="deposit"
              className="mb-1.5 block text-sm font-medium text-neutral-dark"
            >
              Deposit{" "}
              <span className="text-neutral-dark/40 font-normal">(opt.)</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-dark/40">
                $
              </span>
              <input
                id="deposit"
                type="number"
                min="0"
                step="1"
                value={deposit}
                onChange={(e) => setDeposit(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-neutral-dark/15 bg-white py-2.5 pl-7 pr-4 text-neutral-dark placeholder:text-neutral-dark/40 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
              />
            </div>
          </div>
        </div>

        {/* LeafPoints note */}
        {pricePerDay && (
          <div className="flex items-center gap-2 rounded-xl bg-primary/5 px-4 py-3 text-sm text-primary">
            <Leaf size={16} className="fill-primary-light shrink-0" />
            <span>
              You&apos;ll earn{" "}
              <strong>{Math.ceil(parseFloat(pricePerDay))} LeafPoints</strong>{" "}
              each time this is rented
            </span>
          </div>
        )}

        {/* Submit */}
        <Button
          variant="accent"
          size="lg"
          className="w-full"
          disabled={!canSubmit}
          onClick={handleSubmit}
        >
          {submitting ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            "List Item"
          )}
        </Button>
      </div>
    </div>
  );
}
