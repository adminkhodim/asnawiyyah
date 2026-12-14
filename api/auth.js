/**
 * api/auth.js - UPDATED
 * Disesuaikan dengan struktur Supabase yang sudah ada:
 *
 * - Tabel `refresh_tokens` di schema auth = INTERNAL Supabase, JANGAN disentuh
 * - Kita pakai tabel `user_tokens` sendiri (create via SQL di bawah)
 * - Tabel `users` = tabel custom kita (bukan auth.users)
 *
 * Jika tabel users belum punya kolom password_hash:
 *   ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);
 *   ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'admin';
 *   ALTER TABLE users ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';
 *
 * SQL buat tabel user_tokens:
 *   CREATE TABLE IF NOT EXISTS user_tokens (
 *     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *     user_id TEXT NOT NULL,
 *     token TEXT UNIQUE NOT NULL,
 *     revoked BOOLEAN DEFAULT false,
 *     expires_at TIMESTAMP NOT NULL,
 *     created_at TIMESTAMP DEFAULT now()
 *   );
 *   CREATE INDEX IF NOT EXISTS idx_user_tokens_token ON user_tokens(token);
 *   CREATE INDEX IF NOT EXISTS idx_user_tokens_user ON user_tokens(user_id);
 */

import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { createClient } from '@supabase/supabase-js';
import { withSecurityHeaders, withErrorHandler } from './middleware.js';
import { withRateLimit, RATE_LIMIT_CONFIG } from './redis-ratelimit.js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const JWT_SECRET  = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const JWT_EXPIRY  = '7d';
const REFRESH_EXPIRY_DAYS = 30;
const BCRYPT_ROUNDS = 10;

// ==================== HELPERS ====================

async function hashPassword(password) {
  if (!password || password.length < 6) throw new Error('Password minimal 6 karakter');
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

function generateTokens(userId, role, email) {
  const payload = { userId, role, email };
  const accessToken = jwt.sign(
    { ...payload, type: 'access' },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRY }
  );
  const refreshToken = jwt.sign(
    { ...payload, type: 'refresh' },
    JWT_SECRET,
    { expiresIn: `${REFRESH_EXPIRY_DAYS}d` }
  );
  return { accessToken, refreshToken };
}

function verifyToken(token) {
  try { return jwt.verify(token, JWT_SECRET); }
  catch { return null; }
}

function getTokenFromHeader(req) {
  const auth = req.headers.authorization || '';
  return auth.startsWith('Bearer ') ? auth.slice(7) : null;
}

// Simpan refresh token ke tabel user_tokens (tabel custom kita)
async function storeRefreshToken(userId, token) {
  const expiresAt = new Date(Date.now() + REFRESH_EXPIRY_DAYS * 86400 * 1000).toISOString();
  const { error } = await supabase.from('user_tokens').insert({
    user_id: String(userId),
    token,
    revoked: false,
    expires_at: expiresAt
  });
  if (error) console.warn('Gagal menyimpan refresh token (non-fatal):', error.message);
}

// Revoke refresh token
async function revokeToken(token) {
  const { error } = await supabase
    .from('user_tokens')
    .update({ revoked: true })
    .eq('token', token);
  if (error) console.warn('Gagal revoke token (non-fatal):', error.message);
}

// Cek apakah refresh token valid (ada, belum revoked, belum expired)
async function isRefreshTokenValid(token) {
  const { data, error } = await supabase
    .from('user_tokens')
    .select('id, revoked, expires_at')
    .eq('token', token)
    .single();
  if (error || !data) return false;
  if (data.revoked) return false;
  if (new Date(data.expires_at) < new Date()) return false;
  return true;
}

// ==================== LOGIN ====================

async function handleLogin(req, res) {
  try {
    const { email, password, role } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ status: 'error', message: 'Email dan password wajib diisi' });
    }
    if (password.length < 6) {
      return res.status(400).json({ status: 'error', message: 'Password minimal 6 karakter' });
    }

    // Cari user di tabel users
    // Kolom: user_id, email, name, phone, role, password_hash
    let query = supabase
      .from('users')
      .select('user_id, email, password_hash, role, name')
      .eq('email', email.toLowerCase().trim());

    // Filter role jika diberikan (di tabel users, role format: 'ADMIN', 'ASATIDZ', etc)
    if (role) query = query.eq('role', role.toUpperCase());

    const { data: user, error } = await query.single();

    // Pesan error yang sama untuk email/password salah (security)
    if (error || !user) {
      return res.status(401).json({ status: 'error', message: 'Email atau password salah' });
    }

    if (!user.password_hash) {
      return res.status(401).json({ status: 'error', message: 'Akun belum dikonfigurasi' });
    }

    const isValid = await verifyPassword(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ status: 'error', message: 'Email atau password salah' });
    }

    // Note: Tabel users tidak punya kolom 'status', hanya 'role'
    // Asumsi: semua user dengan role yang valid = aktif

    const { accessToken, refreshToken } = generateTokens(user.user_id, user.role, user.email);

    // Simpan refresh token ke user_tokens
    await storeRefreshToken(user.user_id, refreshToken);

    return res.status(200).json({
      status: 'success',
      data: {
        accessToken,
        refreshToken,
        expiresIn: JWT_EXPIRY,
        user: { user_id: user.user_id, email: user.email, role: user.role, name: user.name }
      }
    });
  } catch (err) {
    console.error('handleLogin error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Server error' });
  }
}

