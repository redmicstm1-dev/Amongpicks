c-- File: supabase/schema.sql
-- AmongPicks — Complete Supabase PostgreSQL Schema, Indexes, RLS Policies & Seed Data
-- Target: Tech & Power Editorial-E-Commerce Affiliate Platform (Global Amazon + Nigeria Jumia)

-- ============================================================================
-- 1. EXTENSIONS
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 2. CATEGORIES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  icon_name TEXT NOT NULL DEFAULT 'Zap',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. PRODUCTS TABLE
-- Mirrors src/types/product.ts via mapProductRowToProduct() in src/lib/supabase/server.ts
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  asin TEXT UNIQUE,
  title TEXT NOT NULL,
  brand TEXT NOT NULL,
  category_slug TEXT NOT NULL REFERENCES public.categories(slug) ON UPDATE CASCADE ON DELETE RESTRICT,

  -- Editorial Verdict & Merchandising
  verdict_badge TEXT,
  badge_type TEXT CHECK (badge_type IN ('editors-choice', 'best-value', 'trending', 'pro-pick')),
  summary TEXT NOT NULL,
  review_body TEXT,

  -- Visuals & Social Proof (No static prices — Amazon Associates & Jumia KOL compliant)
  image_url TEXT NOT NULL,
  rating NUMERIC(2,1) NOT NULL DEFAULT 4.5 CHECK (rating >= 0 AND rating <= 5),
  review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),

  -- Dual-Market Affiliate Links & Policy-Safe Price Tiers
  amazon_url TEXT,
  amazon_price_tier TEXT CHECK (amazon_price_tier IN ('$', '$$', '$$$', '$$$$')),
  jumia_url TEXT,
  jumia_price_tier TEXT CHECK (jumia_price_tier IN ('₦', '₦₦', '₦₦₦', '₦₦₦₦')),

  -- Structured Lab Specs, Pros, Cons & Persona Tags
  specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  pros TEXT[] NOT NULL DEFAULT '{}',
  cons TEXT,
  personas TEXT[] NOT NULL DEFAULT '{}',

  -- Publishing & Verification Metadata
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 4. CLICK ANALYTICS TABLE (Outbound /go/[slug] Telemetry)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.click_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_slug TEXT NOT NULL,
  store TEXT NOT NULL CHECK (store IN ('amazon', 'jumia')),
  source TEXT NOT NULL DEFAULT 'grid' CHECK (
    source IN ('grid', 'comparison_drawer', 'ai_concierge', 'article', 'best_guide', 'direct')
  ),
  user_country TEXT,
  device_type TEXT CHECK (device_type IN ('mobile', 'tablet', 'desktop', 'bot', 'unknown')),
  referrer TEXT,
  user_agent TEXT,
  clicked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 5. INDEXES FOR FAST FILTERING, AI CONCIERGE LOOKUPS & ANALYTICS
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_products_category_slug
  ON public.products(category_slug);

CREATE INDEX IF NOT EXISTS idx_products_published_featured
  ON public.products(is_published, is_featured DESC, rating DESC);

CREATE INDEX IF NOT EXISTS idx_products_personas_gin
  ON public.products USING GIN(personas);

CREATE INDEX IF NOT EXISTS idx_products_specs_gin
  ON public.products USING GIN(specs);

CREATE INDEX IF NOT EXISTS idx_click_analytics_product_id
  ON public.click_analytics(product_id);

CREATE INDEX IF NOT EXISTS idx_click_analytics_clicked_at
  ON public.click_analytics(clicked_at DESC);

CREATE INDEX IF NOT EXISTS idx_click_analytics_store_source
  ON public.click_analytics(store, source);

-- ============================================================================
-- 6. AUTOMATIC UPDATED_AT TRIGGER
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 7. ROW LEVEL SECURITY (RLS) POLICIES
-- Note: SUPABASE_SERVICE_ROLE_KEY bypasses RLS automatically on the server
-- for /go/[slug] click logging and /admin product management.
-- ============================================================================
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.click_analytics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read active categories" ON public.categories;
CREATE POLICY "Public can read active categories"
  ON public.categories
  FOR SELECT
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public can read published products" ON public.products;
CREATE POLICY "Public can read published products"
  ON public.products
  FOR SELECT
  USING (is_published = TRUE);

