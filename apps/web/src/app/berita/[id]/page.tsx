"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { BannerSlider } from "@/components/BannerSlider";
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Share2,
} from "lucide-react";

interface BeritaDetail {
  id: string;
  judul: string;
  kategori: string;
  tanggal: string;
  ringkasan?: string;
  konten: string;
  gambar?: string;
  galeri?: { url: string; caption?: string }[];
  penulis?: string;
  views: number;
}

function formatTanggal(iso?: string): string {
  if (!iso) return "Terbaru";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function BeritaDetailContent() {
  const params = useParams<{ id: string }>();
  const slugOrId = params?.id || "";
  const [berita, setBerita] = useState<BeritaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [largeText, setLargeText] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey || !slugOrId) {
      setLoading(false);
      return;
    }

    const encoded = encodeURIComponent(slugOrId);
    const headers = { apikey: sbKey, Authorization: `Bearer ${sbKey}` };

    (async () => {
      try {
        let res = await fetch(
          `${sbUrl}/rest/v1/berita?slug=eq.${encoded}&limit=1`,
          { headers }
        );
        let rows = res.ok ? await res.json() : [];

        if (!Array.isArray(rows) || rows.length === 0) {
          res = await fetch(
            `${sbUrl}/rest/v1/berita?id=eq.${encoded}&limit=1`,
            { headers }
          );
          rows = res.ok ? await res.json() : [];
        }

        if (Array.isArray(rows) && rows.length > 0) {
          const item = rows[0];
          let galeri: { url: string; caption?: string }[] = [];
          const rawGaleri = item.galeri_json || item.gallery || item.galeri;
          if (Array.isArray(rawGaleri)) {
            galeri = rawGaleri.map((g: Record<string, string>) => ({
              url: g.url || g.image || g.gambar || "",
              caption: g.caption || g.judul || "",
            }));
          } else if (typeof rawGaleri === "string") {
            try {
              const parsed = JSON.parse(rawGaleri);
              if (Array.isArray(parsed)) {
                galeri = parsed.map((g: Record<string, string>) => ({
                  url: g.url || g.image || g.gambar || "",
                  caption: g.caption || g.judul || "",
                }));
              }
            } catch {
              galeri = [];
            }
          }

          setBerita({
            id: String(item.id),
            judul: String(item.judul || item.title || "Berita Pesantren"),
            kategori: String(item.kategori || "KEGIATAN").toUpperCase(),
            tanggal: formatTanggal(
              String(item.tanggal || item.created_at || "")
            ),
            ringkasan: String(item.ringkasan || ""),
            konten: String(item.isi || item.konten || item.ringkasan || ""),
            gambar: String(item.gambar_url || item.gambar || item.image || ""),
            galeri: galeri.filter((g) => g.url),
            penulis: String(item.penulis || "Tim Redaksi PPTQ Asnawiyyah"),
            views: Number(item.views || 0),
          });
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [slugOrId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-slate-500">
        Memuat artikel...
      </div>
    );
  }

  if (!berita) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">
          Berita tidak ditemukan
        </h1>
        <Link
          href="/berita"
          className="inline-block rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white"
        >
          Kembali ke Berita
        </Link>
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/berita"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex items-center gap-1.5">
            <span className="text-base font-extrabold text-emerald-800">
              Asnawiyyah<span className="text-emerald-600">News</span>
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (typeof navigator !== "undefined" && navigator.share) {
                navigator.share({ title: berita.judul, url: window.location.href });
              }
            }}
            aria-label="Bagikan"
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <Share2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Simpan"
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <Bookmark className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setLargeText((prev) => !prev)}
            className={`rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
              largeText
                ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            aA
          </button>
        </div>
      </div>

      {/* Banner Slider di bawah AsnawiyyahNews */}
      <div className="-mx-4 sm:-mx-6 lg:-mx-8">
        <BannerSlider />
      </div>

      {/* Meta & Title */}
      <div className="space-y-3">
        <p className="flex items-center gap-2 text-xs font-bold text-emerald-700">
          <span>{berita.kategori}</span>
          <span className="text-slate-300">•</span>
          <span className="inline-flex items-center gap-1 font-normal text-slate-500">
            <Calendar className="h-3.5 w-3.5" />
            {berita.tanggal}
          </span>
        </p>

        <h1 className="text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">
          {berita.judul}
        </h1>

        <div className="flex items-center gap-2.5 pt-1 text-xs text-slate-500">
          <span className="font-bold text-emerald-800">{berita.penulis}</span>
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          <span>•</span>
          <span className="inline-flex items-center gap-1">
            <Eye className="h-3.5 w-3.5" /> {berita.views} kali dibaca
          </span>
        </div>
      </div>

      {/* Main Image */}
      {berita.gambar && (
        <div className="overflow-hidden rounded-3xl bg-emerald-950 shadow-sm">
          <img
            src={berita.gambar}
            alt={berita.judul}
            referrerPolicy="no-referrer"
            className="max-h-[420px] w-full object-cover"
          />
        </div>
      )}

      {/* Ringkasan / Lead Quote */}
      {berita.ringkasan && (
        <div className="rounded-2xl border-l-4 border-emerald-600 bg-emerald-50/70 p-5 text-xs italic leading-relaxed text-slate-700 sm:text-sm">
          {berita.ringkasan.replace(/<[^>]+>/g, "")}
        </div>
      )}

      {/* Foto Tambahan di Tengah Artikel */}
      {berita.galeri && berita.galeri.length > 0 && (
        <div className="space-y-6">
          {berita.galeri.map((foto, idx) => (
            <figure key={`${foto.url}-${idx}`} className="space-y-2">
              <div className="overflow-hidden rounded-3xl bg-emerald-950 shadow-sm">
                <img
                  src={foto.url}
                  alt={foto.caption || berita.judul}
                  referrerPolicy="no-referrer"
                  className="max-h-[420px] w-full object-cover"
                />
              </div>
              {foto.caption && (
                <figcaption className="text-center text-xs italic text-slate-500">
                  {foto.caption}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      )}

      {/* Article Content */}
      <div
        className={`rounded-3xl border border-slate-200 bg-white p-6 leading-relaxed text-slate-700 shadow-xs sm:p-8 [&_p]:mb-4 [&_h1]:mb-4 [&_h1]:text-sm [&_h1]:leading-relaxed [&_strong]:font-bold [&_strong]:text-slate-900 [&_em]:italic [&_img]:mx-auto [&_img]:my-5 [&_img]:max-h-[520px] [&_img]:rounded-2xl [&_img]:shadow-md ${
          largeText ? "text-base" : "text-sm"
        }`}
        dangerouslySetInnerHTML={{
          __html: berita.konten.replace(
            /<img\s+/gi,
            '<img referrerpolicy="no-referrer" '
          ),
        }}
      />

      {/* Footer Share Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-600">Bagikan:</span>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(berita.judul)}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
          >
            WhatsApp
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
              typeof window !== "undefined" ? window.location.href : ""
            )}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
          >
            Facebook
          </a>
          <button
            type="button"
            onClick={() => {
              if (typeof navigator !== "undefined" && navigator.clipboard) {
                navigator.clipboard.writeText(window.location.href);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? "Tersalin" : "Salin"}</span>
          </button>
        </div>

        <Link
          href="/berita"
          className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
        >
          ← AsnawiyyahNews
        </Link>
      </div>
    </article>
  );
}

export default function BeritaDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-slate-500">
          Memuat artikel...
        </div>
      }
    >
      <BeritaDetailContent />
    </Suspense>
  );
}
