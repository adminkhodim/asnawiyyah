"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, Eye, Share2 } from "lucide-react";

interface BeritaDetail {
  id: string;
  judul: string;
  kategori: string;
  isi: string;
  gambar: string;
  views: number;
  tanggal: string;
  penulis: string;
}

function stripHtmlToParagraphs(raw: string): string[] {
  return raw
    .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export default function BeritaDetailPage() {
  const params = useParams<{ id: string }>();
  const rawId = decodeURIComponent(String(params?.id || ""));

  const [item, setItem] = useState<BeritaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [imgError, setImgError] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey || !rawId) {
      setLoading(false);
      return;
    }

    const encoded = encodeURIComponent(rawId);
    const headers = {
      apikey: sbKey,
      Authorization: `Bearer ${sbKey}`,
    };

    (async () => {
      try {
        let res = await fetch(
          `${sbUrl}/rest/v1/berita?slug=eq.${encoded}&limit=1`,
          { headers }
        );
        let list = res.ok ? await res.json() : [];

        if (!Array.isArray(list) || list.length === 0) {
          res = await fetch(
            `${sbUrl}/rest/v1/berita?id=eq.${encoded}&limit=1`,
            { headers }
          );
          list = res.ok ? await res.json() : [];
        }

        if (!mounted) return;
        const row = Array.isArray(list) ? list[0] : null;
        if (row) {
          const rawDate = String(row.tanggal || row.created_at || "");
          const parsed = rawDate ? new Date(rawDate) : null;
          const tanggal =
            parsed && !Number.isNaN(parsed.getTime())
              ? parsed.toLocaleDateString("id-ID", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })
              : "";
          setItem({
            id: String(row.id || rawId),
            judul: String(row.judul || row.title || "Berita Pesantren"),
            kategori: String(row.kategori || "Kegiatan"),
            isi: String(row.isi || row.konten || row.ringkasan || ""),
            gambar: String(row.gambar_url || row.gambar || row.image || "").trim(),
            views: Number(row.views || 0),
            tanggal,
            penulis: String(row.penulis || row.author || "Redaksi Asnawiyyah"),
          });
        }
        setLoading(false);
      } catch {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [rawId]);

  async function handleShare() {
    if (!item || typeof window === "undefined") return;
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: item.judul, url: shareUrl });
        return;
      } catch {
        // Fallback to clipboard below
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }

  const paragraphs = item ? stripHtmlToParagraphs(item.isi) : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link
          href="/berita"
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs transition hover:border-emerald-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali</span>
        </Link>
        {item && (
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>{copied ? "Link Disalin" : "Bagikan"}</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="h-44 animate-pulse rounded-2xl bg-slate-200/70" />
          <div className="h-6 w-3/4 animate-pulse rounded bg-slate-200/70" />
          <div className="h-24 animate-pulse rounded-xl bg-slate-200/70" />
        </div>
      ) : !item ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center text-xs text-slate-500 shadow-xs">
          Berita tidak ditemukan atau belum dapat dimuat.
        </div>
      ) : (
        <article className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          {item.gambar && !imgError && (
            <img
              src={item.gambar}
              alt={item.judul}
              onError={() => setImgError(true)}
              className="max-h-60 w-full rounded-xl object-cover"
            />
          )}

          <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700">
              {item.kategori}
            </span>
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Eye className="h-3 w-3" />
              {item.views} dibaca
            </span>
          </div>

          <h1 className="text-base font-extrabold leading-snug text-slate-900">
            {item.judul}
          </h1>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-slate-100 pb-3 text-[11px] text-slate-500">
            {item.tanggal && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {item.tanggal}
              </span>
            )}
            <span>Oleh {item.penulis}</span>
          </div>

          <div className="space-y-2.5 text-[13px] leading-relaxed text-slate-700">
            {paragraphs.length > 0 ? (
              paragraphs.map((p, idx) => <p key={idx}>{p}</p>)
            ) : (
              <p className="text-slate-400">Isi berita belum tersedia.</p>
            )}
          </div>
        </article>
      )}
    </div>
  );
}
