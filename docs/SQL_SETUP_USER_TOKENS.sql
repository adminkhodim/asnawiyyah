-- ============================================================
-- SQL SETUP: Jalankan ini di Supabase SQL Editor
-- Waktu: ~1 menit
-- ============================================================

-- 1. Buat tabel user_tokens (token management kustom kita)
--    CATATAN: Jangan sentuh tabel refresh_tokens (itu milik Supabase Auth)
CREATE TABLE IF NOT EXISTS user_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    TEXT NOT NULL,
  token      TEXT UNIQUE NOT NULL,
  revoked    BOOLEAN DEFAULT false,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_tokens_token  ON user_tokens(token);
CREATE INDEX IF NOT EXISTS idx_user_tokens_user   ON user_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_user_tokens_active ON user_tokens(user_id) WHERE revoked = false;

-- 2. Pastikan tabel users punya kolom yang dibutuhkan
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS role   VARCHAR(50) DEFAULT 'admin';
ALTER TABLE users ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';

-- 3. Insert admin user pertama (password: Admin@123 → ganti setelah login pertama!)
INSERT INTO users (email, password_hash, role, status)
VALUES (
  'admin@asnawiyyah.sch.id',
  '$2b$10$Ia2EQh1ZzG10iL1Ma5yuE.az2bXCGgoCztL24pNhCfjaXhx12/Sdq',
  'admin',
  'active'
)
ON CONFLICT (email) DO NOTHING;

-- 4. Verifikasi semua tabel siap
SELECT
  table_name,
  COUNT(*) as column_count
FROM information_schema.columns
WHERE table_name IN ('users','user_tokens','berita','banner','pendaftar_ppdb')
  AND table_schema = 'public'
GROUP BY table_name
ORDER BY table_name;
