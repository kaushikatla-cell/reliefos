-- ============================================================
-- ReliefOS — Seed Data
-- Reference date: 2026-03-28 09:00:00 UTC
-- Run AFTER schema.sql
-- ============================================================

-- ── Recipients ───────────────────────────────────────────────
INSERT INTO public.recipients (
  id, name, contact_name, contact_phone,
  address, location_lat, location_lng, neighborhood,
  household_size, has_children, has_elderly, has_medical_needs,
  dietary_restrictions, vulnerability_score, is_active, notes
) VALUES
(
  '11111111-1111-1111-1111-111111111111',
  'Johnson Family', 'Denise Johnson', '(415) 555-0191',
  '345 Turk Street, San Francisco, CA 94102',
  37.783500, -122.415800, 'Tenderloin',
  4, TRUE, FALSE, FALSE, ARRAY[]::TEXT[], 9.2, TRUE,
  'Single parent, 3 children under 10. Recently lost employment.'
),
(
  '22222222-2222-2222-2222-222222222222',
  'Martinez Family', 'Carlos Martinez', '(415) 555-0247',
  '1420 Mission Street, San Francisco, CA 94103',
  37.765000, -122.419000, 'Mission District',
  5, TRUE, FALSE, FALSE, ARRAY['gluten_free']::TEXT[], 8.5, TRUE,
  'Multi-generational family. One child celiac.'
),
(
  '33333333-3333-3333-3333-333333333333',
  'Chen Household', 'Wei Chen', '(415) 555-0312',
  '800 Sacramento Street, San Francisco, CA 94108',
  37.794000, -122.405000, 'Chinatown',
  3, FALSE, TRUE, TRUE, ARRAY['low_sodium','diabetic_friendly']::TEXT[], 6.0, TRUE,
  'Elderly couple + caregiver. Diabetes management diet.'
);

-- ── Donations (expires_at is computed by trigger) ────────────
INSERT INTO public.donations (
  id, category_id, item_name,
  quantity, unit, estimated_value_usd,
  perishability_days, received_at,
  pickup_address, pickup_lat, pickup_lng,
  status, quantity_allocated, notes
) VALUES
(
  'aaaaaaaa-0001-0001-0001-aaaaaaaaaaaa',
  (SELECT id FROM public.item_categories WHERE name = 'Fresh Produce'),
  'Organic Mixed Vegetables',
  40.00, 'lb', 60.00, 5, '2026-03-28 09:00:00+00',
  '450 Fell Street, San Francisco, CA 94102', 37.764900, -122.429400,
  'available', 0.00, 'Kale, chard, zucchini, bell peppers.'
),
(
  'aaaaaaaa-0002-0002-0002-aaaaaaaaaaaa',
  (SELECT id FROM public.item_categories WHERE name = 'Fresh Produce'),
  'Seasonal Fruit Mix',
  20.00, 'lb', 34.00, 5, '2026-03-28 09:00:00+00',
  '450 Fell Street, San Francisco, CA 94102', 37.764900, -122.429400,
  'available', 0.00, 'Apples, pears, bananas.'
),
(
  'aaaaaaaa-0003-0003-0003-aaaaaaaaaaaa',
  (SELECT id FROM public.item_categories WHERE name = 'Bread & Bakery'),
  'Sourdough Loaves',
  15.00, 'item', 75.00, 3, '2026-03-28 09:00:00+00',
  '399 Valencia Street, San Francisco, CA 94103', 37.766700, -122.421500,
  'available', 0.00, 'Day-old from Tartine Bakery surplus.'
),
(
  'aaaaaaaa-0004-0004-0004-aaaaaaaaaaaa',
  (SELECT id FROM public.item_categories WHERE name = 'Bread & Bakery'),
  'Whole Wheat Rolls',
  10.00, 'item', 30.00, 3, '2026-03-28 09:00:00+00',
  '399 Valencia Street, San Francisco, CA 94103', 37.766700, -122.421500,
  'available', 0.00, 'Packaged, still sealed.'
),
(
  'aaaaaaaa-0005-0005-0005-aaaaaaaaaaaa',
  (SELECT id FROM public.item_categories WHERE name = 'Canned Goods'),
  'Canned Black Beans',
  50.00, 'item', 75.00, 700, '2026-03-28 09:00:00+00',
  '1765 California Street, San Francisco, CA 94109', 37.784900, -122.409400,
  'available', 0.00, '15 oz cans, no dents. BPA-free.'
),
(
  'aaaaaaaa-0006-0006-0006-aaaaaaaaaaaa',
  (SELECT id FROM public.item_categories WHERE name = 'Canned Goods'),
  'Canned Diced Tomatoes',
  30.00, 'item', 45.00, 700, '2026-03-28 09:00:00+00',
  '1765 California Street, San Francisco, CA 94109', 37.784900, -122.409400,
  'available', 0.00, 'Same batch as d05.'
),
(
  'aaaaaaaa-0007-0007-0007-aaaaaaaaaaaa',
  (SELECT id FROM public.item_categories WHERE name = 'Dry Goods'),
  'Long-Grain Brown Rice',
  20.00, 'lb', 24.00, 300, '2026-03-28 09:00:00+00',
  '900 Pennsylvania Avenue, San Francisco, CA 94107', 37.774900, -122.419400,
  'available', 0.00, 'Pre-bagged in 5 lb bags.'
),
(
  'aaaaaaaa-0008-0008-0008-aaaaaaaaaaaa',
  (SELECT id FROM public.item_categories WHERE name = 'Dry Goods'),
  'Red Lentils',
  25.00, 'lb', 30.00, 300, '2026-03-28 09:00:00+00',
  '900 Pennsylvania Avenue, San Francisco, CA 94107', 37.774900, -122.419400,
  'available', 0.00, 'High-protein. Good for meat-free households.'
),
(
  'aaaaaaaa-0009-0009-0009-aaaaaaaaaaaa',
  (SELECT id FROM public.item_categories WHERE name = 'Prepared Meals'),
  'Hot Chicken & Rice Boxes',
  12.00, 'meal', 96.00, 1, '2026-03-28 09:00:00+00',
  '150 Golden Gate Avenue, San Francisco, CA 94102', 37.779900, -122.414400,
  'available', 0.00, 'Halal-certified. Must distribute TODAY.'
),
(
  'aaaaaaaa-0010-0010-0010-aaaaaaaaaaaa',
  (SELECT id FROM public.item_categories WHERE name = 'Dairy'),
  'Whole Milk (1-gallon jugs)',
  15.00, 'lb', 22.50, 10, '2026-03-28 09:00:00+00',
  '900 Pennsylvania Avenue, San Francisco, CA 94107', 37.774900, -122.419400,
  'available', 0.00, 'Keep refrigerated. 4 jugs.'
);

