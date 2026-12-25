-- Skrip SQL untuk Mini-Game Kebun Sedulur 16 (TL 2016)
-- Jalankan sekali di Supabase Dashboard -> SQL Editor -> Run

-- 1. Kolom skor kebun di tabel alumni (konsisten dengan skor_uno & skor_athlete)
ALTER TABLE public.alumni
  ADD COLUMN IF NOT EXISTS skor_kebun integer NOT NULL DEFAULT 0;

-- 2. State kebun per alumni (1 baris per NIM)
CREATE TABLE IF NOT EXISTS public.kebun_alumni (
  nim text PRIMARY KEY,
  nama text NOT NULL,
  level integer NOT NULL DEFAULT 1 CHECK (level >= 1),
  exp integer NOT NULL DEFAULT 0 CHECK (exp >= 0),
  coins integer NOT NULL DEFAULT 500 CHECK (coins >= 0),
  mood integer NOT NULL DEFAULT 80 CHECK (mood BETWEEN 0 AND 100),
  guard_until timestamptz,
  feeds_today integer NOT NULL DEFAULT 0 CHECK (feeds_today BETWEEN 0 AND 2),
  last_feed_date date,
  -- 9 petak (3x3) JSON array
  plots jsonb NOT NULL DEFAULT '[]'::jsonb,
  -- Hasil panen & curian yang tersimpan (Gudang)
  storage jsonb NOT NULL DEFAULT '[]'::jsonb,
  -- Daftar mutasi yang pernah ditemukan ({ seedId, mutationId })
  gallery jsonb NOT NULL DEFAULT '[]'::jsonb,
  -- Item yang dipasang di Rak Pamer / lencana ScoreBoard
  showcase jsonb,
  -- Progress quest harian
  missions jsonb NOT NULL DEFAULT '[]'::jsonb,
  missions_date date,
  -- Terakhir kali pemain melihat rekap "Semalam di Kebunmu"
  last_recap_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. Log kunjungan, pupuk, pencurian, dan gonggongan Shiba
-- Dipakai untuk: rekap saat masuk kebun + validasi cooldown mencuri 1x/24 jam
CREATE TABLE IF NOT EXISTS public.kebun_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_nim text NOT NULL REFERENCES public.kebun_alumni(nim) ON DELETE CASCADE,
  actor_nim text NOT NULL,
  actor_nama text NOT NULL,
  action text NOT NULL CHECK (action IN ('fertilize', 'steal_ok', 'steal_bark', 'steal_locked')),
  plot_idx integer CHECK (plot_idx BETWEEN 0 AND 8),
  seed_id text,
  mutation_id text,
  note text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indeks untuk query log terbaru & cek cooldown 24 jam
CREATE INDEX IF NOT EXISTS idx_kebun_logs_owner_created
  ON public.kebun_logs (owner_nim, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_kebun_logs_steal_cooldown
  ON public.kebun_logs (actor_nim, owner_nim, action, created_at DESC)
  WHERE action IN ('steal_ok', 'steal_bark');

-- 4. Row Level Security (RLS)
-- Mengikuti pola tabel game portal saat ini (login NIM tanpa Supabase Auth JWT).
-- Catatan keamanan: untuk mencegah manipulasi di sisi klien, logika pencurian/mutasi/cooldown
-- idealnya dipindahkan ke fungsi RPC Postgres (SECURITY DEFINER) atau Edge Function.
ALTER TABLE public.kebun_alumni ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kebun_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all actions on kebun_alumni" ON public.kebun_alumni;
CREATE POLICY "Allow all actions on kebun_alumni"
  ON public.kebun_alumni FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all actions on kebun_logs" ON public.kebun_logs;
CREATE POLICY "Allow all actions on kebun_logs"
  ON public.kebun_logs FOR ALL USING (true) WITH CHECK (true);

-- 5. Aktifkan Realtime agar perubahan kebun teman langsung terbarui
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'kebun_alumni'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.kebun_alumni;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'kebun_logs'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.kebun_logs;
  END IF;
END $$;
