"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { BannerCarousel } from "@/components/BannerCarousel";
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  CheckCircle2,
  Eye,
  Link2,
  Share2,
  UserPen,
} from "lucide-react";

interface BeritaDetail {
  id: string;
  judul: string;
  kategori: string;
  ringkasan: string;
  isi: string;
  gambar: string;
  views: number;
  tanggal: string;
  penulis: string;
}

type FontScale = "sm" | "md" | "lg";

type ContentBlock =
  | { type: "image"; src: string; caption?: string }
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string };

function parseRichBlocks(raw: string): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  // Split around <figure>...</figure> or standalone <img ...>
  const tokenRegex = /(<figure[\s\S]*?<\/figure>|<img[^>]+>)/gi;
  const segments = raw.split(tokenRegex);

  for (const seg of segments) {
    if (!seg || !seg.trim()) continue;
    if (/^<figure/i.test(seg) || /^<img/i.test(seg)) {
      const srcMatch = seg.match(/src=["']([^"']+)["']/i);
      const capMatch = seg.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i);
      const altMatch = seg.match(/alt=["']([^"']+)["']/i);
      if (srcMatch?.[1]) {
        blocks.push({
          type: "image",
          src: srcMatch[1],
          caption: (capMatch?.[1] || altMatch?.[1] || "")
            .replace(/<[^>]+>/g, "")
            .trim(),
        });
      }
      continue;
    }

    const lines = seg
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

    for (const line of lines) {
      if (line.startsWith("#")) {
        blocks.push({ type: "heading", text: line.replace(/^#+\s*/, "") });
      } else {
        blocks.push({ type: "paragraph", text: line });
      }
    }
  }
  return blocks;
}

function renderInlineFormatting(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-extrabold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={i} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
}

export default function BeritaDetailPage() {
  const params = useParams<{ id: string }>();
  const rawId = decodeURIComponent(String(params?.id || ""));

  const [item, setItem] = useState<BeritaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [imgError, setImgError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [fontScale, setFontScale] = useState<FontScale>("md");
  const [showFontMenu, setShowFontMenu] = useState(false);

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey || !rawId) {
      setLoading(false);
      return;
    }

    const encoded = encodeURIComponent(rawId);
    const headers = { apikey: sbKey, Authorization: `Bearer ${sbKey}` };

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
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })
              : "";
          setItem({
            id: String(row.id || rawId),
            judul: String(row.judul || row.title || "Berita Pesantren"),
            kategori: String(row.kategori || "Kegiatan").toUpperCase(),
            ringkasan: String(row.ringkasan || "").replace(/<[^>]+>/g, "").trim(),
            isi: String(row.isi || row.konten || row.ringkasan || ""),
            gambar: String(
              row.gambar_url || row.gambar || row.image || ""
            ).trim(),
            views: Number(row.views || 0),
            tanggal,
            penulis: String(
              row.penulis || row.author || "Tim Redaksi PPTQ Asnawiyyah"
            ),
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

  async function handleCopyOrShare() {
    if (!item || typeof window === "undefined") return;
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: item.judul, url: shareUrl });
        return;
      } catch {
        // Fallback below
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  }

  const blocks = item ? parseRichBlocks(item.isi) : [];
  const bodyTextClass =
    fontScale === "sm"
      ? "text-[13px] leading-relaxed"
      : fontScale === "lg"
        ? "text-[17px] leading-relaxed"
        : "text-[15px] leading-[1.8]";

  const currentUrl =
    typeof window !== "undefined" ? encodeURIComponent(window.location.href) : "";
  const shareTitle = item ? encodeURIComponent(item.judul) : "";

  return (
    <div className="space-y-3">
      <div className="sticky top-[60px] z-20 flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-white/95 px-3 py-2.5 shadow-xs backdrop-blur-md">
        <div className="flex items-center gap-2">
          <Link
            href="/berita"
            aria-label="Kembali ke AsnawiyyahNews"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
          <span className="text-xs font-black text-emerald-800">
            Asnawiyyah<span className="font-bold text-emerald-600">News</span>
          </span>
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
        </div>

        <div className="relative flex items-center gap-1">
          <button
            type="button"
            onClick={handleCopyOrShare}
            aria-label="Bagikan Artikel"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setBookmarked((b) => !b)}
            aria-label="Simpan ke Markah"
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              bookmarked
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${bookmarked ? "fill-emerald-700" : ""}`}
            />
          </button>
          <button
            type="button"
            onClick={() => setShowFontMenu((v) => !v)}
            className="flex h-8 items-center justify-center rounded-lg bg-slate-100 px-2 text-xs font-extrabold text-slate-700"
          >
            aA
          </button>

          {showFontMenu && (
            <div className="absolute right-0 top-10 z-30 w-44 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-lg">
              <p className="mb-1.5 text-[9px] font-extrabold uppercase tracking-wider text-slate-400">
                Ukuran Teks
              </p>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { key: "sm" as const, label: "A-" },
                  { key: "md" as const, label: "A" },
                  { key: "lg" as const, label: "A+" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setFontScale(opt.key);
                      setShowFontMenu(false);
                    }}
                    className={`rounded-lg py-1.5 text-xs font-bold ${
                      fontScale === opt.key
                        ? "bg-[#0f5c35] text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <BannerCarousel />

      {loading ? (
        <div className="space-y-3">
          <div className="h-44 animate-pulse rounded-2xl bg-white" />
          <div className="h-24 animate-pulse rounded-2xl bg-white" />
        </div>
      ) : !item ? (
        <div className="rounded-2xl border border-slate-100 bg-white p-6 text-center text-xs text-slate-500">
          Berita tidak ditemukan atau belum dapat dimuat.
        </div>
      ) : (
        <article className="space-y-4 rounded-3xl border border-slate-100 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
            <span className="rounded-full bg-[#e6f6ee] px-2.5 py-0.5 font-extrabold text-[#0f7a46]">
              {item.kategori}
            </span>
            {item.tanggal && (
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Calendar className="h-3 w-3" />
                {item.tanggal}
              </span>
            )}
          </div>

          <h1 className="text-lg font-extrabold leading-snug text-slate-900">
            {item.judul}
          </h1>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-2 font-bold text-slate-700">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
                <UserPen className="h-3.5 w-3.5" />
              </span>
              <span>{item.penulis}</span>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-slate-400">
              <Eye className="h-3.5 w-3.5" />
              {item.views} kali dibaca
            </span>
          </div>

          {item.gambar && !imgError && (
            <div className="aspect-video w-full overflow-hidden rounded-2xl bg-slate-100">
              <img
                src={item.gambar}
                alt={item.judul}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            </div>
          )}

          {item.ringkasan && (
            <blockquote className="rounded-r-2xl border-l-4 border-emerald-600 bg-emerald-50/60 p-3.5 text-xs italic leading-relaxed text-slate-700">
              {item.ringkasan}
            </blockquote>
          )}

          <div className={`space-y-3.5 text-justify text-slate-700 ${bodyTextClass}`}>
            {blocks.length > 0 ? (
              blocks.map((block, idx) => {
                if (block.type === "image") {
                  return (
                    <figure key={idx} className="my-3 space-y-1.5 text-center">
                      <img
                        src={block.src}
                        alt={block.caption || item.judul}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="mx-auto max-h-[420px] w-full rounded-2xl object-cover shadow-md"
                      />
                      {block.caption && (
                        <figcaption className="text-[11px] italic text-slate-500">
                          {block.caption}
                        </figcaption>
                      )}
                    </figure>
                  );
                }
                if (block.type === "heading") {
                  return (
                    <h2
                      key={idx}
                      className="pt-1 text-sm font-extrabold text-slate-900"
                    >
                      {renderInlineFormatting(block.text)}
                    </h2>
                  );
                }
                return <p key={idx}>{renderInlineFormatting(block.text)}</p>;
              })
            ) : (
              <p className="text-slate-400">Isi berita belum tersedia.</p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <a
                href={`https://wa.me/?text=${shareTitle}%20${currentUrl}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl bg-emerald-600 px-3 py-1.5 text-[10px] font-bold text-white"
              >
                WhatsApp
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${currentUrl}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl bg-[#1877F2] px-3 py-1.5 text-[10px] font-bold text-white"
              >
                Facebook
              </a>
              <button
                type="button"
                onClick={handleCopyOrShare}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-[10px] font-bold text-slate-700"
              >
                <Link2 className="h-3 w-3" />
                <span>{copied ? "Disalin" : "Salin"}</span>
              </button>
            </div>
            <Link
              href="/berita"
              className="rounded-xl bg-slate-100 px-3 py-1.5 text-[10px] font-bold text-slate-700"
            >
              ← AsnawiyyahNews
            </Link>
          </div>
        </article>
      )}
    </div>
  );
}
