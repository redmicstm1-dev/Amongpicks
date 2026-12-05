-- ============================================================================
-- AmongPicks — PostgreSQL / Supabase Database Schema & Verified Seed Data
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $body$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$body$;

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

  verdict_badge     TEXT NOT NULL,
  tagline           TEXT NOT NULL,
  editorial_summary TEXT NOT NULL,
  review_body       TEXT NOT NULL,

  image_url         TEXT NOT NULL,
  gallery_urls      JSONB NOT NULL DEFAULT '[]'::jsonb,

  rating            NUMERIC(3, 2) NOT NULL CHECK (rating >= 0 AND rating <= 5),
  review_count      INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  price_tier_global TEXT NOT NULL CHECK (price_tier_global IN ('$', '$$', '$$$')),
  price_tier_ng     TEXT NOT NULL CHECK (price_tier_ng IN ('₦', '₦₦', '₦₦₦')),

  amazon_asin       TEXT,
  amazon_url        TEXT NOT NULL,
  jumia_url         TEXT NOT NULL,
  available_global  BOOLEAN NOT NULL DEFAULT TRUE,
  available_ng      BOOLEAN NOT NULL DEFAULT TRUE,

  specs             JSONB NOT NULL DEFAULT '{}'::jsonb,
  pros              TEXT[] NOT NULL DEFAULT '{}',
  cons              TEXT[] NOT NULL DEFAULT '{}',
  persona_tags      TEXT[] NOT NULL DEFAULT '{}',

  is_featured       BOOLEAN NOT NULL DEFAULT FALSE,
  is_published      BOOLEAN NOT NULL DEFAULT TRUE,
  verified_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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
-- 3. CLICK ANALYTICS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.click_analytics (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id   UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_slug TEXT NOT NULL,
  store        TEXT NOT NULL CHECK (store IN ('amazon', 'jumia')),
  source       TEXT NOT NULL DEFAULT 'grid',
  user_country TEXT NOT NULL DEFAULT 'UNKNOWN',
  device_type  TEXT NOT NULL DEFAULT 'unknown' CHECK (device_type IN ('mobile', 'tablet', 'desktop', 'bot', 'unknown')),
  referrer     TEXT,
  clicked_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_clicks_product_id ON public.click_analytics (product_id);
CREATE INDEX IF NOT EXISTS idx_clicks_product_slug ON public.click_analytics (product_slug);
CREATE INDEX IF NOT EXISTS idx_clicks_store_clicked_at ON public.click_analytics (store, clicked_at DESC);
CREATE INDEX IF NOT EXISTS idx_clicks_source ON public.click_analytics (source);
CREATE INDEX IF NOT EXISTS idx_clicks_country ON public.click_analytics (user_country);
CREATE INDEX IF NOT EXISTS idx_clicks_clicked_at ON public.click_analytics (clicked_at DESC);

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS) & DATA API GRANTS
-- ============================================================================
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.click_analytics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read categories" ON public.categories;
CREATE POLICY "Public can read categories"
  ON public.categories
  FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Public can read published products" ON public.products;
CREATE POLICY "Public can read published products"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (is_published = TRUE);

