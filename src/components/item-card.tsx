"use client";

import { Item } from "@/lib/types";
import { formatDistance, formatPrice } from "@/lib/utils";
import { Avatar } from "./ui/avatar";
import { Badge } from "./ui/badge";
import { StarRating } from "./ui/star-rating";
import { MapPin, Leaf } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

interface ItemCardProps {
  item: Item;
}

export function ItemCard({ item }: ItemCardProps) {
  const leafPointsEarn = Math.ceil(item.pricePerDay / 100);

  return (
    <Link href={`/item/${item.id}`} className="group block">
      <div className="overflow-hidden rounded-2xl bg-white border border-neutral-dark/8 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
        {/* Image */}
        <div className="relative aspect-[4/3] overflow-hidden bg-secondary/30">
          <Image
            src={item.images[0]}
            alt={item.title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
          {/* LeafPoints badge */}
          <div className="absolute top-3 right-3">
            <Badge variant="leaf" className="bg-white/90 backdrop-blur-sm">
              <Leaf size={12} className="fill-primary-light text-primary" />
              Earn {leafPointsEarn} LP
            </Badge>
          </div>
        </div>

        {/* Content */}
        <div className="p-3.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-neutral-dark leading-snug line-clamp-1 group-hover:text-primary transition-colors">
              {item.title}
            </h3>
            <span className="shrink-0 font-bold text-primary whitespace-nowrap">
              {formatPrice(item.pricePerDay)}
              <span className="text-xs font-normal text-neutral-dark/50">/day</span>
            </span>
          </div>

          {/* Distance */}
          {item.distance !== undefined && (
            <div className="mt-1.5 flex items-center gap-1 text-xs text-neutral-dark/60">
              <MapPin size={12} />
              <span>{formatDistance(item.distance)}</span>
            </div>
          )}

          {/* Lender info */}
          {item.lender && (
            <div className="mt-2.5 flex items-center gap-2 pt-2.5 border-t border-neutral-dark/6">
              <Avatar
                src={item.lender.avatarUrl}
                alt={item.lender.name}
                size="sm"
              />
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm text-neutral-dark/70 truncate">
                  {item.lender.name}
                </span>
                <StarRating
                  rating={item.lender.lenderScore}
                  size="sm"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
