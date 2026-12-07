-- ============================================================================
-- AmongPicks — Blog Posts PostgreSQL Schema, RLS, Grants & Seed Articles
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

CREATE TABLE IF NOT EXISTS public.blog_posts (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                  TEXT NOT NULL UNIQUE,
  title                 TEXT NOT NULL,
  subtitle              TEXT,
  excerpt               TEXT NOT NULL,
  content_html          TEXT NOT NULL,

  cover_image_url       TEXT,
  gallery_urls          JSONB NOT NULL DEFAULT '[]'::jsonb,
  video_url             TEXT,

  category_slug         TEXT NOT NULL DEFAULT 'buying-guides',
  tags                  TEXT[] NOT NULL DEFAULT '{}',
  author_name           TEXT NOT NULL DEFAULT 'AmongPicks Editorial Lab',
  read_time_minutes     INTEGER NOT NULL DEFAULT 3 CHECK (read_time_minutes >= 1),

  seo_title             TEXT,
  seo_description       TEXT,
  related_product_slugs TEXT[] NOT NULL DEFAULT '{}',

  is_featured           BOOLEAN NOT NULL DEFAULT FALSE,
  is_published          BOOLEAN NOT NULL DEFAULT TRUE,
  published_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_blog_posts_slug ON public.blog_posts (slug);
CREATE INDEX IF NOT EXISTS idx_blog_posts_published ON public.blog_posts (is_published, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_posts_category ON public.blog_posts (category_slug);
CREATE INDEX IF NOT EXISTS idx_blog_posts_featured ON public.blog_posts (is_featured) WHERE is_published = TRUE;
CREATE INDEX IF NOT EXISTS idx_blog_posts_tags ON public.blog_posts USING GIN (tags);

DROP TRIGGER IF EXISTS trg_blog_posts_updated_at ON public.blog_posts;
CREATE TRIGGER trg_blog_posts_updated_at
  BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY & DATA API GRANTS
-- ============================================================================
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read published blog posts" ON public.blog_posts;
CREATE POLICY "Public can read published blog posts"
  ON public.blog_posts
  FOR SELECT
  TO anon, authenticated
  USING (is_published = TRUE);

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON TABLE public.blog_posts TO anon, authenticated;
GRANT ALL ON TABLE public.blog_posts TO service_role;

-- ============================================================================
-- SEED ARTICLES (2 High-Converting Tech & Power Editorial Guides)
-- ============================================================================
INSERT INTO public.blog_posts (
  slug,
  title,
  subtitle,
  excerpt,
  content_html,
  cover_image_url,
  gallery_urls,
  video_url,
  category_slug,
  tags,
  author_name,
  read_time_minutes,
  seo_title,
  seo_description,
  related_product_slugs,
  is_featured,
  is_published,
  published_at
)
VALUES
  (
    'blackout-proof-remote-work-power-setup-nigeria-2026',
    'How to Build a Blackout-Proof Remote Work & Creator Setup in 2026',
    'Quiet, fuel-free backup power strategies for Starlink, fiber routers, and USB-C laptops.',
    'Stop burning noisy generator fuel for a single laptop and router. Here is how to layer a Mini DC UPS, a 100W+ USB-C power bank, and a LiFePO4 station for uninterrupted client calls.',
    '<h2>Why Single-Battery Setups Fail During Long Outages</h2><p>Most remote engineers and creators make the same mistake: they buy one oversized power station and plug everything—from their router to phone chargers—into AC wall outlets. Converting DC battery power to 220V AC and back down to 12V or 20V USB-C wastes <strong>15% to 25%</strong> of your stored watt-hours as heat.</p><h2>The 3-Layer Zero-Downtime Stack</h2><ul><li><strong>Layer 1 — Always-On Internet (DC UPS):</strong> Keep your Fiber ONT or 5G router on a dedicated 12V Mini DC UPS so Zoom and Slack never drop during switchover.</li><li><strong>Layer 2 — USB-C Laptop Reserve:</strong> Pair a 100W–200W USB-C PD power bank directly with your MacBook or ultrabook via Type-C for zero inverter loss.</li><li><strong>Layer 3 — Quiet Room Base (LiFePO4 Station):</strong> Use a fast-charging LiFePO4 power station for external monitors, Starlink, and studio lights—recharging from 0% to 100% in 60 minutes when grid power returns.</li></ul><blockquote><p>Pro tip: Always check battery chemistry before buying. LiFePO4 (LFP) cells survive 3,000+ daily charge cycles, while older lithium-ion packs degrade far faster in warm rooms.</p></blockquote>',
    'https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/85/6514162/1.jpg',
    '["https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/99/6174914/1.jpg"]'::jsonb,
    NULL,
    'power-resilience',
    ARRAY['blackout-backup', 'remote-work', 'lifepo4', 'starlink'],
    'AmongPicks Editorial Lab',
    4,
    'Blackout-Proof Remote Work Power Setup (2026 Guide) | AmongPicks',
    'Learn how to combine a LiFePO4 power station, 100W+ USB-C power bank, and DC router backup for silent, fuel-free remote work uptime.',
    ARRAY['ecoflow-river-2-portable-power-station', 'anker-prime-20000mah-200w-power-bank'],
    TRUE,
    TRUE,
    NOW()
  ),
  (
    'gan-chargers-vs-traditional-laptop-bricks-explained',
    'GaN Chargers vs. Bulky Laptop Bricks: What Actually Matters in 2026',
    'Why Gallium Nitride adapters run cooler, handle fluctuating voltage better, and declutter your bag.',
    'One 100W 4-port GaN charger can replace your MacBook brick, phone adapter, and earbud charger. Here is what our thermal and wattage load tests revealed.',
    '<h2>What Gallium Nitride (GaN) Changes</h2><p>Traditional silicon chargers waste energy as heat once you push past 65W, forcing manufacturers to build heavy, oversized plastic bricks. <strong>Gallium Nitride (GaN)</strong> switches power far more efficiently, shrinking a 100W multi-port charger to the size of a deck of cards.</p><h2>3 Specs to Check Before Buying</h2><ol><li><strong>Single-Port Peak Output:</strong> Make sure at least one USB-C port delivers 65W–100W individually—not just 100W combined across 4 slow ports.</li><li><strong>Wide 100V–240V Input:</strong> Essential if you travel internationally or plug into regional grids and inverters with mild voltage swings.</li><li><strong>Thermal Sensor Protection:</strong> Quality GaN II bricks actively monitor internal heat so they stay reliable in warm ambient rooms without throttling.</li></ol><p>If you carry both a laptop and a phone daily, upgrading to a verified 100W GaN charger is the single highest-value desk and travel upgrade you can make.</p>',
    'https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/87/2235673/1.jpg',
    '["https://ng.jumia.is/unsafe/fit-in/520x520/filters:fill(white)/product/60/6952914/1.jpg"]'::jsonb,
    NULL,
    'buying-guides',
    ARRAY['gan-chargers', 'usb-c-pd', 'travel-edc'],
    'AmongPicks Editorial Lab',
    3,
    'GaN Chargers vs. Traditional Laptop Bricks (2026 Lab Guide) | AmongPicks',
    'Understand 100W GaN II fast charging, thermal safety, and multi-port USB-C PD splitting before buying your next charger.',
    ARRAY['ugreen-nexode-100w-4-port-gan-charger', 'oraimo-traveler-20000mah-fast-charging-power-bank'],
    FALSE,
    TRUE,
    NOW() - INTERVAL '2 days'
  )
ON CONFLICT (slug) DO UPDATE SET
  title                 = EXCLUDED.title,
  subtitle              = EXCLUDED.subtitle,
  excerpt               = EXCLUDED.excerpt,
  content_html          = EXCLUDED.content_html,
  cover_image_url       = EXCLUDED.cover_image_url,
  gallery_urls          = EXCLUDED.gallery_urls,
  video_url             = EXCLUDED.video_url,
  category_slug         = EXCLUDED.category_slug,
  tags                  = EXCLUDED.tags,
  author_name           = EXCLUDED.author_name,
  read_time_minutes     = EXCLUDED.read_time_minutes,
  seo_title             = EXCLUDED.seo_title,
  seo_description       = EXCLUDED.seo_description,
  related_product_slugs = EXCLUDED.related_product_slugs,
  is_featured           = EXCLUDED.is_featured,
  is_published          = EXCLUDED.is_published;