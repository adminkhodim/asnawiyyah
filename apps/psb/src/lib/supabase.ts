import { DEFAULT_PROGRAMS, type ProgramItem } from "@/lib/psb-config";

const BADGE_CLASSES = [
  "bg-sky-600 text-white",
  "bg-emerald-600 text-white",
  "bg-slate-800 text-white",
  "bg-purple-700 text-white",
];

function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return { url: url.replace(/\/$/, ""), key };
}

function normalizeMediaUrl(rawUrl: string): string {
  const url = rawUrl.trim();
  if (!url) return "";

  // Google Drive -> lh3 direct CDN URL (sesuai standar desain.md)
  const driveIdMatch =
    url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    url.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
    url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (
    driveIdMatch &&
    (url.includes("drive.google.com") ||
      url.includes("docs.google.com") ||
      url.includes("googleusercontent.com"))
  ) {
    return `https://lh3.googleusercontent.com/d/${driveIdMatch[1]}`;
  }

  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  // Relative path -> asnawiyyah.or.id
  return `https://asnawiyyah.or.id/${url.replace(/^\/+/, "")}`;
}

/**
 * Mengambil URL gambar Banner Slider #3 (Tab: #ppdb / PENERIMAAN SANTRI BARU)
 * dari tabel `banner` Supabase untuk preview link share (Open Graph / WhatsApp).
 */
export async function fetchPsbBannerImage(): Promise<string> {
  const fallback = "https://psb.asnawiyyah.or.id/assets/img/og-banner.jpg";
  const env = getSupabaseEnv();
  if (!env) return fallback;

  try {
    const res = await fetch(
      `${env.url}/rest/v1/banner?status=eq.Aktif&order=urutan.asc`,
      {
        headers: {
          apikey: env.key,
          Authorization: `Bearer ${env.key}`,
        },
        next: { revalidate: 300 },
      }
    );
    if (!res.ok) return fallback;
    const list = await res.json();
    if (!Array.isArray(list) || list.length === 0) return fallback;

    const match =
      list.find((item: Record<string, unknown>) => {
        const target = String(
          item.target_aksi || item.link_url || item.url || ""
        ).toLowerCase();
        const title = String(
          item.nama_banner || item.judul || item.title || ""
        ).toLowerCase();
        return (
          target.includes("ppdb") ||
          title.includes("penerimaan santri baru") ||
          title.includes("psb")
        );
      }) || list[2]; // fallback ke urutan ke-3 (#3)

    const rawImg = String(
      match?.gambar_url || match?.gambar || match?.image || ""
    );
    const normalized = normalizeMediaUrl(rawImg);
    return normalized || fallback;
  } catch {
    return fallback;
  }
}

export async function fetchPublishedPrograms(): Promise<ProgramItem[]> {
  const env = getSupabaseEnv();
  if (!env) return DEFAULT_PROGRAMS;

  try {
    const res = await fetch(
      `${env.url}/rest/v1/programs?status=eq.published&order=sort_order.asc`,
      {
        headers: {
          apikey: env.key,
          Authorization: `Bearer ${env.key}`,
        },
        cache: "no-store",
      }
    );
    if (!res.ok) return DEFAULT_PROGRAMS;
    const list = await res.json();
    if (!Array.isArray(list) || list.length === 0) return DEFAULT_PROGRAMS;

    return list.map((item: Record<string, unknown>, idx: number) => {
      let highlights: string[] = [];
      if (Array.isArray(item.highlights_json)) {
        highlights = item.highlights_json.map(String);
      } else if (typeof item.highlights_json === "string") {
        try {
          const parsed = JSON.parse(item.highlights_json);
          if (Array.isArray(parsed)) highlights = parsed.map(String);
        } catch {
          // ignore parse error
        }
      }

      const rawId = String(item.id || `prog-${idx}`);
      const slug = rawId === "sd-islam" ? "sd-islam-unggulan" : rawId;
      const badge = String(item.badge || "Program");
      const badgeLower = badge.toLowerCase();
      const badgeClass = badgeLower.includes("putri")
        ? "bg-purple-700 text-white"
        : badgeLower.includes("putra")
        ? "bg-slate-800 text-white"
        : badgeLower.includes("sd")
        ? "bg-sky-600 text-white"
        : BADGE_CLASSES[idx % BADGE_CLASSES.length];

      return {
        id: rawId,
        badge,
        badgeClass,
        title: String(item.name || item.title || "Program Pesantren"),
        audience: String(item.audience || item.category || badge),
        desc: String(item.description || item.summary || ""),
        image: item.image
          ? String(item.image)
          : item.image_url
          ? String(item.image_url)
          : undefined,
        points: highlights.slice(0, 3),
        detailUrl: `https://asnawiyyah.or.id/pendidikan/${slug}`,
      };
    });
  } catch {
    return DEFAULT_PROGRAMS;
  }
}

export interface PpdbSubmitPayload {
  nama: string;
  nisn: string;
  wali: string;
  whatsapp: string;
  program: string;
  asal_sekolah?: string;
  alamat?: string;
  email?: string;
}

export interface PpdbStatusRecord {
  id: string;
  nama: string;
  nisn: string;
  wali: string;
  program: string;
  asal_sekolah: string;
  no_hp: string;
  status: string;
  hasil: string;
  tanggalDaftar: string;
}

/**
 * Mengirim pendaftaran baru ke tabel `pendaftar` Supabase (sama dengan Admin /ppdb).
 */
