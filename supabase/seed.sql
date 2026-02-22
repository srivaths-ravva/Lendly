-- =============================================
-- Lendly Seed Data for Demo
-- Run this AFTER schema.sql and AFTER creating test users via Supabase Auth
-- =============================================

-- NOTE: In a real setup, you'd create users through Supabase Auth first,
-- which auto-creates profiles via the trigger. This seed data is for
-- populating items after users exist.

-- Example: Insert items for demo (replace UUIDs with actual user IDs from auth)
-- You can find user IDs in Supabase Dashboard > Authentication > Users

-- For the hackathon demo, you can:
-- 1. Sign up a few test accounts
-- 2. Copy their UUIDs from the Supabase dashboard
-- 3. Run the queries below with the real UUIDs

-- TEMPLATE (replace 'USER_UUID_HERE' with actual user IDs):

/*
-- Update profiles with locations
UPDATE public.profiles SET
  bio = 'Love sharing my tools and garden equipment. Let''s reduce waste together!',
  location = ST_SetSRID(ST_MakePoint(-122.4194, 37.7749), 4326)::geography,
  city = 'San Francisco',
  leaf_points = 340
WHERE id = 'USER_UUID_1';

-- Insert sample items
INSERT INTO public.items (lender_id, title, description, category, condition, images, price_per_day, deposit_amount, location, city) VALUES
('USER_UUID_1', 'DeWalt Power Drill', '20V cordless drill with extra battery pack. Perfect for weekend projects.', 'tools', 'good', ARRAY['https://images.unsplash.com/photo-1504148455328-c376907d081c?w=600&h=400&fit=crop'], 800, 5000, ST_SetSRID(ST_MakePoint(-122.4094, 37.7849), 4326)::geography, 'San Francisco'),
('USER_UUID_1', 'Sony A7III Camera Kit', 'Full-frame mirrorless camera with 28-70mm lens.', 'electronics', 'like_new', ARRAY['https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=600&h=400&fit=crop'], 3500, 50000, ST_SetSRID(ST_MakePoint(-122.4094, 37.7849), 4326)::geography, 'San Francisco'),
('USER_UUID_2', '4-Person Camping Tent', 'REI Half Dome 4. Easy setup, waterproof.', 'outdoor', 'like_new', ARRAY['https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=600&h=400&fit=crop'], 1500, 10000, ST_SetSRID(ST_MakePoint(-122.4294, 37.7649), 4326)::geography, 'San Francisco'),
('USER_UUID_2', 'Stand-Up Paddleboard', 'Inflatable SUP with pump, paddle, and carrying bag.', 'sports', 'good', ARRAY['https://images.unsplash.com/photo-1526188717906-ab4a2f949f1a?w=600&h=400&fit=crop'], 2000, 15000, ST_SetSRID(ST_MakePoint(-122.4294, 37.7649), 4326)::geography, 'San Francisco'),
('USER_UUID_3', 'Nintendo Switch + Games', 'Switch with Mario Kart, Zelda, and Animal Crossing.', 'games', 'good', ARRAY['https://images.unsplash.com/photo-1578303512597-81e6cc155b3e?w=600&h=400&fit=crop'], 1200, 20000, ST_SetSRID(ST_MakePoint(-122.4394, 37.7549), 4326)::geography, 'San Francisco'),
('USER_UUID_3', 'Kids Balance Bike (Ages 3-5)', 'Strider Sport balance bike, great condition.', 'toys', 'good', ARRAY['https://images.unsplash.com/photo-1565538810643-b5bdb714032a?w=600&h=400&fit=crop'], 500, 3000, ST_SetSRID(ST_MakePoint(-122.4394, 37.7549), 4326)::geography, 'San Francisco'),
('USER_UUID_4', 'Emerald Cocktail Dress (Size M)', 'Floor-length emerald dress for galas and weddings.', 'clothes', 'like_new', ARRAY['https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=600&h=400&fit=crop'], 2500, 15000, ST_SetSRID(ST_MakePoint(-122.3994, 37.7899), 4326)::geography, 'San Francisco'),
('USER_UUID_4', 'KitchenAid Stand Mixer', '5-quart Artisan mixer in pistachio with attachments.', 'kitchen', 'like_new', ARRAY['https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?w=600&h=400&fit=crop'], 1000, 15000, ST_SetSRID(ST_MakePoint(-122.3994, 37.7899), 4326)::geography, 'San Francisco'),
('USER_UUID_1', 'Projector + Portable Screen', 'BenQ 1080p projector with 100" pull-up screen.', 'electronics', 'like_new', ARRAY['https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=600&h=400&fit=crop'], 2500, 20000, ST_SetSRID(ST_MakePoint(-122.4094, 37.7849), 4326)::geography, 'San Francisco'),
('USER_UUID_2', 'Circular Saw + Safety Gear', 'Makita circular saw with goggles and ear protection.', 'tools', 'fair', ARRAY['https://images.unsplash.com/photo-1572981779307-38b8cabb2407?w=600&h=400&fit=crop'], 1200, 8000, ST_SetSRID(ST_MakePoint(-122.4294, 37.7649), 4326)::geography, 'San Francisco'),
('USER_UUID_4', 'Vintage Polaroid Camera', 'Polaroid Now+ with 2 film packs (16 shots).', 'electronics', 'good', ARRAY['https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=600&h=400&fit=crop'], 800, 6000, ST_SetSRID(ST_MakePoint(-122.3994, 37.7899), 4326)::geography, 'San Francisco'),
('USER_UUID_3', 'LEGO Millennium Falcon Set', 'Complete 7,541-piece set, sorted in bags.', 'toys', 'like_new', ARRAY['https://images.unsplash.com/photo-1585366119957-e9730b6d0f60?w=600&h=400&fit=crop'], 1500, 25000, ST_SetSRID(ST_MakePoint(-122.4394, 37.7549), 4326)::geography, 'San Francisco');
*/

-- Quick verification query (run after seeding):
-- SELECT i.title, i.category, p.name as lender, ST_AsText(i.location) as location
-- FROM items i JOIN profiles p ON p.id = i.lender_id;
