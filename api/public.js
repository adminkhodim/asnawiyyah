/**
 * api/public.js - REFACTORED WITH ROUTER
 * Disesuaikan dengan nama tabel Supabase yang sudah ada:
 *   berita          → news
 *   banner          → banners
 *   pendaftar_ppdb  → PPDB registrations
 *   notifikasi      → notifications
 *
 * Router: Clean route pattern matching dengan parameter extraction
 */

import { createClient } from '@supabase/supabase-js';
import {
  withErrorHandler,
  withSecurityHeaders
} from './middleware.js';
import {
  withRateLimit,
  RATE_LIMIT_CONFIG
} from './redis-ratelimit.js';
import {
  validatePaginationParams,
  validateNISN,
  validatePPDBSubmission,
  handleValidationError
} from './validators.js';
import { createRouter, createHandler } from './router.js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// ==================== GAS FALLBACK ====================

async function fallbackToGAS(action, params = {}) {
  try {
    const gasUrl = process.env.GAS_WEB_APP_URL;
    if (!gasUrl) return null;
    const response = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, ...params })
    });
    if (!response.ok) return null;
    return await response.json();
  } catch (err) {
    console.error('GAS fallback error:', err.message);
    return null;
  }
}

// ==================== NEWS / BERITA ====================

async function handleGetNews(req, res) {
  try {
    const { limit, offset } = validatePaginationParams(
      req.query.limit,
      req.query.offset
    );
    const category = req.query.category || null;

    // Try Supabase (table: berita)
    let query = supabase
      .from('berita')
      .select(`
        news_id, slug, judul, ringkasan, isi,
        kategori, tanggal, penulis,
        gambar_url, foto_url, views, status
      `)
      .eq('status', 'Publish')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (category) query = query.eq('kategori', category);

    const { data, error } = await query;

    if (error) {
      console.warn('Supabase berita failed, GAS fallback:', error.message);
      const gas = await fallbackToGAS('getKabar', {});
      if (gas?.status === 'success') {
        return res.status(200).json({
          status: 'success',
          source: 'gas',
          data: gas.data?.slice(offset, offset + limit) || []
        });
      }
      throw error;
    }

    // Normalize image field (sama seperti logic di js/api.js)
    const normalized = (data || []).map(n => {
      let img = n.gambar_url || n.foto_url || '';
      if (!img && n.isi) {
        const m = String(n.isi).match(/<img[^>]+src=["']([^"']+)["']/i);
        if (m?.[1]) img = m[1];
      }
      return {
        news_id: n.news_id,
        slug: n.slug,
        judul: n.judul,
        ringkasan: n.ringkasan,
        kategori: n.kategori,
        tanggal: n.tanggal,
        penulis: n.penulis || 'Admin',
        gambar: img,
        views: Number(n.views) || 0
      };
    });

    return res.status(200).json({
      status: 'success',
      source: 'supabase',
      data: normalized
    });
  } catch (err) {
    console.error('handleGetNews error:', err.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil data berita'
    });
  }
}

// ==================== BANNER ====================

async function handleGetBanner(req, res) {
  try {
    // Try Supabase (table: banner)
    const { data, error } = await supabase
      .from('banner')
      .select(`
        id_banner, nama_banner, gambar_url,
        tipe_aksi, target_aksi, urutan, status
      `)
      .eq('status', 'Aktif')
      .order('urutan', { ascending: true });

    if (error) {
      console.warn('Supabase banner failed, GAS fallback:', error.message);
      const gas = await fallbackToGAS('getBanner', {});
      if (gas?.status === 'success') {
        return res.status(200).json({
          status: 'success',
          source: 'gas',
          data: gas.data || []
        });
      }
      throw error;
    }

    return res.status(200).json({
      status: 'success',
      source: 'supabase',
      data: (data || []).map(b => ({
        id: b.id_banner,
        nama: b.nama_banner,
        gambar: b.gambar_url,
        tipeAksi: b.tipe_aksi,
        targetAksi: b.target_aksi,
        urutan: b.urutan,
        status: b.status
      }))
    });
  } catch (err) {
    console.error('handleGetBanner error:', err.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil data banner'
    });
  }
}

// ==================== PPDB STATUS ====================

