import { createClient } from "./client";

/**
 * Set to true once you've run supabase/schema.sql in your Supabase project.
 * Until then, all pages use mock data — no DB calls are made.
 */
const SUPABASE_DB_READY = true;

/** Timeout for any single DB operation (ms) */
const QUERY_TIMEOUT = 10000;

/** Wraps a promise with a timeout so it never hangs forever */
function withTimeout<T>(fn: () => Promise<T>, ms = QUERY_TIMEOUT): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Query timed out after ${ms}ms`)),
      ms
    );
    fn()
      .then((result) => {
        clearTimeout(timer);
        resolve(result);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function getSupabase() {
  if (!SUPABASE_DB_READY) {
    throw new Error("Supabase DB not ready — using mock data");
  }
  return createClient();
}

// ===== ITEMS =====

export function getNearbyItems(params: {
  lat: number;
  lng: number;
  maxDistanceMiles?: number;
  category?: string | null;
  searchQuery?: string | null;
  limit?: number;
  offset?: number;
}) {
  return withTimeout(async () => {
    const supabase = getSupabase();
    const { data, error } = await supabase.rpc("get_nearby_items", {
      user_lat: params.lat,
      user_lng: params.lng,
      max_distance_miles: params.maxDistanceMiles ?? 50,
      category_filter: params.category ?? null,
      search_query: params.searchQuery ?? null,
      items_limit: params.limit ?? 50,
      items_offset: params.offset ?? 0,
    });

    if (error) throw error;
    return data;
  });
}

export function getItemById(id: string) {
  return withTimeout(async () => {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("items")
      .select(
        `
        *,
        lender:profiles!lender_id(
          id, name, avatar_url, lender_score, lender_review_count, leaf_points
        )
      `
      )
      .eq("id", id)
      .single();

    if (error) throw error;
    return data;
  });
}

export function createItem(item: {
  lender_id: string;
  title: string;
  description: string;
  category: string;
  condition: string;
  images: string[];
  price_per_day: number;
  deposit_amount: number;
  lat: number;
  lng: number;
  city: string;
}) {
  return withTimeout(async () => {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("items")
      .insert({
        lender_id: item.lender_id,
        title: item.title,
        description: item.description,
        category: item.category,
        condition: item.condition,
        images: item.images,
        price_per_day: item.price_per_day,
        deposit_amount: item.deposit_amount,
        location: `POINT(${item.lng} ${item.lat})`,
        city: item.city,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  });
}

export function updateItem(
  id: string,
  updates: Partial<{
    title: string;
    description: string;
    category: string;
    condition: string;
    images: string[];
    price_per_day: number;
    deposit_amount: number;
    is_available: boolean;
  }>
) {
  return withTimeout(async () => {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("items")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return data;
  });
}

export function deleteItem(id: string) {
  return withTimeout(async () => {
    const supabase = getSupabase();
    const { error } = await supabase.from("items").delete().eq("id", id);
    if (error) throw error;
  });
}

export function getItemsByLender(lenderId: string) {
  return withTimeout(async () => {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("items")
      .select("*")
      .eq("lender_id", lenderId)
      .eq("is_available", true)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data;
  });
}

// ===== PROFILES =====

export function getProfile(id: string) {
  return withTimeout(async () => {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    return data;
  });
}

export function updateProfile(
  id: string,
  updates: Partial<{
    name: string;
    bio: string;
    avatar_url: string;
    city: string;
  }> & { lat?: number; lng?: number }
) {
  return withTimeout(async () => {
    const supabase = getSupabase();
    const { lat, lng, ...rest } = updates;
    const updateData: Record<string, unknown> = { ...rest };

    if (lat !== undefined && lng !== undefined) {
      updateData.location = `POINT(${lng} ${lat})`;
    }

    const { data, error } = await supabase
      .from("profiles")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return data;
  });
}

// ===== RENTALS =====

export function createRental(rental: {
  item_id: string;
  renter_id: string;
  lender_id: string;
  start_date: string;
  end_date: string;
  total_price: number;
  deposit_amount: number;
}) {
  return withTimeout(async () => {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("rentals")
      .insert(rental)
      .select()
      .single();

    if (error) throw error;
    return data;
  });
}

export function updateRentalStatus(id: string, status: string) {
  return withTimeout(async () => {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("rentals")
      .update({ status })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return data;
  });
}

export function getRentalsByUser(userId: string) {
  return withTimeout(async () => {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("rentals")
      .select(
        `
        *,
        item:items(id, title, images, price_per_day),
        renter:profiles!renter_id(id, name, avatar_url),
        lender:profiles!lender_id(id, name, avatar_url)
      `
      )
      .or(`renter_id.eq.${userId},lender_id.eq.${userId}`)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data;
  });
}

// ===== CONVERSATIONS =====

export function getConversations(userId: string) {
  return withTimeout(async () => {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("conversations")
      .select(
        `
        *,
        item:items(id, title, images, price_per_day),
        participant_1_profile:profiles!participant_1(id, name, avatar_url),
        participant_2_profile:profiles!participant_2(id, name, avatar_url)
      `
      )
      .or(`participant_1.eq.${userId},participant_2.eq.${userId}`)
      .order("updated_at", { ascending: false });

    if (error) throw error;
    return data;
  });
}

export function getOrCreateConversation(
  itemId: string,
  participant1: string,
  participant2: string
) {
  return withTimeout(async () => {
    const supabase = getSupabase();
    // Check for existing conversation
    const { data: existing } = await supabase
      .from("conversations")
      .select("*")
      .eq("item_id", itemId)
      .or(
        `and(participant_1.eq.${participant1},participant_2.eq.${participant2}),and(participant_1.eq.${participant2},participant_2.eq.${participant1})`
      )
      .maybeSingle();

    if (existing) return existing;

    // Create new
    const { data, error } = await supabase
      .from("conversations")
      .insert({
        item_id: itemId,
        participant_1: participant1,
        participant_2: participant2,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  });
}

export function getMessages(conversationId: string) {
  return withTimeout(async () => {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("messages")
      .select(
        `
        *,
        sender:profiles!sender_id(id, name, avatar_url)
      `
      )
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return data;
  });
}

export function sendMessage(message: {
  conversation_id: string;
  sender_id: string;
  text: string;
}) {
  return withTimeout(async () => {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("messages")
      .insert(message)
      .select()
      .single();

    if (error) throw error;

    // Update conversation timestamp
    await supabase
      .from("conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", message.conversation_id);

    return data;
  });
}

// ===== REVIEWS =====

export function createReview(review: {
  rental_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string;
  type: "renter" | "lender";
}) {
  return withTimeout(async () => {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("reviews")
      .insert(review)
      .select()
      .single();

    if (error) throw error;
    return data;
  });
}

export function getReviewsForUser(userId: string) {
  return withTimeout(async () => {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("reviews")
      .select(
        `
        *,
        reviewer:profiles!reviewer_id(id, name, avatar_url)
      `
      )
      .eq("reviewee_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data;
  });
}

// ===== IMAGE UPLOAD =====

export function uploadItemImage(
  userId: string,
  file: File
): Promise<string> {
  return withTimeout(async () => {
    const supabase = getSupabase();
    const fileExt = file.name.split(".").pop();
    const fileName = `${userId}/${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;

    const { error } = await supabase.storage
      .from("item-images")
      .upload(fileName, file);

    if (error) throw error;

    const {
      data: { publicUrl },
    } = supabase.storage.from("item-images").getPublicUrl(fileName);

    return publicUrl;
  });
}

// ===== REALTIME =====

export function subscribeToMessages(
  conversationId: string,
  callback: (message: Record<string, unknown>) => void
) {
  const supabase = getSupabase();
  return supabase
    .channel(`messages:${conversationId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload: { new: Record<string, unknown> }) => callback(payload.new)
    )
    .subscribe();
}