-- ── Demand Requests ──────────────────────────────────────────
INSERT INTO public.demand_requests (
  id, recipient_id, category_id,
  item_name, quantity_needed, unit,
  urgency, urgency_reason,
  status, quantity_fulfilled, needed_by, notes
) VALUES
(
  'bbbbbbbb-0001-0001-0001-bbbbbbbbbbbb',
  '11111111-1111-1111-1111-111111111111',
  (SELECT id FROM public.item_categories WHERE name = 'Fresh Produce'),
  'Fresh Vegetables', 25.00, 'lb',
  5, 'Three children have not had fresh produce in 5 days. Pediatric concern.',
  'open', 0.00, '2026-03-29 17:00:00+00',
  'Any fresh vegetables. Kids prefer no bitter greens.'
),
(
  'bbbbbbbb-0002-0002-0002-bbbbbbbbbbbb',
  '11111111-1111-1111-1111-111111111111',
  (SELECT id FROM public.item_categories WHERE name = 'Bread & Bakery'),
  'Bread or Rolls', 10.00, 'item',
  5, 'No bread in household. Primary carb source for children.',
  'open', 0.00, '2026-03-29 17:00:00+00',
  'Any bread. No nut-containing products.'
),
(
  'bbbbbbbb-0003-0003-0003-bbbbbbbbbbbb',
  '11111111-1111-1111-1111-111111111111',
  (SELECT id FROM public.item_categories WHERE name = 'Canned Goods'),
  'Canned Beans or Protein', 30.00, 'item',
  4, 'Pantry nearly empty. Need shelf-stable protein.',
  'open', 0.00, '2026-03-31 17:00:00+00',
  'Beans, lentils, or canned fish.'
),
(
  'bbbbbbbb-0004-0004-0004-bbbbbbbbbbbb',
  '22222222-2222-2222-2222-222222222222',
  (SELECT id FROM public.item_categories WHERE name = 'Fresh Produce'),
  'Fresh Fruits or Vegetables', 20.00, 'lb',
  4, 'Children need fresh food. Last produce was 1 week ago.',
  'open', 0.00, '2026-03-30 17:00:00+00',
  'Gluten-free household. Produce naturally safe.'
),
(
  'bbbbbbbb-0005-0005-0005-bbbbbbbbbbbb',
  '22222222-2222-2222-2222-222222222222',
  (SELECT id FROM public.item_categories WHERE name = 'Dry Goods'),
  'Rice or Dry Grains', 15.00, 'lb',
  3, 'Weekly staple running low.',
  'open', 0.00, '2026-04-02 17:00:00+00',
  'Rice preferred. Must be gluten-free if labeled.'
),
(
  'bbbbbbbb-0006-0006-0006-bbbbbbbbbbbb',
  '22222222-2222-2222-2222-222222222222',
  (SELECT id FROM public.item_categories WHERE name = 'Canned Goods'),
  'Canned Vegetables or Beans', 40.00, 'item',
  3, 'Stocking pantry for 2-week supply.',
  'open', 0.00, '2026-04-02 17:00:00+00',
  'Low-sodium preferred. No shellfish.'
),
(
  'bbbbbbbb-0007-0007-0007-bbbbbbbbbbbb',
  '33333333-3333-3333-3333-333333333333',
  (SELECT id FROM public.item_categories WHERE name = 'Dairy'),
  'Milk', 10.00, 'lb',
  2, 'Elderly residents benefit from calcium. Routine supplement.',
  'open', 0.00, '2026-04-04 17:00:00+00',
  'Whole milk preferred.'
),
(
  'bbbbbbbb-0008-0008-0008-bbbbbbbbbbbb',
  '33333333-3333-3333-3333-333333333333',
  (SELECT id FROM public.item_categories WHERE name = 'Bread & Bakery'),
  'Bread (Soft Loaf)', 5.00, 'item',
  2, 'Elderly residents prefer soft bread.',
  'open', 0.00, '2026-04-04 17:00:00+00',
  'Soft sandwich bread preferred. Sourdough also fine.'
);

-- ── Quick verification ────────────────────────────────────────
SELECT name, household_size, vulnerability_score FROM public.recipients ORDER BY vulnerability_score DESC;
SELECT item_name, quantity, expires_at::DATE, status FROM public.donations ORDER BY expires_at;
SELECT dr.item_name, dr.quantity_needed, dr.urgency, r.name AS recipient
FROM public.demand_requests dr
JOIN public.recipients r ON r.id = dr.recipient_id
ORDER BY dr.urgency DESC;
