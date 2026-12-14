-- ============================================================
-- TAHAP 1: Supabase SQL Setup - CORRECTED
-- Disesuaikan dengan struktur tabel users yang sudah ada
-- ============================================================

-- STEP 1: Buat tabel user_tokens (token management kustom)
CREATE TABLE IF NOT EXISTS user_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    VARCHAR NOT NULL,  -- Reference ke users.user_id
  token      TEXT UNIQUE NOT NULL,
  revoked    BOOLEAN DEFAULT false,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT now()
);

-- Index untuk performa query
CREATE INDEX IF NOT EXISTS idx_user_tokens_token  ON user_tokens(token);
CREATE INDEX IF NOT EXISTS idx_user_tokens_user   ON user_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_user_tokens_active ON user_tokens(user_id) WHERE revoked = false;

-- ============================================================
-- STEP 2: Tambah kolom password_hash ke tabel users
-- ============================================================
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);

-- ============================================================
-- STEP 3: Update admin user dengan password hash
-- Email: admin@asnawiyyah.sch.id
-- Password: Admin@123 (WAJIB ganti setelah login pertama!)
-- Hash: $2b$10$Ia2EQh1ZzG10iL1Ma5yuE.az2bXCGgoCztL24pNhCfjaXhx12/Sdq
-- ============================================================
INSERT INTO users (user_id, email, name, phone, role, password_hash)
VALUES (
  'ADMIN-ASN-001',
  'admin@asnawiyyah.sch.id',
  'Administrator',
  '0000000000',
  'ADMIN',
  '$2b$10$Ia2EQh1ZzG10iL1Ma5yuE.az2bXCGgoCztL24pNhCfjaXhx12/Sdq'
)
ON CONFLICT (email) DO UPDATE SET password_hash = '$2b$10$Ia2EQh1ZzG10iL1Ma5yuE.az2bXCGgoCztL24pNhCfjaXhx12/Sdq';

-- ============================================================
-- STEP 4: Verifikasi setup
-- ============================================================
SELECT 'user_tokens table' as component, COUNT(*) as column_count FROM information_schema.columns WHERE table_name = 'user_tokens' AND table_schema = 'public'
UNION ALL
SELECT 'users table', COUNT(*) FROM information_schema.columns WHERE table_name = 'users' AND table_schema = 'public';

-- ============================================================
-- STEP 5: Verifikasi admin user
-- ============================================================
SELECT user_id, email, name, role, password_hash FROM users WHERE email = 'admin@asnawiyyah.sch.id';
