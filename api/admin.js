/**
 * api/admin.js - REFACTORED WITH ROUTER
 * Disesuaikan dengan nama tabel Supabase yang sudah ada:
 *   berita          → news management
 *   banner          → banner management
 *   pendaftar_ppdb  → PPDB management
 *   notifikasi      → notification management
 *
 * Semua write operation: dual-write ke Supabase + GAS (backup)
 * Router: Clean route pattern matching dengan parameter extraction
 */

import { createClient } from '@supabase/supabase-js';
import {
  compose,
  withSecurityHeaders,
  withErrorHandler,
  requireAdmin
} from './middleware.js';
import {
  validateNews,
  validateBanner,
  validateBannerStatus,
  validatePaginationParams,
  handleValidationError
} from './validators.js';
import { createRouter, createHandler } from './router.js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// ==================== GAS DUAL-WRITE ====================

async function writeToGAS(action, params = {}) {
  try {
    const gasUrl = process.env.GAS_WEB_APP_URL;
    if (!gasUrl) return null;
    const res = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, ...params })
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.warn('GAS write error (non-fatal):', err.message);
    return null;
  }
}

// ==================== NEWS ENDPOINTS ====================

async function handleGetNewsList(req, res) {
  try {
    const { limit, offset } = validatePaginationParams(
      req.query.limit,
      req.query.offset
    );
    const status = req.query.status || null;

    let query = supabase
      .from('berita')
      .select('news_id, slug, judul, ringkasan, kategori, status, tanggal, penulis, views')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) query = query.eq('status', status);

    const { data, error } = await query;
    if (error) throw error;

    return res.status(200).json({
      status: 'success',
      data: data || [],
      pagination: { limit, offset }
    });
  } catch (err) {
    console.error('handleGetNewsList error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Gagal mengambil daftar berita' });
  }
}

async function handleCreateNews(req, res) {
  try {
    const validated = validateNews(req.body);

    // Auto-generate slug dari judul
    const slug = validated.judul
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim()
      + '-' + Date.now();

    const payload = {
      judul: validated.judul,
      slug,
      ringkasan: validated.ringkasan || '',
      isi: validated.isi,
      kategori: validated.kategori || 'Umum',
      status: validated.status || 'Draft',
      gambar_url: validated.gambar_url || '',
      penulis: validated.penulis || req.user.email,
      views: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // 1. Write to Supabase (primary)
    const { data, error } = await supabase
      .from('berita')
      .insert(payload)
      .select()
      .single();

    if (error) throw error;

    // 2. Write to GAS (backup) — fire and forget
    writeToGAS('saveBerita', {
      judul: payload.judul,
      isi: payload.isi,
      kategori: payload.kategori,
      status: payload.status,
      penulis: payload.penulis
    }).catch(e => console.warn('GAS backup write failed:', e.message));

    return res.status(201).json({
      status: 'success',
      message: 'Berita berhasil dibuat',
      data
    });
  } catch (err) {
    if (err.message.includes('valid') || err.message.includes('wajib')) {
      return handleValidationError(res, err);
    }
    console.error('handleCreateNews error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Gagal membuat berita' });
  }
}

async function handleUpdateNews(req, res) {
  try {
    const newsId = req.params.id;
    if (!newsId) {
      return res.status(400).json({ status: 'error', message: 'News ID tidak ditemukan' });
    }

    const validated = validateNews({ ...req.body, judul: req.body.judul || 'x', isi: req.body.isi || 'x' });

    const updateData = {};
    if (req.body.judul)      updateData.judul = validated.judul;
    if (req.body.ringkasan)  updateData.ringkasan = validated.ringkasan;
    if (req.body.isi)        updateData.isi = validated.isi;
    if (req.body.kategori)   updateData.kategori = validated.kategori;
    if (req.body.status)     updateData.status = validated.status;
    if (req.body.gambar_url !== undefined) updateData.gambar_url = validated.gambar_url;
    updateData.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('berita')
      .update(updateData)
      .eq('news_id', newsId)
      .select()
      .single();

    if (error) throw error;

    // Sync ke GAS (backup) — fire and forget
    writeToGAS('saveBerita', { news_id: newsId, ...updateData })
      .catch(e => console.warn('GAS sync failed:', e.message));

    return res.status(200).json({
      status: 'success',
      message: 'Berita berhasil diperbarui',
      data
    });
  } catch (err) {
    console.error('handleUpdateNews error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Gagal memperbarui berita' });
  }
}

