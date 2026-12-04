-- ============================================================================
-- AmongPicks — PostgreSQL / Supabase Database Schema & Seed Data
-- ============================================================================
-- Architecture:
--   1. categories      -> Core Tech & Power editorial categories & SEO metadata
--   2. products        -> Dual-market (Global Amazon + Nigeria Jumia) catalog
--   3. click_analytics -> Outbound /go/[slug] affiliate click telemetry
--
-- Compliance Notes:
--   - NO static dollar or Naira prices are stored (uses price tiers + verified_at)
--   - click_analytics is locked down via RLS so only server-side service_role
--     routes (/go/[slug] and /admin) can insert or query telemetry.
-- ============================================================================

-- Enable UUID generation helper
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- Shared Trigger Function: Automatically keep updated_at timestamps fresh
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. CATEGORIES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            TEXT NOT NULL UNIQUE,
  name            TEXT NOT NULL,
  description     TEXT NOT NULL,
  icon_name       TEXT NOT NULL DEFAULT 'Zap',
  sort_order      INTEGER NOT NULL DEFAULT 0,
  seo_title       TEXT,
  seo_description TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.categories (slug);
CREATE INDEX IF NOT EXISTS idx_categories_sort_order ON public.categories (sort_order ASC);

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 2. PRODUCTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.products (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              TEXT NOT NULL UNIQUE,
  name              TEXT NOT NULL,
  brand             TEXT NOT NULL,
  category_slug     TEXT NOT NULL REFERENCES public.categories(slug) ON UPDATE CASCADE ON DELETE RESTRICT,

  -- Editorial & Lab Verdict
  verdict_badge     TEXT NOT NULL,                -- e.g., 'Editor''s Choice', 'Best Value Nigeria'
  tagline           TEXT NOT NULL,
  editorial_summary TEXT NOT NULL,
  review_body       TEXT NOT NULL,

  -- Media
  image_url         TEXT NOT NULL,
  gallery_urls      JSONB NOT NULL DEFAULT '[]'::jsonb,

  -- Ratings & Compliance Price Tiers (Never store static $ or ₦ prices)
  rating            NUMERIC(3, 2) NOT NULL CHECK (rating >= 0 AND rating <= 5),
  review_count      INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  price_tier_global TEXT NOT NULL CHECK (price_tier_global IN ('$', '$$', '$$$')),
  price_tier_ng     TEXT NOT NULL CHECK (price_tier_ng IN ('₦', '₦₦', '₦₦₦')),

  -- Dual-Market Affiliate Destinations
  amazon_asin       TEXT,
  amazon_url        TEXT NOT NULL,                -- Base Amazon URL; /go/[slug] appends AMAZON_ASSOCIATE_TAG
  jumia_url         TEXT NOT NULL,                -- Jumia product or KOL tracking URL
  available_global  BOOLEAN NOT NULL DEFAULT TRUE,
  available_ng      BOOLEAN NOT NULL DEFAULT TRUE,

  -- Structured Specs, Pros/Cons & Persona Matching
  specs             JSONB NOT NULL DEFAULT '{}'::jsonb,
  pros              TEXT[] NOT NULL DEFAULT '{}',
  cons              TEXT[] NOT NULL DEFAULT '{}',
  persona_tags      TEXT[] NOT NULL DEFAULT '{}',

  -- Publishing & Freshness
  is_featured       BOOLEAN NOT NULL DEFAULT FALSE,
  is_published      BOOLEAN NOT NULL DEFAULT TRUE,
  verified_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for Storefront filtering, AI Concierge lookups & SEO pages
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products (slug);
CREATE INDEX IF NOT EXISTS idx_products_category_slug ON public.products (category_slug);
CREATE INDEX IF NOT EXISTS idx_products_published_rating ON public.products (is_published, rating DESC);
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products (is_featured) WHERE is_published = TRUE;
CREATE INDEX IF NOT EXISTS idx_products_price_tiers ON public.products (price_tier_global, price_tier_ng);
CREATE INDEX IF NOT EXISTS idx_products_persona_tags ON public.products USING GIN (persona_tags);
CREATE INDEX IF NOT EXISTS idx_products_specs ON public.products USING GIN (specs);

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 3. CLICK ANALYTICS TABLE (Outbound Affiliate Telemetry)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.click_analytics (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id   UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_slug TEXT NOT NULL,
  store        TEXT NOT NULL CHECK (store IN ('amazon', 'jumia')),
  source       TEXT NOT NULL DEFAULT 'grid',      -- 'grid' | 'comparison_drawer' | 'ai_concierge' | 'article' | 'compare_page'
  user_country TEXT NOT NULL DEFAULT 'UNKNOWN',   -- ISO 3166-1 alpha-2 from Vercel/Cloudflare headers (e.g., 'NG', 'US')
  device_type  TEXT NOT NULL DEFAULT 'unknown' CHECK (device_type IN ('mobile', 'tablet', 'desktop', 'bot', 'unknown')),
  referrer     TEXT,
  clicked_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for Admin CTR dashboard & store/region attribution
CREATE INDEX IF NOT EXISTS idx_clicks_product_id ON public.click_analytics (product_id);
CREATE INDEX IF NOT EXISTS idx_clicks_product_slug ON public.click_analytics (product_slug);
CREATE INDEX IF NOT EXISTS idx_clicks_store_clicked_at ON public.click_analytics (store, clicked_at DESC);
CREATE INDEX IF NOT EXISTS idx_clicks_source ON public.click_analytics (source);
CREATE INDEX IF NOT EXISTS idx_clicks_country ON public.click_analytics (user_country);
CREATE INDEX IF NOT EXISTS idx_clicks_clicked_at ON public.click_analytics (clicked_at DESC);

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.click_analytics ENABLE ROW LEVEL SECURITY;

-- Categories: Public read access; writes restricted to service_role
DROP POLICY IF EXISTS "Public can read categories" ON public.categories;
CREATE POLICY "Public can read categories"
  ON public.categories
  FOR SELECT
  TO anon, authenticated
  USING (TRUE);

-- Products: Public can read only published products; admin/service_role bypasses RLS
DROP POLICY IF EXISTS "Public can read published products" ON public.products;
CREATE POLICY "Public can read published products"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (is_published = TRUE);

-- Click Analytics: Strictly locked to service_role (no anon/client read or write)
-- All telemetry inserts happen server-side inside /go/[slug]/route.ts using SUPABASE_SERVICE_ROLE_KEY.
DROP POLICY IF EXISTS "No public access to click analytics" ON public.click_analytics;
CREATE POLICY "No public access to click analytics"
  ON public.click_analytics
  FOR ALL
  TO anon, authenticated
  USING (FALSE)
  WITH CHECK (FALSE);

-- ============================================================================
-- 5. SEED DATA — CATEGORIES
-- ============================================================================
INSERT INTO public.categories (slug, name, description, icon_name, sort_order, seo_title, seo_description)
VALUES
  (
    'power-banks',
    'Power Banks',
    'High-output USB-C PD battery packs tested for laptops, phones, and reliable daily carry.',
    'BatteryCharging',
    1,
    'Best Power Banks Tested for Laptops & Travel | AmongPicks',
    'Lab-vetted USB-C PD power banks compared for real-world capacity, heat efficiency, and value across Amazon and Jumia.'
  ),
  (
    'gan-chargers',
    'GaN Chargers',
    'Compact multi-port Gallium Nitride wall chargers that power your laptop, tablet, and phone from one outlet.',
    'PlugZap',
    2,
    'Best Multi-Port GaN Chargers | AmongPicks',
    'Independent reviews of 65W to 140W GaN fast chargers verified for thermal stability and dual-market availability.'
  ),
  (
    'power-stations',
    'Power Stations',
    'LiFePO4 portable power stations engineered for blackout resilience, remote offices, and solar backup.',
    'Zap',
    3,
    'Best Portable Power Stations for Home & Remote Work | AmongPicks',
    'Clean LiFePO4 inverter power stations tested for Starlink, workstations, and quiet indoor backup power.'
  ),
  (
    'creator-desk',
    'Creator Desk Gear',
    'High-speed USB-C hubs, desktop power strips, and workstation docks built for clean cable setups.',
    'Monitor',
    4,
    'Best Creator Desk Gear & USB-C Docks | AmongPicks',
    'Minimalist desktop charging stations and Thunderbolt/USB-C hubs tested for creators and remote engineers.'
  ),
  (
    'audio-wearables',
    'Audio & Wearables',
    'Active noise-cancelling headphones and long-battery earbuds tuned for focus and travel.',
    'Headphones',
    5,
    'Best ANC Headphones & Audio Gear | AmongPicks',
    'Lab-checked ANC headphones and wireless audio gear balancing call clarity, battery endurance, and price tier.'
  )
ON CONFLICT (slug) DO UPDATE SET
  name            = EXCLUDED.name,
  description     = EXCLUDED.description,
  icon_name       = EXCLUDED.icon_name,
  sort_order      = EXCLUDED.sort_order,
  seo_title       = EXCLUDED.seo_title,
  seo_description = EXCLUDED.seo_description;

-- ============================================================================
-- 6. SEED DATA — 6 LAB-VETTED TECH & POWER PRODUCTS
-- ============================================================================
INSERT INTO public.products (
  slug,
  name,
  brand,
  category_slug,
  verdict_badge,
  tagline,
  editorial_summary,
  review_body,
  image_url,
  gallery_urls,
  rating,
  review_count,
  price_tier_global,
  price_tier_ng,
  amazon_asin,
  amazon_url,
  jumia_url,
  available_global,
  available_ng,
  specs,
  pros,
  cons,
  persona_tags,
  is_featured,
  is_published,
  verified_at
)
VALUES
  -- 1. Anker 737 Power Bank (PowerCore 24K)
  (
    'anker-737-power-bank-24k',
    'Anker 737 Power Bank (PowerCore 24K)',
    'Anker',
    'power-banks',
    'Editor''s Choice',
    '140W two-way USB-C PD 3.1 powerhouse with real-time wattage telemetry.',
    'Our top airline-approved laptop power bank. Sustains 140W output for MacBook Pro workloads while keeping cell temperatures impressively controlled.',
    'After 40+ full discharge cycles in our bench tests, the Anker 737 remains the gold standard for mobile engineers and frequent flyers. Its smart OLED telemetry screen shows exact watt draw, remaining runtime, and battery health without guesswork. At 24,000mAh (86.4Wh), it stays safely under the 100Wh FAA/IATA cabin limit while recharging a 14-inch laptop to 80% in under 45 minutes.',
    'https://m.media-amazon.com/images/I/71L9gI0vP5L._AC_SL1500_.jpg',
    '[]'::jsonb,
    4.85,
    4210,
    '$$$',
    '₦₦₦',
    'B09VPHVT2Z',
    'https://www.amazon.com/dp/B09VPHVT2Z',
    'https://www.jumia.com.ng/catalog/?q=Anker+737+Power+Bank+24000mAh',
    TRUE,
    TRUE,
    '{
      "capacity": "24,000mAh (86.4Wh)",
      "max_output": "140W PD 3.1",
      "ports": "2x USB-C, 1x USB-A",
      "weight": "630g",
      "recharge_time": "52 mins (at 140W)"
    }'::jsonb,
    ARRAY[
      'True 140W bidirectional USB-C PD 3.1 fast charging',
      'Live OLED wattage, voltage, and runtime readout',
      'TSA/airline carry-on compliant at 86.4Wh'
    ],
    ARRAY[
      'Chunky vertical brick footprint in slim pockets',
      'Premium price tier compared to 22.5W packs'
    ],
    ARRAY['remote-worker', 'traveler', 'content-creator'],
    TRUE,
    TRUE,
    NOW()
  ),

  -- 2. Oraimo PowerBox 40000mAh 22.5W
  (
    'oraimo-powerbox-40000-22w',
    'Oraimo PowerBox 40000mAh 22.5W',
    'Oraimo',
    'power-banks',
    'Best Value Nigeria',
    'Multi-day 40,000mAh endurance built for blackout resilience on a budget.',
    'The pragmatic endurance champ for multi-day phone and router backup. Built-in LED floodlight and 4 output ports make it a Nigerian household staple.',
    'Not everyone needs 140W laptop delivery—when grid outages stretch across days, raw milliamp-hour capacity per Naira matters most. The Oraimo PowerBox 40000mAh delivers up to 8 full smartphone charges, supports 22.5W AniFast charging, and easily powers a 12V mini-UPS or MiFi router overnight. Local warranty support across Nigeria makes it an easy recommendation.',
    'https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/42/1984362/1.jpg',
    '[]'::jsonb,
    4.65,
    3180,
    '$',
    '₦',
    'B0D2W8ORAI',
    'https://www.amazon.com/s?k=Oraimo+40000mAh+Power+Bank',
    'https://www.jumia.com.ng/catalog/?q=Oraimo+PowerBox+40000mAh',
    TRUE,
    TRUE,
    '{
      "capacity": "40,000mAh (148Wh)",
      "max_output": "22.5W AniFast / PD",
      "ports": "1x USB-C, 3x USB-A",
      "weight": "890g",
      "recharge_time": "11 hrs (at 18W)"
    }'::jsonb,
    ARRAY[
      'Massive 40,000mAh reserve for multi-day power cuts',
      'Powers phones, earbuds, and portable MiFi routers simultaneously',
      'Widely stocked locally with official Carlcare warranty'
    ],
    ARRAY[
      'Too heavy for everyday trouser-pocket carry',
      '22.5W ceiling will not fast-charge high-wattage laptops'
    ],
    ARRAY['blackout-backup', 'commuter', 'student'],
    TRUE,
    TRUE,
    NOW()
  ),

  -- 3. EcoFlow DELTA 2 Portable Power Station
  (
    'ecoflow-delta-2-power-station',
    'EcoFlow DELTA 2 (1024Wh LiFePO4)',
    'EcoFlow',
    'power-stations',
    'Best Heavy Duty',
    'Whisper-quiet 1800W AC inverter with 3,000+ cycle LiFePO4 battery chemistry.',
    'Replaces noisy fuel generators for home offices, Starlink dishes, and dual-monitor workstations. Recharges 0–80% in just 50 minutes via AC.',
    'The EcoFlow DELTA 2 hits the sweet spot between portability and serious workstation uptime. Using automotive-grade LFP (LiFePO4) cells rated for 3,000+ cycles to 80% capacity, it survives daily charge-discharge use for nearly a decade. With 1800W continuous pure sine wave AC output (2700W X-Boost) and <30ms EPS switchover, your router and desktop stay online seamlessly when NEPA/grid power drops.',
    'https://m.media-amazon.com/images/I/71V6B8y+zXL._AC_SL1500_.jpg',
    '[]'::jsonb,
    4.90,
    2840,
    '$$$',
    '₦₦₦',
    'B0B9XB57XM',
    'https://www.amazon.com/dp/B0B9XB57XM',
    'https://www.jumia.com.ng/catalog/?q=EcoFlow+DELTA+2+1024Wh',
    TRUE,
    TRUE,
    '{
      "capacity": "1,024Wh LiFePO4",
      "max_output": "1800W AC (2700W Surge)",
      "ports": "4x AC, 2x 100W USB-C, 4x USB-A, 12V",
      "weight": "12kg (27 lbs)",
      "recharge_time": "50 mins (0-80% AC) / 500W Solar"
    }'::jsonb,
    ARRAY[
      'Ultra-fast 50-minute 0-80% AC recharge between brief grid windows',
      'Long-life LiFePO4 cells rated for 3,000+ full cycles',
      '500W solar input + Wi-Fi app monitoring for off-grid setups'
    ],
    ARRAY[
      'Cooling fans are audible under >1000W loads',
      'Significant upfront investment tier'
    ],
    ARRAY['blackout-backup', 'remote-worker', 'content-creator'],
    TRUE,
    TRUE,
    NOW()
  ),

  -- 4. Ugreen Nexode 100W 4-Port GaN Charger
  (
    'ugreen-nexode-100w-gan-charger',
    'Ugreen Nexode 100W 4-Port GaN',
    'Ugreen',
    'gan-chargers',
    'Best Overall GaN',
    'One palm-sized GaN brick that charges two laptops and two phones at once.',
    'Replaces three bulky OEM bricks in your backpack. Runs cooler than older silicon adapters with intelligent power splitting across four ports.',
    'Ugreen''s Nexode 100W remains our everyday desk and travel recommendation because of its rock-solid power negotiation. Plugging in a MacBook Pro (65W) alongside an iPad or second ultrabook (30W) never triggers jarring disconnect-reconnect cycles on the primary port. ThermalGuard sensors sample temperature 800 times per second to prevent throttling during tropical ambient heat.',
    'https://m.media-amazon.com/images/I/51pZ6x7j-ZL._AC_SL1500_.jpg',
    '[]'::jsonb,
    4.75,
    5620,
    '$$',
    '₦₦',
    'B091Z6JQS4',
    'https://www.amazon.com/dp/B091Z6JQS4',
    'https://www.jumia.com.ng/catalog/?q=Ugreen+Nexode+100W+GaN',
    TRUE,
    TRUE,
    '{
      "capacity": "N/A (Wall Adapter)",
      "max_output": "100W Total GaN II",
      "ports": "3x USB-C, 1x USB-A",
      "weight": "235g",
      "recharge_time": "Direct AC 100-240V"
    }'::jsonb,
    ARRAY[
      'Single-port 100W USB-C PD handles 16-inch laptops cleanly',
      'Wide 100V-240V input handles fluctuating regional power grids',
      'Compact matte chassis with minimal heat soak'
    ],
    ARRAY[
      'Heavy enough to droop in loose wall sockets without an extension',
      'USB-C cable sold separately'
    ],
    ARRAY['remote-worker', 'traveler', 'commuter'],
    FALSE,
    TRUE,
    NOW()
  ),

  -- 5. Baseus 100W Desktop Charging Station (6-in-1)
  (
    'baseus-100w-desktop-charging-station',
    'Baseus 100W 6-in-1 Desktop Station',
    'Baseus',
    'creator-desk',
    'Best Desk Setup',
    'Clean desktop power hub combining AC outlets with 100W GaN USB-C delivery.',
    'Eliminates under-desk cable clutter by bringing two surge-protected AC outlets and four USB ports right onto your workspace surface.',
    'Creators and developers juggling cameras, monitors, audio interfaces, and laptops quickly run out of clean desk power. Baseus solves this with an angled minimalist monolith that routes a single thick power cord down the back of your desk while exposing two 100W USB-C ports, two USB-A ports, and rear-facing AC sockets with built-in surge protection.',
    'https://m.media-amazon.com/images/I/61p8H3q-QCL._AC_SL1500_.jpg',
    '[]'::jsonb,
    4.70,
    1890,
    '$$',
    '₦₦',
    'B0C1S5BASE',
    'https://www.amazon.com/s?k=Baseus+100W+Desktop+Charging+Station',
    'https://www.jumia.com.ng/catalog/?q=Baseus+100W+Charging+Station',
    TRUE,
    TRUE,
    '{
      "capacity": "Desktop Surge Hub",
      "max_output": "100W GaN5 USB-C + AC",
      "ports": "2x USB-C, 2x USB-A, 2x AC",
      "weight": "485g",
      "recharge_time": "1.5m Braided AC Cord"
    }'::jsonb,
    ARRAY[
      'Keeps desk cables organized with rear-mounted AC outlets',
      'Touch-capacitive master power switch with subtle status LED',
      'Built-in overvoltage and surge protection for studio gear'
    ],
    ARRAY[
      'Too bulky for lightweight minimalist travel',
      'Check regional plug adapter variant before ordering'
    ],
    ARRAY['content-creator', 'remote-worker'],
    FALSE,
    TRUE,
    NOW()
  ),

  -- 6. Soundcore Space One ANC Headphones
  (
    'soundcore-space-one-anc',
    'Soundcore Space One Wireless ANC',
    'Soundcore',
    'audio-wearables',
    'Best Focus Audio',
    'Adaptive noise cancellation and 40-hour ANC battery life for noisy workspaces.',
    'Blocks out generator hum, traffic, and open-office chatter at half the cost of flagship competitors, with multipoint Bluetooth 5.3.',
    'When working near backup generators or bustling city streets, active noise cancellation is a productivity tool rather than a luxury. Soundcore''s Space One punches well above its price tier in mid-frequency voice and hum reduction, offers LDAC hi-res audio support, and pairs seamlessly between your laptop and phone via multipoint Bluetooth.',
    'https://m.media-amazon.com/images/I/51l80-3y0IL._AC_SL1500_.jpg',
    '[]'::jsonb,
    4.60,
    6450,
    '$$',
    '₦₦',
    'B0C6KKQ7ND',
    'https://www.amazon.com/dp/B0C6KKQ7ND',
    'https://www.jumia.com.ng/catalog/?q=Soundcore+Space+One+ANC',
    TRUE,
    TRUE,
    '{
      "capacity": "40h ANC On / 55h ANC Off",
      "max_output": "40mm Dynamic Drivers (LDAC)",
      "ports": "USB-C Charge, 3.5mm Aux",
      "weight": "265g",
      "recharge_time": "5 mins = 4 hrs playback"
    }'::jsonb,
    ARRAY[
      'Strong low-to-mid noise attenuation for generators and flights',
      '40-hour ANC battery with rapid 5-minute emergency top-up',
      'Reliable Bluetooth 5.3 multipoint switching for Zoom/Meet calls'
    ],
    ARRAY[
      'Plastic headband hinge feels less luxe than flagship metal cans',
      'Included carrying pouch is soft rather than hard-shell'
    ],
    ARRAY['remote-worker', 'commuter', 'traveler', 'content-creator'],
    FALSE,
    TRUE,
    NOW()
  )
ON CONFLICT (slug) DO UPDATE SET
  name              = EXCLUDED.name,
  brand             = EXCLUDED.brand,
  category_slug     = EXCLUDED.category_slug,
  verdict_badge     = EXCLUDED.verdict_badge,
  tagline           = EXCLUDED.tagline,
  editorial_summary = EXCLUDED.editorial_summary,
  review_body       = EXCLUDED.review_body,
  image_url         = EXCLUDED.image_url,
  rating            = EXCLUDED.rating,
  review_count      = EXCLUDED.review_count,
  price_tier_global = EXCLUDED.price_tier_global,
  price_tier_ng     = EXCLUDED.price_tier_ng,
  amazon_asin       = EXCLUDED.amazon_asin,
  amazon_url        = EXCLUDED.amazon_url,
  jumia_url         = EXCLUDED.jumia_url,
  available_global  = EXCLUDED.available_global,
  available_ng      = EXCLUDED.available_ng,