export async function submitPendaftaran(
  payload: PpdbSubmitPayload
): Promise<{ ok: true; record: Partial<PpdbStatusRecord> } | { ok: false; error: string }> {
  const env = getSupabaseEnv();
  if (!env) {
    return {
      ok: false,
      error: "Konfigurasi koneksi database belum tersedia.",
    };
  }

  const nisnClean = payload.nisn.replace(/\D/g, "");
  if (nisnClean.length < 5) {
    return {
      ok: false,
      error: "Nomor NISN harus berupa angka yang valid (minimal 5 digit).",
    };
  }

  const nowIso = new Date().toISOString();
  const waClean = payload.whatsapp.replace(/[^\d+]/g, "");

  // Selaras dengan mapping di apps/admin/src/app/ppdb/page.tsx
  const bodyVariants: Record<string, unknown>[] = [
    {
      nisn: nisnClean,
      nama: payload.nama.trim(),
      wali: payload.wali.trim(),
      nama_ortu_wali: payload.wali.trim(),
      no_wa: waClean,
      whatsapp: waClean,
      no_hp: waClean,
      program: payload.program.trim(),
      asal_sekolah: payload.asal_sekolah?.trim() || payload.program.trim(),
      alamat: payload.alamat?.trim() || "",
      email: payload.email?.trim() || "",
      status: "Pending",
      tanggal_daftar: nowIso,
    },
    {
      nisn: nisnClean,
      nama: payload.nama.trim(),
      nama_ortu_wali: payload.wali.trim(),
      no_hp: waClean,
      asal_sekolah: payload.asal_sekolah?.trim() || payload.program.trim(),
      alamat: payload.alamat?.trim() || "",
      email: payload.email?.trim() || "",
      status: "Pending",
      tanggal_daftar: nowIso,
    },
    {
      nisn: nisnClean,
      nama: payload.nama.trim(),
      wali: payload.wali.trim(),
      whatsapp: waClean,
      program: payload.program.trim(),
      status: "Pending",
      tanggal_daftar: nowIso,
    },
  ];

  let lastError = "Gagal menyimpan formulir pendaftaran.";

  for (const body of bodyVariants) {
    try {
      const res = await fetch(`${env.url}/rest/v1/pendaftar`, {
        method: "POST",
        headers: {
          apikey: env.key,
          Authorization: `Bearer ${env.key}`,
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const rows = await res.json().catch(() => []);
        const row = Array.isArray(rows) && rows[0] ? rows[0] : {};
        return {
          ok: true,
          record: {
            id: String(row.id || row.no_urut || ""),
            nama: payload.nama.trim(),
            nisn: nisnClean,
            wali: payload.wali.trim(),
            program: payload.program.trim(),
            status: String(row.status || "Pending"),
            tanggalDaftar: nowIso.slice(0, 10),
          },
        };
      }

      const errData = await res.json().catch(() => null);
      const msg = String(errData?.message || "");
      const code = String(errData?.code || "");

      // Duplicate NISN
      if (code === "23505" || msg.toLowerCase().includes("duplicate")) {
        return {
          ok: false,
          error:
            "NISN tersebut sudah terdaftar. Silakan cek status pendaftaran Anda pada tab Cek Status.",
        };
      }

      // Column mismatch (PGRST204 / 42703) -> try next compatible payload variant
      if (
        code === "PGRST204" ||
        code === "42703" ||
        msg.toLowerCase().includes("column")
      ) {
        lastError = msg || lastError;
        continue;
      }

      return {
        ok: false,
        error: msg || lastError,
      };
    } catch (err) {
      lastError =
        err instanceof Error ? err.message : "Terjadi kesalahan jaringan.";
      break;
    }
  }

  return { ok: false, error: lastError };
}

/**
 * Mencari status pendaftaran santri di tabel `pendaftar` berdasarkan NISN.
 */
export async function checkStatusPendaftaran(
  nisn: string
): Promise<
  | { ok: true; record: PpdbStatusRecord }
  | { ok: false; error: string }
> {
  const env = getSupabaseEnv();
  if (!env) {
    return {
      ok: false,
      error: "Konfigurasi koneksi database belum tersedia.",
    };
  }

  const nisnClean = nisn.replace(/\D/g, "");
  if (nisnClean.length < 5) {
    return {
      ok: false,
      error: "Masukkan minimal 5–10 digit NISN yang valid.",
    };
  }

  try {
    const res = await fetch(
      `${env.url}/rest/v1/pendaftar?nisn=eq.${encodeURIComponent(
        nisnClean
      )}&order=created_at.desc&limit=1`,
      {
        headers: {
          apikey: env.key,
          Authorization: `Bearer ${env.key}`,
        },
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return {
        ok: false,
        error: "Gagal memeriksa status pendaftaran. Coba beberapa saat lagi.",
      };
    }

    const rows = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) {
      return {
        ok: false,
        error:
          "Data pendaftar dengan NISN tersebut belum ditemukan. Pastikan NISN benar atau hubungi panitia.",
      };
    }

    const r = rows[0] as Record<string, unknown>;
    return {
      ok: true,
      record: {
        id: String(r.id || r.no_urut || ""),
        nama: String(r.nama || r.nama_lengkap || "-"),
        nisn: String(r.nisn || nisnClean),
        wali: String(r.wali || r.nama_ortu_wali || "-"),
        program: String(r.program || r.asal_sekolah || "-"),
        asal_sekolah: String(r.asal_sekolah || "-"),
        no_hp: String(r.no_wa || r.whatsapp || r.no_hp || r.telepon || "-"),
        status: String(r.status || "Pending"),
        hasil: String(r.hasil || ""),
        tanggalDaftar: String(
          r.tanggal_daftar || r.timestamp || r.created_at || ""
        ).slice(0, 10),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menghubungi server.",
    };
  }
}