async function handleDeleteNews(req, res) {
  try {
    const newsId = req.params.id;
    if (!newsId) {
      return res.status(400).json({ status: 'error', message: 'News ID tidak ditemukan' });
    }

    const { error } = await supabase
      .from('berita')
      .delete()
      .eq('news_id', newsId);

    if (error) throw error;

    return res.status(200).json({
      status: 'success',
      message: 'Berita berhasil dihapus'
    });
  } catch (err) {
    console.error('handleDeleteNews error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Gagal menghapus berita' });
  }
}

// ==================== BANNER ENDPOINTS ====================

async function handleGetBannerList(req, res) {
  try {
    const { limit, offset } = validatePaginationParams(
      req.query.limit,
      req.query.offset
    );

    const { data, error } = await supabase
      .from('banner')
      .select('*')
      .order('urutan', { ascending: true })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return res.status(200).json({ status: 'success', data: data || [] });
  } catch (err) {
    console.error('handleGetBannerList error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Gagal mengambil daftar banner' });
  }
}

async function handleCreateBanner(req, res) {
  try {
    const validated = validateBanner(req.body);

    const payload = {
      nama_banner: validated.nama_banner,
      gambar_url: validated.gambar_url,
      tipe_aksi: validated.tipe_aksi || 'url',
      target_aksi: validated.target_aksi || '',
      urutan: validated.urutan || 999,
      status: validated.status || 'Aktif',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // 1. Write to Supabase (primary)
    const { data, error } = await supabase
      .from('banner')
      .insert(payload)
      .select()
      .single();

    if (error) throw error;

    // 2. Write to GAS (backup)
    writeToGAS('saveBanner', payload)
      .catch(e => console.warn('GAS backup write failed:', e.message));

    return res.status(201).json({
      status: 'success',
      message: 'Banner berhasil dibuat',
      data
    });
  } catch (err) {
    if (err.message.includes('valid') || err.message.includes('wajib')) {
      return handleValidationError(res, err);
    }
    console.error('handleCreateBanner error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Gagal membuat banner' });
  }
}

async function handleUpdateBanner(req, res) {
  try {
    const bannerId = req.params.id;
    if (!bannerId) {
      return res.status(400).json({ status: 'error', message: 'Banner ID tidak ditemukan' });
    }

    const updateData = {};
    if (req.body.nama_banner) updateData.nama_banner = req.body.nama_banner;
    if (req.body.gambar_url)  updateData.gambar_url = req.body.gambar_url;
    if (req.body.tipe_aksi)   updateData.tipe_aksi = req.body.tipe_aksi;
    if (req.body.target_aksi) updateData.target_aksi = req.body.target_aksi;
    if (req.body.urutan !== undefined) updateData.urutan = req.body.urutan;
    if (req.body.status)      updateData.status = req.body.status;
    updateData.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('banner')
      .update(updateData)
      .eq('id_banner', bannerId)
      .select()
      .single();

    if (error) throw error;

    // Sync ke GAS
    writeToGAS('saveBanner', { id_banner: bannerId, ...updateData })
      .catch(e => console.warn('GAS sync failed:', e.message));

    return res.status(200).json({
      status: 'success',
      message: 'Banner berhasil diperbarui',
      data
    });
  } catch (err) {
    console.error('handleUpdateBanner error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Gagal memperbarui banner' });
  }
}