DROP POLICY IF EXISTS "No public access to click_analytics" ON public.click_analytics;
CREATE POLICY "No public access to click_analytics"
  ON public.click_analytics
  FOR ALL
  USING (FALSE)
  WITH CHECK (FALSE);

-- ============================================================================
-- 8. SEED DATA: CATEGORIES
-- ============================================================================
INSERT INTO public.categories (slug, name, description, icon_name, display_order)
VALUES
  ('power-banks', 'Power Banks', 'High-output airline-safe battery packs for laptops, phones, and daily carry.', 'BatteryCharging', 1),
  ('gan-chargers', 'GaN Chargers', 'Compact multi-port wall chargers and desktop hubs with intelligent PD allocation.', 'PlugZap', 2),
  ('power-stations', 'Power Stations', 'LiFePO4 portable backup generators for home office continuity and off-grid power.', 'Zap', 3),
  ('creator-desk', 'Creator Desk Gear', 'Thunderbolt docks, monitor light bars, and ergonomic desk upgrades.', 'Monitor', 4),
  ('audio-wearables', 'Audio & Wearables', 'ANC headphones, studio earbuds, and smart trackers tested for battery endurance.', 'Headphones', 5)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  icon_name = EXCLUDED.icon_name,
  display_order = EXCLUDED.display_order;