async function handleCheckPPDBStatus(req, res) {
  try {
    const nisn = validateNISN(req.query.nisn);

    // Try Supabase (table: pendaftar_ppdb) — hanya kolom non-sensitif (tanpa nomor WA)
    const { data, error } = await supabase
      .from('pendaftar_ppdb')
      .select('id, nisn, nama, wali, program, status, tanggal_daftar')
      .eq('nisn', nisn)
      .maybeSingle();

    if (error) {
      console.warn('Supabase PPDB failed, GAS fallback:', error.message);
      const gas = await fallbackToGAS('checkStatus', { nisn });
      if (gas?.status === 'success') {
        return res.status(200).json({ ...gas, source: 'gas' });
      }
      if (gas?.status === 'not_found') {
        return res.status(404).json({
          status: 'not_found',
          message: 'NISN tidak terdaftar'
        });
      }
      return res.status(500).json({
        status: 'error',
        message: 'Gagal mengecek status PPDB'
      });
    }

    if (!data) {
      // Fallback ke GAS jika data belum sempat tereplikasi
      const gas = await fallbackToGAS('checkStatus', { nisn });
      if (gas?.status === 'success') {
        return res.status(200).json({ ...gas, source: 'gas' });
      }
      return res.status(404).json({
        status: 'not_found',
        message: 'NISN tidak terdaftar'
      });
    }

    return res.status(200).json({
      status: 'success',
      source: 'supabase',
      data: {
        id: data.id,
        nisn: data.nisn,
        nama: data.nama,
        wali: data.wali,
        program: data.program,
        status: data.status || 'Pending',
        tanggalDaftar: data.tanggal_daftar || '-'
      }
    });
  } catch (err) {
    if (err.message.includes('NISN')) {
      return handleValidationError(res, err);
    }
    console.error('handleCheckPPDBStatus error:', err.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengecek status PPDB'
    });
  }
}

// ==================== PPDB SUBMIT ====================

async function handleSubmitPPDB(req, res) {
  try {
    // Validate all inputs
    const validated = validatePPDBSubmission(req.body);

    // Check duplicate NISN in Supabase
    const { data: existing } = await supabase
      .from('pendaftar_ppdb')
      .select('id')
      .eq('nisn', validated.nisn)
      .maybeSingle();

    if (existing) {
      return res.status(400).json({
        status: 'error',
        message: 'NISN sudah terdaftar sebelumnya'
      });
    }

    // Write to BOTH: Supabase + GAS (hybrid dual-write)
    const noUrut = Math.floor(1000 + Math.random() * 9000);
    const payload = {
      nisn: validated.nisn,
      nama: validated.nama,
      email: validated.email,
      no_hp: validated.noHp,
      alamat: validated.alamat,
      asal_sekolah: validated.asalSekolah,
      nama_ortu_wali: validated.namaOrtuWali,
      status: 'Menunggu',
      tanggal_daftar: new Date().toISOString(),
      no_urut: noUrut
    };

    // 1. Write to Supabase (primary)
    const { data, error } = await supabase
      .from('pendaftar_ppdb')
      .insert(payload)
      .select('id, nisn, nama, status, no_urut')
      .single();

    if (error) {
      console.warn('Supabase insert failed, trying GAS only:', error.message);
    }

    // 2. Write to GAS (backup) — fire and forget
    fallbackToGAS('submitPPDB', {
      nisn: validated.nisn,
      nama: validated.nama,
      email: validated.email,
      noHp: validated.noHp,
      alamat: validated.alamat,
      asalSekolah: validated.asalSekolah,
      namaOrtuWali: validated.namaOrtuWali
    }).catch(e => console.warn('GAS backup write failed:', e.message));

    if (error && !data) {
      return res.status(500).json({
        status: 'error',
        message: 'Gagal menyimpan pendaftaran'
      });
    }

    return res.status(201).json({
      status: 'success',
      message: 'Pendaftaran PPDB berhasil disimpan',
      data: data || { nisn: validated.nisn, nama: validated.nama, no_urut: noUrut }
    });
  } catch (err) {
    if (err.message.includes('NISN') || err.message.includes('Email') ||
        err.message.includes('Nama') || err.message.includes('valid')) {
      return handleValidationError(res, err);
    }
    console.error('handleSubmitPPDB error:', err.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal menyimpan pendaftaran'
    });
  }
}

// ==================== ROUTER SETUP ====================

const router = createRouter();

// News routes
router.get('/api/news', handleGetNews);

// Banner routes
router.get('/api/banner', handleGetBanner);

// PPDB routes
router.get('/api/ppdb/status', handleCheckPPDBStatus);
router.post('/api/ppdb', handleSubmitPPDB);

// Apply rate limiting and middleware
const baseHandler = createHandler(router);
const withMiddleware = withSecurityHeaders(
  withErrorHandler(
    withRateLimit(RATE_LIMIT_CONFIG.public.limit, RATE_LIMIT_CONFIG.public.windowSeconds)(baseHandler)
  )
);

export default withMiddleware;
