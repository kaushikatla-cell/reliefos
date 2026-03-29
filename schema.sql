-- ============================================================
-- ReliefOS — Supabase Schema
-- Run in Supabase SQL Editor BEFORE seed.sql
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Profiles ─────────────────────────────────────────────────
CREATE TABLE public.profiles (
  id           UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name    TEXT NOT NULL,
  role         TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('admin','staff','volunteer')),
  organization TEXT,
  avatar_url   TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ── Donors ───────────────────────────────────────────────────
CREATE TABLE public.donors (
  id                   UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name                 TEXT NOT NULL,
  contact_email        TEXT,
  contact_phone        TEXT,
  address              TEXT,
  location_lat         DECIMAL(9,6),
  location_lng         DECIMAL(9,6),
  donor_type           TEXT DEFAULT 'individual' CHECK (donor_type IN ('individual','business','organization')),
  total_donations_count INT DEFAULT 0,
  created_at           TIMESTAMPTZ DEFAULT NOW()
);

-- ── Item Categories ──────────────────────────────────────────
CREATE TABLE public.item_categories (
  id                       UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name                     TEXT NOT NULL UNIQUE,
  unit                     TEXT NOT NULL DEFAULT 'unit',
  default_perishability_days INT DEFAULT 365,
  icon                     TEXT DEFAULT '📦',
  created_at               TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO public.item_categories (name, unit, default_perishability_days, icon) VALUES
  ('Fresh Produce',   'lb',   7,    '🥦'),
  ('Dairy',           'lb',   14,   '🥛'),
  ('Meat & Protein',  'lb',   5,    '🥩'),
  ('Canned Goods',    'item', 730,  '🥫'),
  ('Dry Goods',       'lb',   365,  '🌾'),
  ('Bread & Bakery',  'item', 5,    '🍞'),
  ('Hygiene Products','item', 730,  '🧼'),
  ('Clothing',        'item', 3650, '👕'),
  ('Baby Supplies',   'item', 365,  '👶'),
  ('Household Items', 'item', 3650, '🏠'),
  ('Prepared Meals',  'meal', 2,    '🍽️'),
  ('Beverages',       'item', 365,  '💧');

-- ── Donations ────────────────────────────────────────────────
CREATE TABLE public.donations (
  id                  UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  donor_id            UUID REFERENCES public.donors(id) ON DELETE SET NULL,
  category_id         UUID REFERENCES public.item_categories(id),
  item_name           TEXT NOT NULL,
  quantity            DECIMAL(10,2) NOT NULL CHECK (quantity > 0),
  unit                TEXT NOT NULL,
  estimated_value_usd DECIMAL(10,2) DEFAULT 0,
  perishability_days  INT NOT NULL DEFAULT 365,
  received_at         TIMESTAMPTZ DEFAULT NOW(),
  expires_at          TIMESTAMPTZ,
  pickup_address      TEXT,
  pickup_lat          DECIMAL(9,6),
  pickup_lng          DECIMAL(9,6),
  status              TEXT DEFAULT 'available' CHECK (status IN (
                        'available','partially_allocated','fully_allocated',
                        'distributed','expired','wasted')),
  quantity_allocated  DECIMAL(10,2) DEFAULT 0,
  quantity_remaining  DECIMAL(10,2) GENERATED ALWAYS AS (quantity - quantity_allocated) STORED,
  notes               TEXT,
  created_by          UUID REFERENCES public.profiles(id),
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION compute_expires_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.expires_at := NEW.received_at + (NEW.perishability_days || ' days')::INTERVAL;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_expires_at
BEFORE INSERT OR UPDATE ON public.donations
FOR EACH ROW EXECUTE FUNCTION compute_expires_at();

-- ── Recipients ───────────────────────────────────────────────
CREATE TABLE public.recipients (
  id                  UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name                TEXT NOT NULL,
  contact_name        TEXT,
  contact_phone       TEXT,
  address             TEXT NOT NULL,
  location_lat        DECIMAL(9,6),
  location_lng        DECIMAL(9,6),
  neighborhood        TEXT,
  household_size      INT DEFAULT 1 CHECK (household_size > 0),
  has_children        BOOLEAN DEFAULT FALSE,
  has_elderly         BOOLEAN DEFAULT FALSE,
  has_medical_needs   BOOLEAN DEFAULT FALSE,
  dietary_restrictions TEXT[],
  vulnerability_score DECIMAL(3,1) DEFAULT 5.0,
  registered_at       TIMESTAMPTZ DEFAULT NOW(),
  last_served_at      TIMESTAMPTZ,
  total_distributions INT DEFAULT 0,
  is_active           BOOLEAN DEFAULT TRUE,
  notes               TEXT,
  created_by          UUID REFERENCES public.profiles(id)
);

-- ── Demand Requests ──────────────────────────────────────────
CREATE TABLE public.demand_requests (
  id                UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  recipient_id      UUID NOT NULL REFERENCES public.recipients(id) ON DELETE CASCADE,
  category_id       UUID REFERENCES public.item_categories(id),
  item_name         TEXT NOT NULL,
  quantity_needed   DECIMAL(10,2) NOT NULL CHECK (quantity_needed > 0),
  unit              TEXT NOT NULL,
  urgency           INT NOT NULL DEFAULT 3 CHECK (urgency BETWEEN 1 AND 5),
  urgency_reason    TEXT,
  status            TEXT DEFAULT 'open' CHECK (status IN (
                      'open','partially_fulfilled','fulfilled','cancelled')),
  quantity_fulfilled DECIMAL(10,2) DEFAULT 0,
  quantity_remaining DECIMAL(10,2) GENERATED ALWAYS AS (quantity_needed - quantity_fulfilled) STORED,
  requested_at      TIMESTAMPTZ DEFAULT NOW(),
  needed_by         TIMESTAMPTZ,
  fulfilled_at      TIMESTAMPTZ,
  notes             TEXT,
  created_by        UUID REFERENCES public.profiles(id)
);

-- ── Distribution Events ──────────────────────────────────────
CREATE TABLE public.distribution_events (
  id                       UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name                     TEXT NOT NULL,
  total_items_distributed  DECIMAL(10,2) DEFAULT 0,
  total_allocations        INT DEFAULT 0,
  unique_recipients_served INT DEFAULT 0,
  estimated_people_served  INT DEFAULT 0,
  estimated_value_usd      DECIMAL(10,2) DEFAULT 0,
  waste_prevented_lbs      DECIMAL(10,2) DEFAULT 0,
  efficiency_score         DECIMAL(5,2) DEFAULT 0,
  status                   TEXT DEFAULT 'draft' CHECK (status IN ('draft','running','completed','cancelled')),
  run_at                   TIMESTAMPTZ,
  completed_at             TIMESTAMPTZ,
  algorithm_version        TEXT DEFAULT 'v2.0',
  notes                    TEXT,
  created_by               UUID REFERENCES public.profiles(id),
  created_at               TIMESTAMPTZ DEFAULT NOW()
);

-- ── Allocations ──────────────────────────────────────────────
CREATE TABLE public.allocations (
  id                    UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  distribution_event_id UUID NOT NULL REFERENCES public.distribution_events(id) ON DELETE CASCADE,
  donation_id           UUID NOT NULL REFERENCES public.donations(id),
  demand_request_id     UUID NOT NULL REFERENCES public.demand_requests(id),
  allocated_quantity    DECIMAL(10,2) NOT NULL CHECK (allocated_quantity > 0),
  unit                  TEXT NOT NULL,
  score_total           DECIMAL(5,3),
  score_urgency         DECIMAL(5,3),
  score_perishability   DECIMAL(5,3),
  score_distance        DECIMAL(5,3),
  score_demand_gap      DECIMAL(5,3),
  score_vulnerability   DECIMAL(5,3),
  estimated_distance_km DECIMAL(10,2),
  delivery_status       TEXT DEFAULT 'pending' CHECK (delivery_status IN ('pending','in_transit','delivered','failed')),
  delivered_at          TIMESTAMPTZ,
  created_at            TIMESTAMPTZ DEFAULT NOW()
);

-- ── Impact Snapshots ─────────────────────────────────────────
CREATE TABLE public.impact_snapshots (
  id                          UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  snapshot_date               DATE NOT NULL UNIQUE,
  total_donations_received    INT DEFAULT 0,
  total_items_distributed     DECIMAL(12,2) DEFAULT 0,
  total_people_served         INT DEFAULT 0,
  total_value_distributed_usd DECIMAL(12,2) DEFAULT 0,
  total_waste_prevented_lbs   DECIMAL(12,2) DEFAULT 0,
  daily_items_distributed     DECIMAL(10,2) DEFAULT 0,
  daily_people_served         INT DEFAULT 0,
  daily_efficiency_score      DECIMAL(5,2) DEFAULT 0,
  created_at                  TIMESTAMPTZ DEFAULT NOW()
);

-- ── Row Level Security ───────────────────────────────────────
ALTER TABLE public.profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donations         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipients        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demand_requests   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.distribution_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.allocations       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.impact_snapshots  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "auth read donations"      ON public.donations           FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth insert donations"    ON public.donations           FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth update donations"    ON public.donations           FOR UPDATE TO authenticated USING (true);
CREATE POLICY "auth read recipients"     ON public.recipients          FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth manage recipients"   ON public.recipients          FOR ALL    TO authenticated USING (true);
CREATE POLICY "auth read demand"         ON public.demand_requests     FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth manage demand"       ON public.demand_requests     FOR ALL    TO authenticated USING (true);
CREATE POLICY "auth read events"         ON public.distribution_events FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth manage events"       ON public.distribution_events FOR ALL    TO authenticated USING (true);
CREATE POLICY "auth read allocations"    ON public.allocations         FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth manage allocations"  ON public.allocations         FOR ALL    TO authenticated USING (true);
CREATE POLICY "auth read snapshots"      ON public.impact_snapshots    FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth manage snapshots"    ON public.impact_snapshots    FOR ALL    TO authenticated USING (true);

-- ── Indexes ───────────────────────────────────────────────────
CREATE INDEX idx_donations_status      ON public.donations(status);
CREATE INDEX idx_donations_expires     ON public.donations(expires_at);
CREATE INDEX idx_donations_category    ON public.donations(category_id);
CREATE INDEX idx_demand_status         ON public.demand_requests(status);
CREATE INDEX idx_demand_urgency        ON public.demand_requests(urgency DESC);
CREATE INDEX idx_alloc_event           ON public.allocations(distribution_event_id);
CREATE INDEX idx_alloc_donation        ON public.allocations(donation_id);
CREATE INDEX idx_alloc_demand          ON public.allocations(demand_request_id);