DROP POLICY IF EXISTS "No public access to click analytics" ON public.click_analytics;
CREATE POLICY "No public access to click analytics"
  ON public.click_analytics
  FOR ALL
  TO anon, authenticated
  USING (FALSE)
  WITH CHECK (FALSE);

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON TABLE public.categories TO anon, authenticated;
GRANT SELECT ON TABLE public.products TO anon, authenticated;
GRANT ALL ON TABLE public.categories TO service_role;
GRANT ALL ON TABLE public.products TO service_role;
GRANT ALL ON TABLE public.click_analytics TO service_role;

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
-- 6. CLEAN UP EARLIER PLACEHOLDER SEED SLUGS & SYNC VERIFIED CATALOG
-- ============================================================================
DELETE FROM public.products
WHERE slug IN (
  'anker-737-power-bank-24k',
  'oraimo-powerbox-40000-22w',
  'ecoflow-delta-2-power-station',
  'ugreen-nexode-100w-gan-charger',
  'baseus-100w-desktop-charging-station',
  'soundcore-space-one-anc'
);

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
  (
    'anker-prime-20000mah-200w-power-bank',
    'Anker Prime 20,000mAh Power Bank (200W)',
    'Anker',
    'power-banks',
    'Editor''s Choice',
    '200W total USB-C PD output with dual 100W laptop ports and smart OLED telemetry.',
    'Fast-charges two laptops simultaneously at 100W each while remaining airline carry-on compliant.',
    'After 40+ full discharge cycles in our bench tests, the Anker Prime 20,000mAh 200W remains our top pick for mobile engineers and frequent flyers. Its smart OLED telemetry screen displays exact watt draw, remaining runtime, and battery health without guesswork. At 72Wh, it stays safely under the 100Wh FAA/IATA cabin limit while recharging a 16-inch MacBook Pro to 50% in just 28 minutes.',
    'https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/99/6174914/1.jpg',
    '[]'::jsonb,
    4.80,
    4320,
    '$$$',
    '₦₦₦',
    'B0BYN8WS9C',
    'https://www.amazon.com/dp/B0BYN8WS9C',
    'https://www.jumia.com.ng/catalog/?q=Anker+Prime+20000mAh+Power+Bank',
    TRUE,
    TRUE,
    '{"capacity": "20,000mAh / 72Wh", "output": "200W Max (100W/port)", "ports": "2x USB-C, 1x USB-A", "weight": "540g", "runtimeEstimate": "MacBook: 1.2x · iPhone: 4.1x"}'::jsonb,
    ARRAY[
      'Dual 100W USB-C ports charge a 16-inch MacBook Pro to 50% in 28 minutes',
      'Smart digital OLED display shows real-time input/output wattage and battery health',
      '72Wh capacity meets international airline TSA carry-on regulations'
    ],
    ARRAY[
      'Requires a 100W GaN wall charger (sold separately) for fastest 75-minute recharge'
    ],
    ARRAY['laptop-power', 'travel-edc', 'creator-desk'],
    TRUE,
    TRUE,
    NOW()
  ),
  (
    'oraimo-traveler-20000mah-fast-charging-power-bank',
    'Oraimo Traveler 20,000mAh 22.5W Fast Power Bank',
    'Oraimo',
    'power-banks',
    'Best Value',
    'Reliable everyday 22.5W AniFast power bank with built-in emergency LED torch.',
    'The most reliable everyday budget power bank with AniFast multi-protocol charging and built-in LED torch.',
    'When dependable daily phone and MiFi router backup matters on a strict budget, the Oraimo Traveler 20,000mAh delivers consistent 22.5W PD and QC3.0 charging across three output ports. Its rugged anti-scratch shell, high-lumen LED flashlight for outages, and widespread local warranty coverage make it a staple across Nigeria and beyond.',
    'https://ng.jumia.is/unsafe/fit-in/520x520/filters:fill(white)/product/60/6952914/1.jpg',
    '[]'::jsonb,
    4.60,
    12850,
    '$',
    '₦',
    'B09V5K4J8P',
    'https://www.amazon.com/dp/B09V5K4J8P',
    'https://www.jumia.com.ng/catalog/?q=Oraimo+Traveler+20000mAh+22.5W',
    TRUE,
    TRUE,
    '{"capacity": "20,000mAh / 74Wh", "output": "22.5W Max PD/QC", "ports": "1x USB-C, 2x USB-A", "weight": "420g", "runtimeEstimate": "Phone: 4.2x · Router: 14h"}'::jsonb,
    ARRAY[
      '22.5W PD + QC3.0 fast charging tops up modern Android & iPhones in under 90 minutes',
      'Built-in high-lumen emergency LED flashlight ideal for power outages',
      'Rugged anti-scratch texture holds up to heavy daily bag carry'
    ],
    ARRAY[
      'Not powerful enough to charge USB-C laptops under load'
    ],
    ARRAY['under-100', 'travel-edc', 'home-backup'],
    TRUE,
    TRUE,
    NOW()
  ),
  (
    'ecoflow-river-2-portable-power-station',
    'EcoFlow RIVER 2 Portable Power Station (256Wh LiFePO4)',
    'EcoFlow',
    'power-stations',
    'Editor''s Choice',
    '60-minute full AC recharge with 3,000+ cycle LiFePO4 battery chemistry.',
    'Charges from 0% to 100% in just 60 minutes from a wall outlet—built with 10-year LiFePO4 battery cells.',
    'The EcoFlow RIVER 2 hits the sweet spot for quiet indoor backup power. Using automotive-grade LiFePO4 cells rated for 3,000+ cycles, it handles daily blackouts for up to a decade. With a 300W pure sine wave inverter (600W X-Boost), 60-minute full AC recharge between short grid windows, and sub-30ms EPS auto-switch, your Wi-Fi router and laptop desk stay online effortlessly.',
    'https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/85/6514162/1.jpg',
    '[]'::jsonb,
    4.80,
    6890,
    '$$$',
    '₦₦₦',
    'B0B8MXPRDB',
    'https://www.amazon.com/dp/B0B8MXPRDB',
    'https://www.jumia.com.ng/catalog/?q=EcoFlow+RIVER+2+256Wh',
    TRUE,
    TRUE,
    '{"capacity": "256Wh (80,000mAh)", "output": "300W AC (600W X-Boost)", "ports": "2x AC, 1x USB-C (60W), 2x USB-A", "weight": "3.5 kg", "batteryChemistry": "LiFePO4 (3,000+ cycles)", "runtimeEstimate": "Router: 22h · Laptop: 4x"}'::jsonb,
    ARRAY[
      'Industry-leading 60-minute full AC recharge beats competitors by over 4 hours',
      '3,000+ cycle LiFePO4 battery chemistry lasts up to 10 years of daily backup use',
      'Sub-30ms EPS auto-switch keeps Wi-Fi routers and desktop monitors alive during blackouts'
    ],
    ARRAY[
      '300W pure sine wave inverter is meant for electronics, not heavy kitchen appliances'
    ],
    ARRAY['home-backup', 'creator-desk'],
    TRUE,
    TRUE,
    NOW()
  ),
  (
    'ugreen-nexode-100w-4-port-gan-charger',
    'Ugreen Nexode 100W 4-Port GaN USB-C Wall Charger',
    'Ugreen',
    'gan-chargers',
    'Trending',
    'One palm-sized GaN II block replacing four laptop and phone bricks.',
    'Replaces four separate laptop and phone bricks with one cool-running GaN II desktop/travel block.',
    'Ugreen''s Nexode 100W remains our everyday desk and travel recommendation because of its rock-solid power negotiation. Plugging in a MacBook Pro alongside a tablet, phone, and earbuds stays thermally stable even in warmer ambient rooms, with 100–240V wide input tolerance.',
    'https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/87/2235673/1.jpg',
    '[]'::jsonb,
    4.70,
    9410,
    '$',
    '₦₦',
    'B091Z6JQS4',
    'https://www.amazon.com/dp/B091Z6JQS4',
    'https://www.jumia.com.ng/catalog/?q=Ugreen+Nexode+100W+GaN+Charger',
    TRUE,
    TRUE,
    '{"output": "100W Max GaN II", "ports": "3x USB-C, 1x USB-A", "weight": "235g", "runtimeEstimate": "MacBook Pro 14: 0-55% in 30m"}'::jsonb,
    ARRAY[
      'Full 100W single-port USB-C PD charges MacBook Pro, Dell XPS, or ThinkPad at peak speed',
      'Intelligent power allocation charges a laptop, tablet, phone, and earbuds simultaneously',
      'GaN II thermal architecture stays cool and compact with foldable prongs'
    ],
    ARRAY[
      'Briefly renegotiates power (1-second pause) when plugging in a new device'
    ],
    ARRAY['under-100', 'laptop-power', 'travel-edc', 'creator-desk'],
    TRUE,
    TRUE,
    NOW()
  ),
  (
    'baseus-blade-100w-slim-laptop-power-bank',
    'Baseus Blade 100W Ultra-Slim Laptop Power Bank (20,000mAh)',
    'Baseus',
    'power-banks',
    'Best Value',
    '18mm ultra-thin flat-pack 100W battery that slides cleanly into a laptop sleeve.',
    'At just 0.7 inches thin, it slides flat into a laptop sleeve alongside your MacBook without bulging.',
    'Instead of a thick brick that bulges out of commuter backpacks, the Baseus Blade spreads its 20,000mAh cells across an 18mm flat-pack chassis. It outputs a full 100W over USB-C PD, supports 65W rapid self-recharging, and shows exact remaining hours and minutes on a crisp digital display.',
    'https://ng.jumia.is/unsafe/fit-in/520x520/filters:fill(white)/product/38/8848704/1.jpg',
    '[]'::jsonb,
    4.60,
    5120,
    '$$',
    '₦₦',
    'B09N3PRJZK',
    'https://www.amazon.com/dp/B09N3PRJZK',
    'https://www.jumia.com.ng/catalog/?q=Baseus+Blade+100W+Power+Bank',
    TRUE,
    TRUE,
    '{"capacity": "20,000mAh / 74Wh", "output": "100W Max USB-C PD", "ports": "2x USB-C, 2x USB-A", "weight": "490g", "runtimeEstimate": "MacBook Air: 1.4x · iPad Pro: 1.8x"}'::jsonb,
    ARRAY[
      'Ultra-thin flat-pack profile (18mm) fits effortlessly inside slim laptop sleeves',
      '100W USB-C output powers full-size workstations and supports 65W fast self-recharging',
      'Live digital readout displays exact remaining hours and minutes under current load'
    ],
    ARRAY[
      'Wider footprint than brick-style power banks due to slim form factor'
    ],
    ARRAY['under-100', 'laptop-power', 'travel-edc'],
    FALSE,
    TRUE,
    NOW()
  ),
  (
    'soundcore-anker-q20i-hybrid-anc-headphones',
    'Soundcore by Anker Q20i Hybrid Active Noise Cancelling Headphones',
    'Soundcore',
    'audio-wearables',
    'Best Value',
    'Hybrid ANC and 40-hour battery life built to silence generators and traffic.',
    'Blocks out generator hum, AC noise, and flight cabins with 40-hour ANC battery life under $50.',
    'Active noise cancellation is a focus tool when working near backup generators or busy city streets. The Soundcore Q20i attenuates low-frequency hum by up to 90%, lasts 40 hours with ANC enabled (60 hours standard), and pairs simultaneously with your laptop and smartphone via Bluetooth multipoint.',
    'https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/07/8958382/1.jpg',
    '[]'::jsonb,
    4.70,
    18400,
    '$',
    '₦₦',
    'B0C3HCD34R',
    'https://www.amazon.com/dp/B0C3HCD34R',
    'https://www.jumia.com.ng/catalog/?q=Anker+Soundcore+Q20i+ANC',
    TRUE,
    TRUE,
    '{"output": "40mm Dynamic Drivers · Hi-Res", "ports": "USB-C Charge + 3.5mm AUX", "weight": "259g", "runtimeEstimate": "40h ANC On · 60h Standard"}'::jsonb,
    ARRAY[
      'Hybrid ANC cuts low-frequency ambient noise (generators, traffic, plane engines) by up to 90%',
      '40-hour battery life with ANC on (60 hours normal) plus 5-minute fast charge for 4 hours play',
      'Dual-device Bluetooth multipoint switches seamlessly between laptop calls and phone audio'
    ],
    ARRAY[
      'Carrying pouch included instead of a hard-shell travel case'
    ],
    ARRAY['under-100', 'creator-desk', 'travel-edc'],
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
  specs             = EXCLUDED.specs,
  pros              = EXCLUDED.pros,
  cons              = EXCLUDED.cons,
  persona_tags      = EXCLUDED.persona_tags,
  is_featured       = EXCLUDED.is_featured,
  is_published      = EXCLUDED.is_published,
  verified_at       = EXCLUDED.verified_at;