// ==================== LOGOUT ====================

async function handleLogout(req, res) {
  try {
    const token = getTokenFromHeader(req);
    if (!token) {
      return res.status(400).json({ status: 'error', message: 'Token tidak ditemukan' });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return res.status(401).json({ status: 'error', message: 'Token tidak valid' });
    }

    // Revoke semua token user ini jika logout dari semua device
    const logoutAll = req.body?.logoutAll === true;

    if (logoutAll) {
      await supabase
        .from('user_tokens')
        .update({ revoked: true })
        .eq('user_id', String(decoded.userId));
    } else {
      // Revoke hanya refresh token yang dikirim
      const refreshToken = req.body?.refreshToken;
      if (refreshToken) await revokeToken(refreshToken);
    }

    return res.status(200).json({ status: 'success', message: 'Logout berhasil' });
  } catch (err) {
    console.error('handleLogout error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Server error' });
  }
}

// ==================== VERIFY ====================

async function handleVerify(req, res) {
  try {
    const token = getTokenFromHeader(req);
    if (!token) {
      return res.status(401).json({ status: 'error', message: 'Token tidak ditemukan' });
    }

    const decoded = verifyToken(token);
    if (!decoded || decoded.type !== 'access') {
      return res.status(401).json({ status: 'error', message: 'Token tidak valid atau sudah expired' });
    }

    // Cek user masih ada di DB
    const { data: user, error } = await supabase
      .from('users')
      .select('user_id, email, role, name')
      .eq('user_id', decoded.userId)
      .single();

    if (error || !user) {
      return res.status(401).json({ status: 'error', message: 'Akun tidak ditemukan' });
    }

    return res.status(200).json({
      status: 'success',
      data: { user_id: user.user_id, email: user.email, role: user.role, name: user.name }
    });
  } catch (err) {
    console.error('handleVerify error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Server error' });
  }
}

// ==================== REFRESH ====================

async function handleRefresh(req, res) {
  try {
    const { refreshToken } = req.body || {};
    if (!refreshToken) {
      return res.status(400).json({ status: 'error', message: 'Refresh token wajib diisi' });
    }

    // Verifikasi signature dulu
    const decoded = verifyToken(refreshToken);
    if (!decoded || decoded.type !== 'refresh') {
      return res.status(401).json({ status: 'error', message: 'Refresh token tidak valid' });
    }

    // Cek di DB: belum revoked dan belum expired
    const isValid = await isRefreshTokenValid(refreshToken);
    if (!isValid) {
      return res.status(401).json({ status: 'error', message: 'Refresh token sudah tidak berlaku' });
    }

    // Cek user masih ada
    const { data: user, error } = await supabase
      .from('users')
      .select('user_id, email, role, name')
      .eq('user_id', decoded.userId)
      .single();

    if (error || !user) {
      return res.status(401).json({ status: 'error', message: 'Akun tidak ditemukan' });
    }

    // Revoke token lama (rotation)
    await revokeToken(refreshToken);

    // Buat token baru
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(user.user_id, user.role, user.email);
    await storeRefreshToken(user.user_id, newRefreshToken);

    return res.status(200).json({
      status: 'success',
      data: {
        accessToken,
        refreshToken: newRefreshToken,
        expiresIn: JWT_EXPIRY,
        user: { user_id: user.user_id, email: user.email, role: user.role, name: user.name }
      }
    });
  } catch (err) {
    console.error('handleRefresh error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Server error' });
  }
}

// ==================== ROUTER ====================

async function handler(req, res) {
  const path = req.url.split('?')[0];
  const method = req.method;

  if (path === '/api/auth/login'   && method === 'POST') return handleLogin(req, res);
  if (path === '/api/auth/logout'  && method === 'POST') return handleLogout(req, res);
  if (path === '/api/auth/verify'  && method === 'GET')  return handleVerify(req, res);
  if (path === '/api/auth/refresh' && method === 'POST') return handleRefresh(req, res);

  return res.status(404).json({ status: 'error', message: 'Endpoint tidak ditemukan' });
}

export default withSecurityHeaders(
  withErrorHandler(
    withRateLimit(RATE_LIMIT_CONFIG.auth.limit, RATE_LIMIT_CONFIG.auth.windowSeconds)(handler)
  )
);