-- ============================================================================
-- 9. SEED DATA: 6 LAB-VETTED TECH & POWER PRODUCTS
-- ============================================================================
INSERT INTO public.products (
  slug,
  asin,
  title,
  brand,
  category_slug,
  verdict_badge,
  badge_type,
  summary,
  image_url,
  rating,
  review_count,
  amazon_url,
  amazon_price_tier,
  jumia_url,
  jumia_price_tier,
  specs,
  pros,
  cons,
  personas,
  is_featured,
  is_published,
  verified_at
)
VALUES
  (
    'anker-prime-27650mah-power-bank',
    'B0BYP2F3SG',
    'Anker Prime 27,650mAh Power Bank (250W)',
    'Anker',
    'power-banks',
    'Best Laptop Power Bank',
    'editors-choice',
    'Airline-approved 99.54Wh capacity with 250W total output capable of fast-charging a 16-inch MacBook Pro and phone simultaneously.',
    'https://m.media-amazon.com/images/I/61+R4+xL1BL._AC_SL1500_.jpg',
    4.7,
    2840,
    'https://www.amazon.com/dp/B0BYP2F3SG',
    '$$$',
    'https://www.jumia.com.ng/catalog/?q=Anker+Prime+27650mAh+Power+Bank',
    '₦₦₦',
    '{"capacity":"27,650mAh / 99.54Wh","output":"250W Max (140W Single Port)","ports":"2x USB-C, 1x USB-A","runtimeEstimate":"~1.2x MacBook Pro 14 charges","weight":"667g"}'::jsonb,
    ARRAY[
      'Sustains 140W PD 3.1 output without thermal throttling',
      'Smart OLED telemetry shows live watt draw and recharge ETA',
      'Just under the 100Wh TSA/NCAA flight carry-on limit'
    ],
    'Heavy for pocket carry; requires a 100W+ wall brick for fastest 170W dual-port recharge.',
    ARRAY['remote-work', 'travel', 'creator'],
    TRUE,
    TRUE,
    NOW()
  ),
  (
    'oraimo-powerbox-400-40000mah',
    'B0C9J4K8LM',
    'Oraimo PowerBox 400 (40,000mAh 22.5W)',
    'Oraimo',
    'power-banks',
    'Best Value High-Capacity',
    'best-value',
    'Massive 40,000mAh reserve engineered for multi-day power outages, featuring AniFast charging, LED torch, and wide regional availability.',
    'https://ng.jumia.is/unsafe/fit-in/680x680/filters:fill(white)/product/42/8591652/1.jpg',
    4.6,
    4120,
    'https://www.amazon.com/s?k=Oraimo+40000mAh+Power+Bank',
    '$',
    'https://www.jumia.com.ng/catalog/?q=Oraimo+PowerBox+400+40000mAh',
    '₦₦',
    '{"capacity":"40,000mAh / 148Wh","output":"22.5W Max (PD & QC3.0)","ports":"1x USB-C, 3x USB-A","runtimeEstimate":"6–8 full smartphone charges","weight":"890g"}'::jsonb,
    ARRAY[
      'Unbeatable cost-per-mAh for extended grid outages',
      'Charges up to 4 phones or routers simultaneously',
      'Built-in SOS LED emergency desk lamp'
    ],
    '22.5W ceiling is built for phones and MiFi routers, not USB-C laptops.',
    ARRAY['outage-backup', 'budget', 'student'],
    TRUE,
    TRUE,
    NOW()
  ),
  (
    'ecoflow-river-2-max-power-station',
    'B0B8724112',
    'EcoFlow RIVER 2 Max Portable Power Station (512Wh)',
    'EcoFlow',
    'power-stations',
    'Best Home Office Backup',
    'editors-choice',
    '1-hour AC fast recharge paired with 10-year LiFePO4 battery chemistry and less than 30ms EPS auto-switchover for uninterrupted Wi-Fi and workstation power.',
    'https://m.media-amazon.com/images/I/61y5hS7xQBL._AC_SL1500_.jpg',
    4.7,
    3650,
    'https://www.amazon.com/dp/B0B8724112',
    '$$$$',
    'https://www.jumia.com.ng/catalog/?q=EcoFlow+RIVER+2+Max',
    '₦₦₦₦',
    '{"capacity":"512Wh (LiFePO4)","output":"500W Pure Sine Wave (1000W X-Boost)","ports":"4x AC, 3x USB-A, 1x USB-C (100W), Car","runtimeEstimate":"6–10 hrs router + laptop setup","weight":"6.1 kg"}'::jsonb,
    ARRAY[
      '0% to 100% wall charge in 60 minutes between grid windows',
      '3,000+ charge cycles (10-year lifespan) with safe LFP cells',
      'Sub-30ms EPS mode keeps routers and monitors alive on power cut'
    ],
    'Cooling fan becomes audible under heavy 400W+ AC loads.',
    ARRAY['outage-backup', 'remote-work', 'creator'],
    TRUE,
    TRUE,
    NOW()
  ),
  (
    'ugreen-nexode-100w-4-port-gan-charger',
    'B091Z6JQS4',
    'UGREEN Nexode 100W 4-Port GaN Wall Charger',
    'UGREEN',
    'gan-chargers',
    'Best Everyday Wall Charger',
    'best-value',
    'Replaces four separate power bricks with a single cool-running GaN II plug capable of driving a MacBook Pro, iPad, and phone at once.',
    'https://m.media-amazon.com/images/I/51+P7+9+5+L._AC_SL1500_.jpg',
    4.8,
    14920,
    'https://www.amazon.com/dp/B091Z6JQS4',
    '$$',
    'https://www.jumia.com.ng/catalog/?q=UGREEN+Nexode+100W+GaN+Charger',
    '₦₦',
    '{"capacity":"AC 100–240V Wide Voltage","output":"100W Max Total","ports":"3x USB-C, 1x USB-A","runtimeEstimate":"Continuous desktop/travel duty","weight":"215g"}'::jsonb,
    ARRAY[
      'Wide 100–240V voltage tolerance handles unstable outlets cleanly',
      'Single-port 100W USB-C charges 16-inch laptops at full speed',
      'Compact folding prongs fit effortlessly in any tech pouch'
    ],
    'Briefly renegotiates power (1-second pause) when plugging in a new cable.',
    ARRAY['remote-work', 'travel', 'budget'],
    TRUE,
    TRUE,
    NOW()
  ),
  (
    'baseus-nomos-140w-desktop-charging-station',
    'B0D48X9P2M',
    'Baseus Nomos 5-in-1 140W Desktop Charging Station',
    'Baseus',
    'creator-desk',
    'Best Creator Desk Hub',
    'pro-pick',
    'Combines a 140W PD 3.1 GaN hub, Qi2 15W magnetic wireless stand, and a built-in retractable 0.8m USB-C cable to eliminate desk clutter.',
    'https://m.media-amazon.com/images/I/61kL8sQ9vGL._AC_SL1500_.jpg',
    4.6,
    980,
    'https://www.amazon.com/s?k=Baseus+Nomos+140W+Charging+Station',
    '$$$',
    'https://www.jumia.com.ng/catalog/?q=Baseus+140W+Desktop+Charger',
    '₦₦₦',
    '{"capacity":"AC Desktop Hub","output":"140W Max (PD 3.1)","ports":"Retractable USB-C, 2x USB-C, 1x USB-A, Qi2 Pad","runtimeEstimate":"Always-on workstation hub","weight":"445g"}'::jsonb,
    ARRAY[
      'Built-in retractable USB-C cable snaps flat when not in use',
      'Certified 15W Qi2 magnetic stand doubles as iPhone StandBy clock',
      'Live digital display monitors per-port wattage and temperature'
    ],
    'Requires an AC wall outlet nearby; does not contain an internal battery.',
    ARRAY['creator', 'remote-work'],
    FALSE,
    TRUE,
    NOW()
  ),
  (
    'soundcore-space-one-pro-anc-headphones',
    'B0D9B7M2K1',
    'Soundcore Space One Pro Adaptive ANC Headphones',
    'Anker Soundcore',
    'audio-wearables',
    'Best ANC Battery Endurance',
    'trending',
    'Four-stage noise cancellation paired with up to 60 hours of playback and a collapsible FlexiCurve headband built for flights and noisy workspaces.',
    'https://m.media-amazon.com/images/I/61x8N7vY2PL._AC_SL1500_.jpg',
    4.6,
    1850,
    'https://www.amazon.com/s?k=Soundcore+Space+One+Pro',
    '$$',
    'https://www.jumia.com.ng/catalog/?q=Soundcore+Space+One+Pro',
    '₦₦',
    '{"capacity":"60H Off / 40H ANC Battery","output":"LDAC Hi-Res + Bluetooth 5.3","ports":"USB-C Fast Charge + 3.5mm AUX","runtimeEstimate":"40 hrs ANC / 5-min charge = 8 hrs","weight":"286g"}'::jsonb,
    ARRAY[
      '5-minute USB-C top-up delivers 8 hours of listening',
      'Blocks generator hum, traffic, and office chatter effectively',
      'Folds down 50% smaller than standard over-ear headphones'
    ],
    'Carrying pouch included rather than a rigid hardshell travel case.',
    ARRAY['travel', 'remote-work', 'student'],
    FALSE,
    TRUE,
    NOW()
  )
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  brand = EXCLUDED.brand,
  category_slug = EXCLUDED.category_slug,
  verdict_badge = EXCLUDED.verdict_badge,
  badge_type = EXCLUDED.badge_type,
  summary = EXCLUDED.summary,
  image_url = EXCLUDED.image_url,
  rating = EXCLUDED.rating,
  review_count = EXCLUDED.review_count,
  amazon_url = EXCLUDED.amazon_url,
  amazon_price_tier = EXCLUDED.amazon_price_tier,
  jumia_url = EXCLUDED.jumia_url,
  jumia_price_tier = EXCLUDED.jumia_price_tier,
  specs = EXCLUDED.specs,
  pros = EXCLUDED.pros,
  cons = EXCLUDED.cons,
  personas = EXCLUDED.personas,
  is_featured = EXCLUDED.is_featured,
  is_published = EXCLUDED.is_published,
  verified_at = EXCLUDED.verified_at;
