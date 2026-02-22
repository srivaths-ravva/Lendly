-- =============================================
-- Lendly Database Schema
-- Run this in Supabase SQL Editor
-- =============================================

-- Enable PostGIS for distance calculations
create extension if not exists postgis;

-- ===== PROFILES =====
-- Extends Supabase auth.users
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  email text not null,
  avatar_url text default '',
  bio text default '',
  location geography(point, 4326),
  city text default '',
  renter_score numeric(2,1) default 0,
  renter_review_count int default 0,
  lender_score numeric(2,1) default 0,
  lender_review_count int default 0,
  leaf_points int default 0,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Public profiles are viewable by everyone"
  on public.profiles for select using (true);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, email, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    coalesce(
      new.raw_user_meta_data->>'avatar_url',
      'https://api.dicebear.com/9.x/avataaars/svg?seed=' || new.id
    )
  );
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ===== ITEMS =====
create table public.items (
  id uuid default gen_random_uuid() primary key,
  lender_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  description text default '',
  category text not null check (category in (
    'tools', 'clothes', 'toys', 'games', 'electronics',
    'sports', 'kitchen', 'outdoor', 'books', 'other'
  )),
  condition text not null default 'good' check (condition in (
    'like_new', 'good', 'fair', 'worn'
  )),
  images text[] default '{}',
  price_per_day int not null, -- in cents
  deposit_amount int default 0, -- in cents
  location geography(point, 4326),
  city text default '',
  is_available boolean default true,
  created_at timestamptz default now()
);

alter table public.items enable row level security;

create policy "Items are viewable by everyone"
  on public.items for select using (true);

create policy "Users can insert own items"
  on public.items for insert with check (auth.uid() = lender_id);

create policy "Users can update own items"
  on public.items for update using (auth.uid() = lender_id);

create policy "Users can delete own items"
  on public.items for delete using (auth.uid() = lender_id);

-- Index for location queries
create index items_location_idx on public.items using gist (location);
create index items_category_idx on public.items (category);
create index items_lender_id_idx on public.items (lender_id);

-- ===== RENTALS =====
create table public.rentals (
  id uuid default gen_random_uuid() primary key,
  item_id uuid references public.items(id) on delete cascade not null,
  renter_id uuid references public.profiles(id) on delete cascade not null,
  lender_id uuid references public.profiles(id) on delete cascade not null,
  status text not null default 'requested' check (status in (
    'requested', 'approved', 'active', 'returned', 'completed', 'cancelled', 'disputed'
  )),
  start_date date not null,
  end_date date not null,
  total_price int not null, -- in cents
  deposit_amount int default 0, -- in cents
  leaf_points_earned int default 0,
  created_at timestamptz default now()
);

alter table public.rentals enable row level security;

create policy "Renters and lenders can view their rentals"
  on public.rentals for select
  using (auth.uid() = renter_id or auth.uid() = lender_id);

create policy "Authenticated users can create rentals"
  on public.rentals for insert
  with check (auth.uid() = renter_id);

create policy "Involved users can update rentals"
  on public.rentals for update
  using (auth.uid() = renter_id or auth.uid() = lender_id);

create index rentals_renter_id_idx on public.rentals (renter_id);
create index rentals_lender_id_idx on public.rentals (lender_id);
create index rentals_item_id_idx on public.rentals (item_id);

-- ===== CONVERSATIONS =====
create table public.conversations (
  id uuid default gen_random_uuid() primary key,
  item_id uuid references public.items(id) on delete cascade not null,
  rental_id uuid references public.rentals(id) on delete set null,
  participant_1 uuid references public.profiles(id) on delete cascade not null,
  participant_2 uuid references public.profiles(id) on delete cascade not null,
  updated_at timestamptz default now()
);

alter table public.conversations enable row level security;

create policy "Participants can view their conversations"
  on public.conversations for select
  using (auth.uid() = participant_1 or auth.uid() = participant_2);

create policy "Authenticated users can create conversations"
  on public.conversations for insert
  with check (auth.uid() = participant_1 or auth.uid() = participant_2);

create policy "Participants can update conversations"
  on public.conversations for update
  using (auth.uid() = participant_1 or auth.uid() = participant_2);

create index conversations_p1_idx on public.conversations (participant_1);
create index conversations_p2_idx on public.conversations (participant_2);

-- ===== MESSAGES =====
create table public.messages (
  id uuid default gen_random_uuid() primary key,
  conversation_id uuid references public.conversations(id) on delete cascade not null,
  sender_id uuid references public.profiles(id) on delete cascade not null,
  text text not null,
  created_at timestamptz default now()
);

alter table public.messages enable row level security;

create policy "Conversation participants can view messages"
  on public.messages for select
  using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
      and (c.participant_1 = auth.uid() or c.participant_2 = auth.uid())
    )
  );

create policy "Conversation participants can send messages"
  on public.messages for insert
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
      and (c.participant_1 = auth.uid() or c.participant_2 = auth.uid())
    )
  );

create index messages_conversation_id_idx on public.messages (conversation_id);

