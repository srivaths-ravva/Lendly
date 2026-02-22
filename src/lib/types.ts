// ===== Core Data Types =====

export type Category =
  | "tools"
  | "clothes"
  | "toys"
  | "games"
  | "electronics"
  | "sports"
  | "kitchen"
  | "outdoor"
  | "books"
  | "other";

export const CATEGORIES: { value: Category; label: string; emoji: string }[] = [
  { value: "tools", label: "Tools", emoji: "🔧" },
  { value: "clothes", label: "Clothes", emoji: "👕" },
  { value: "toys", label: "Toys", emoji: "🧸" },
  { value: "games", label: "Games", emoji: "🎮" },
  { value: "electronics", label: "Electronics", emoji: "📱" },
  { value: "sports", label: "Sports", emoji: "⚽" },
  { value: "kitchen", label: "Kitchen", emoji: "🍳" },
  { value: "outdoor", label: "Outdoor", emoji: "⛺" },
  { value: "books", label: "Books", emoji: "📚" },
  { value: "other", label: "Other", emoji: "📦" },
];

export type ItemCondition = "like_new" | "good" | "fair" | "worn";

export type RentalStatus =
  | "requested"
  | "approved"
  | "active"
  | "returned"
  | "completed"
  | "cancelled"
  | "disputed";

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  bio: string;
  location: {
    lat: number;
    lng: number;
    city: string;
  };
  renterScore: number;
  renterReviewCount: number;
  lenderScore: number;
  lenderReviewCount: number;
  leafPoints: number;
  createdAt: string;
}

export interface Item {
  id: string;
  lenderId: string;
  lender?: User;
  title: string;
  description: string;
  category: Category;
  condition: ItemCondition;
  images: string[];
  pricePerDay: number; // in cents
  depositAmount: number; // in cents
  location: {
    lat: number;
    lng: number;
    city: string;
  };
  isAvailable: boolean;
  createdAt: string;
  distance?: number; // calculated client-side in miles
}

export interface Rental {
  id: string;
  itemId: string;
  item?: Item;
  renterId: string;
  renter?: User;
  lenderId: string;
  lender?: User;
  status: RentalStatus;
  startDate: string;
  endDate: string;
  totalPrice: number; // in cents
  depositAmount: number; // in cents
  leafPointsEarned: number;
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  rentalId?: string;
  itemId: string;
  item?: Item;
  participants: string[];
  lastMessage?: Message;
  updatedAt: string;
}

export interface Review {
  id: string;
  rentalId: string;
  reviewerId: string;
  reviewer?: User;
  revieweeId: string;
  rating: number; // 1-5
  comment: string;
  type: "renter" | "lender"; // what role the reviewee played
  createdAt: string;
}
