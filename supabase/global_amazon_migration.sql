-- ============================================================================
-- AmongPicks — Global Amazon Associates Migration
--   1. Adds `product_reviews` table (Community Ratings & Reviews)
--   2. Adds `contact_messages` table (/contact form inquiries)
--   3. Configures RLS + Data API GRANTs
--   4. Cleans existing `products` & `blog_posts` of regional/currency copy
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. COMMUNITY PRODUCT REVIEWS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.product_reviews (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_slug  TEXT NOT NULL,
  reviewer_name TEXT NOT NULL,
  rating        INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title         TEXT NOT NULL,
  comment       TEXT NOT NULL,
  is_approved   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_reviews_slug
  ON public.product_reviews (product_slug, is_approved, created_at DESC);

ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read approved product reviews" ON public.product_reviews;
CREATE POLICY "Public can read approved product reviews"
  ON public.product_reviews
  FOR SELECT
  TO anon, authenticated
  USING (is_approved = TRUE);

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON TABLE public.product_reviews TO anon, authenticated;
GRANT ALL ON TABLE public.product_reviews TO service_role;

-- ============================================================================
-- 2. CONTACT MESSAGES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  subject    TEXT NOT NULL,
  message    TEXT NOT NULL,
  is_read    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_created
  ON public.contact_messages (created_at DESC);

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "No public access to contact messages" ON public.contact_messages;
CREATE POLICY "No public access to contact messages"
  ON public.contact_messages
  FOR ALL
  TO anon, authenticated
  USING (FALSE)
  WITH CHECK (FALSE);

GRANT ALL ON TABLE public.contact_messages TO service_role;

-- ============================================================================
-- 3. GLOBALIZE `products` & `categories` (Remove Nigeria/Jumia & Currency Copy)
-- ============================================================================
ALTER TABLE public.products ALTER COLUMN amazon_url DROP NOT NULL;
ALTER TABLE public.products ALTER COLUMN jumia_url DROP NOT NULL;

UPDATE public.categories
SET
  description = CASE slug
    WHEN 'power-banks' THEN 'High-output USB-C PD battery packs bench-tested for laptops, phones, and reliable daily carry.'
    WHEN 'gan-chargers' THEN 'Compact multi-port Gallium Nitride wall chargers that power your laptop, tablet, and phone from one outlet.'
    WHEN 'power-stations' THEN 'Quiet LiFePO4 portable power stations engineered for home offices, travel, and solar backup.'
    WHEN 'creator-desk' THEN 'High-speed USB-C hubs, desktop power strips, and workstation docks built for clean cable setups.'
    WHEN 'audio-wearables' THEN 'Active noise-cancelling headphones and long-battery wireless audio tuned for focus and travel.'
    ELSE description
  END,
  seo_title = CASE slug
    WHEN 'power-banks' THEN 'Best Power Banks Tested for Laptops & Travel | AmongPicks'
    WHEN 'gan-chargers' THEN 'Best Multi-Port GaN Chargers Tested | AmongPicks'
    WHEN 'power-stations' THEN 'Best Portable Power Stations for Home & Remote Work | AmongPicks'
    WHEN 'creator-desk' THEN 'Best Creator Desk Gear & USB-C Hubs | AmongPicks'
    WHEN 'audio-wearables' THEN 'Best ANC Headphones & Focus Audio Gear | AmongPicks'
    ELSE seo_title
  END,
  seo_description = REPLACE(
    REPLACE(COALESCE(seo_description, description), ' across Amazon and Jumia', ' on Amazon'),
    'Jumia',
    'Amazon'
  );

-- Update persona tags (`under-100` -> `everyday-value`) & clean regional copy
UPDATE public.products
SET
  persona_tags = array_replace(persona_tags, 'under-100', 'everyday-value'),
  verdict_badge = CASE
    WHEN verdict_badge IN ('Editor''s Choice', 'Best Value', 'Trending', 'Heavy-Duty Pick') THEN verdict_badge
    ELSE 'Editor''s Choice'
  END,
  available_ng = FALSE,
  jumia_url = NULL,
  editorial_summary = REPLACE(
    REPLACE(editorial_summary, ' across Nigeria and beyond', ' for everyday carry'),
    'Jumia',
    'Amazon'
  ),
  review_body = REPLACE(
    REPLACE(review_body, ' across Nigeria and beyond', ' for everyday travel and desk setups'),
    'Jumia',
    'Amazon'
  );

-- ============================================================================
-- 4. GLOBALIZE `blog_posts` (Remove Nigeria/Jumia & Currency Copy)
-- ============================================================================
UPDATE public.blog_posts
SET
  slug = 'backup-power-remote-work-creator-setup-2026',
  title = 'How to Build an Uninterrupted Remote Work & Creator Power Setup in 2026',
  subtitle = 'Quiet, portable backup power strategies for routers, studio gear, and USB-C laptops.',
  excerpt = 'Stop relying on oversized, inefficient setups for a laptop and router. Here is how to layer a DC mini UPS, a 100W+ USB-C power bank, and a LiFePO4 station for uninterrupted client calls.',
  seo_title = 'Uninterrupted Remote Work Power Setup (2026 Guide) | AmongPicks',
  seo_description = 'Learn how to combine a LiFePO4 power station, 100W+ USB-C power bank, and DC router backup for silent remote work uptime.',
  content_html = '<h2>Why Single-Battery Setups Fall Short</h2><p>Most remote engineers and creators make the same mistake: they buy one oversized power station and plug everything—from their router to phone chargers—into AC wall outlets. Converting DC battery power to AC and back down to 12V or 20V USB-C wastes <strong>15% to 25%</strong> of your stored watt-hours as heat.</p><h2>The 3-Layer Zero-Downtime Stack</h2><ul><li><strong>Layer 1 — Always-On Internet (DC UPS):</strong> Keep your fiber or 5G router on a dedicated 12V Mini DC UPS so video calls never drop during brief outages.</li><li><strong>Layer 2 — USB-C Laptop Reserve:</strong> Pair a 100W–200W USB-C PD power bank directly with your laptop via Type-C for zero inverter loss.</li><li><strong>Layer 3 — Quiet Room Base (LiFePO4 Station):</strong> Use a fast-charging LiFePO4 power station for external monitors, studio lights, and workstations—recharging from 0% to 100% in 60 minutes from a wall outlet.</li></ul><blockquote><p>Pro tip: Always check battery chemistry before buying. LiFePO4 (LFP) cells survive 3,000+ daily charge cycles, while older lithium-ion packs degrade much faster.</p></blockquote>'
WHERE slug = 'blackout-proof-remote-work-power-setup-nigeria-2026';