-- Enable realtime for messages
alter publication supabase_realtime add table public.messages;

-- ===== REVIEWS =====
create table public.reviews (
  id uuid default gen_random_uuid() primary key,
  rental_id uuid references public.rentals(id) on delete cascade not null,
  reviewer_id uuid references public.profiles(id) on delete cascade not null,
  reviewee_id uuid references public.profiles(id) on delete cascade not null,
  rating int not null check (rating >= 1 and rating <= 5),
  comment text default '',
  type text not null check (type in ('renter', 'lender')), -- role of the reviewee
  created_at timestamptz default now(),
  unique(rental_id, reviewer_id) -- one review per person per rental
);

alter table public.reviews enable row level security;

create policy "Reviews are viewable by everyone"
  on public.reviews for select using (true);

create policy "Authenticated users can create reviews"
  on public.reviews for insert
  with check (auth.uid() = reviewer_id);

create index reviews_reviewee_id_idx on public.reviews (reviewee_id);
create index reviews_rental_id_idx on public.reviews (rental_id);

-- ===== FUNCTIONS =====

-- Function to get nearby items with distance
create or replace function get_nearby_items(
  user_lat double precision,
  user_lng double precision,
  max_distance_miles double precision default 50,
  category_filter text default null,
  search_query text default null,
  items_limit int default 50,
  items_offset int default 0
)
returns table (
  id uuid,
  lender_id uuid,
  title text,
  description text,
  category text,
  condition text,
  images text[],
  price_per_day int,
  deposit_amount int,
  city text,
  is_available boolean,
  created_at timestamptz,
  distance_miles double precision,
  lender_name text,
  lender_avatar_url text,
  lender_score numeric,
  lender_review_count int,
  lender_leaf_points int
)
language sql stable
as $$
  select
    i.id,
    i.lender_id,
    i.title,
    i.description,
    i.category,
    i.condition,
    i.images,
    i.price_per_day,
    i.deposit_amount,
    i.city,
    i.is_available,
    i.created_at,
    ST_Distance(
      i.location,
      ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography
    ) / 1609.34 as distance_miles,
    p.name as lender_name,
    p.avatar_url as lender_avatar_url,
    p.lender_score,
    p.lender_review_count,
    p.leaf_points as lender_leaf_points
  from public.items i
  join public.profiles p on p.id = i.lender_id
  where i.is_available = true
    and (category_filter is null or i.category = category_filter)
    and (search_query is null or (
      i.title ilike '%' || search_query || '%'
      or i.description ilike '%' || search_query || '%'
      or i.category ilike '%' || search_query || '%'
    ))
    and ST_DWithin(
      i.location,
      ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography,
      max_distance_miles * 1609.34
    )
  order by distance_miles asc
  limit items_limit
  offset items_offset;
$$;

-- Function to update user scores after a new review
create or replace function update_user_scores()
returns trigger as $$
declare
  avg_rating numeric;
  review_count int;
begin
  -- Calculate new average and count
  select avg(rating), count(*)
  into avg_rating, review_count
  from public.reviews
  where reviewee_id = new.reviewee_id
    and type = new.type;

  -- Update the appropriate score
  if new.type = 'renter' then
    update public.profiles
    set renter_score = round(avg_rating, 1),
        renter_review_count = review_count
    where id = new.reviewee_id;
  else
    update public.profiles
    set lender_score = round(avg_rating, 1),
        lender_review_count = review_count
    where id = new.reviewee_id;
  end if;

  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_review_created
  after insert on public.reviews
  for each row execute procedure update_user_scores();

-- Function to award LeafPoints when lender approves a rental
create or replace function award_leaf_points()
returns trigger as $$
declare
  points_to_award int;
begin
  -- Only trigger when status changes to 'approved'
  if new.status = 'approved' and old.status != 'approved' then
    -- Points = total_price / 100 (1 point per dollar)
    points_to_award := greatest(new.total_price / 100, 1);

    -- Update the rental record
    new.leaf_points_earned := points_to_award;

    -- Award points to both renter and lender
    update public.profiles
    set leaf_points = leaf_points + points_to_award
    where id = new.renter_id;

    update public.profiles
    set leaf_points = leaf_points + points_to_award
    where id = new.lender_id;

    -- Hide item from browse and lender's My Listings (only visible in My Rentals)
    update public.items
    set is_available = false
    where id = new.item_id;
  end if;

  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_rental_completed
  before update on public.rentals
  for each row execute procedure award_leaf_points();

-- ===== STORAGE =====
-- Create bucket for item images
insert into storage.buckets (id, name, public)
values ('item-images', 'item-images', true)
on conflict do nothing;

-- Allow authenticated users to upload images
create policy "Authenticated users can upload item images"
  on storage.objects for insert
  with check (
    bucket_id = 'item-images'
    and auth.role() = 'authenticated'
  );

-- Allow public access to view images
create policy "Anyone can view item images"
  on storage.objects for select
  using (bucket_id = 'item-images');

-- Allow users to delete their own images
create policy "Users can delete own item images"
  on storage.objects for delete
  using (
    bucket_id = 'item-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
