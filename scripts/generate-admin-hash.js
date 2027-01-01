#!/usr/bin/env node

/**
 * scripts/generate-admin-hash.js
 * Generate bcrypt hash untuk admin user pertama
 *
 * Jalankan: node scripts/generate-admin-hash.js
 */

const bcrypt = require('bcrypt');

const DEFAULT_PASSWORD = 'Admin@123';
const BCRYPT_ROUNDS = 10;

(async () => {
  try {
    console.log('🔐 Generating bcrypt hash...\n');
    const hash = await bcrypt.hash(DEFAULT_PASSWORD, BCRYPT_ROUNDS);

    console.log('Hash untuk password "Admin@123":');
    console.log('═══════════════════════════════════════════════════════════');
    console.log(hash);
    console.log('═══════════════════════════════════════════════════════════\n');

    console.log('📋 Gunakan hash ini di SQL INSERT:\n');
    console.log(`INSERT INTO users (email, password_hash, role, status)
VALUES (
  'admin@asnawiyyah.sch.id',
  '${hash}',
  'admin',
  'active'
)
ON CONFLICT (email) DO NOTHING;\n`);

    console.log('⚠️  JANGAN LUPA: Ganti password "Admin@123" setelah login pertama!\n');
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
})();