async function handleDeleteBanner(req, res) {
  try {
    const bannerId = req.params.id;
    if (!bannerId) {
      return res.status(400).json({ status: 'error', message: 'Banner ID tidak ditemukan' });
    }

    const { error } = await supabase
      .from('banner')
      .delete()
      .eq('id_banner', bannerId);

    if (error) throw error;

    // Sync ke GAS
    writeToGAS('deleteBanner', { id_banner: bannerId })
      .catch(e => console.warn('GAS sync failed:', e.message));

    return res.status(200).json({ status: 'success', message: 'Banner berhasil dihapus' });
  } catch (err) {
    console.error('handleDeleteBanner error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Gagal menghapus banner' });
  }
}

async function handleToggleBannerStatus(req, res) {
  try {
    const bannerId = req.params.id;
    const { status } = req.body;

    if (!bannerId || !status) {
      return res.status(400).json({ status: 'error', message: 'Banner ID dan status wajib diisi' });
    }

    validateBannerStatus(status);

    const { data, error } = await supabase
      .from('banner')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id_banner', bannerId)
      .select()
      .single();

    if (error) throw error;

    // Sync ke GAS
    writeToGAS('toggleBanner', { id_banner: bannerId, status })
      .catch(e => console.warn('GAS sync failed:', e.message));

    return res.status(200).json({
      status: 'success',
      message: 'Status banner berhasil diubah',
      data
    });
  } catch (err) {
    console.error('handleToggleBannerStatus error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Gagal mengubah status banner' });
  }
}

// ==================== PPDB ADMIN ====================

async function handleGetPPDBList(req, res) {
  try {
    const { limit, offset } = validatePaginationParams(
      req.query.limit,
      req.query.offset
    );
    const status = req.query.status || null;

    let query = supabase
      .from('pendaftar_ppdb')
      .select('*')
      .order('tanggal_daftar', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) query = query.eq('status', status);

    const { data, error } = await query;
    if (error) throw error;

    return res.status(200).json({
      status: 'success',
      data: data || [],
      pagination: { limit, offset }
    });
  } catch (err) {
    console.error('handleGetPPDBList error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Gagal mengambil data PPDB' });
  }
}

async function handleUpdatePPDBStatus(req, res) {
  try {
    const ppdbId = req.params.id;
    const { status, hasil } = req.body;

    const validStatuses = ['Menunggu', 'Lolos', 'Tidak Lolos'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ status: 'error', message: 'Status tidak valid' });
    }

    const { data, error } = await supabase
      .from('pendaftar_ppdb')
      .update({ status, hasil: hasil || '', updated_at: new Date().toISOString() })
      .eq('id', ppdbId)
      .select()
      .single();

    if (error) throw error;

    return res.status(200).json({
      status: 'success',
      message: 'Status PPDB berhasil diperbarui',
      data
    });
  } catch (err) {
    console.error('handleUpdatePPDBStatus error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Gagal memperbarui status PPDB' });
  }
}

// ==================== ROUTER SETUP ====================

const router = createRouter();

// News routes
router.get('/api/admin/news', handleGetNewsList);
router.post('/api/admin/news', handleCreateNews);
router.put('/api/admin/news/:id', handleUpdateNews);
router.delete('/api/admin/news/:id', handleDeleteNews);

// Banner routes
router.get('/api/admin/banner', handleGetBannerList);
router.post('/api/admin/banner', handleCreateBanner);
router.put('/api/admin/banner/:id', handleUpdateBanner);
router.delete('/api/admin/banner/:id', handleDeleteBanner);
router.patch('/api/admin/banner/:id/status', handleToggleBannerStatus);

// PPDB routes
router.get('/api/admin/ppdb', handleGetPPDBList);
router.patch('/api/admin/ppdb/:id/status', handleUpdatePPDBStatus);

// Wrap with middleware
const handler = createHandler(router);
const withMiddleware = compose(
  withSecurityHeaders,
  withErrorHandler,
  requireAdmin
);

export default async (req, res) => {
  return withMiddleware(handler)(req, res);
};
