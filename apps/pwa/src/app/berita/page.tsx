"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Eye,
  Newspaper,
  PenTool,
  Search,
} from "lucide-react";

interface BeritaItem {
  id: string;
  routeKey: string;
  judul: string;
  kategori: string;
  ringkasan: string;
  gambar: string;
  views: number;
  tanggal: string;
  penulis: string;
}

const FILTER_TABS = [
  { label: "Semua", match: "ALL" },
  { label: "Dawuh Pengasuh", match: "Dawuh Pengasuh" },
  { label: "Kabar Alumni", match: "Alumni" },
  { label: "Warta Pondok", match: "Kegiatan" },
  { label: "Prestasi Santri", match: "Prestasi" },
  { label: "Artikel & Opini", match: "Artikel" },
  { label: "Kajian Keilmuan", match: "Kajian" },
  { label: "PSB", match: "PPDB" },
] as const;

export default function BeritaPage() {
  const [items, setItems] = useState<BeritaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<string>("ALL");
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

    fetch(
      `${sbUrl}/rest/v1/berita?status=eq.Publish&order=created_at.desc&limit=50`,
      {
        headers: {
          apikey: sbKey,
          Authorization: `Bearer ${sbKey}`,
        },
      }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((list) => {
        if (!mounted) return;
        if (Array.isArray(list)) {
          setItems(
            list.map((item: Record<string, unknown>, idx: number) => {
              const rawDate = String(item.tanggal || item.created_at || "");
              const parsed = rawDate ? new Date(rawDate) : null;
              const tanggal =
                parsed && !Number.isNaN(parsed.getTime())
                  ? parsed.toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })
                  : "";
              const rawBody = String(
                item.ringkasan || item.isi || item.konten || ""
              )
                .replace(/<[^>]+>/g, " ")
                .replace(/[#*_`]/g, "")
                .replace(/\s+/g, " ")
                .trim();

              const realId =
                item.id !== undefined && item.id !== null ? String(item.id) : "";
              const slug = item.slug ? String(item.slug).trim() : "";

              return {
                id: realId || slug || `berita-${idx}`,
                routeKey: slug || realId,
                judul: String(item.judul || item.title || "Berita Pesantren"),
                kategori: String(item.kategori || "Kegiatan").trim(),
                ringkasan:
                  rawBody.length > 130 ? `${rawBody.slice(0, 130)}...` : rawBody,
                gambar: String(
                  item.gambar_url || item.gambar || item.image || ""
                ).trim(),
                views: Number(item.views || 0),
                tanggal,
                penulis: String(
                  item.penulis || item.author || "Tim Redaksi PPTQ Asnawiyyah"
                ),
              };
            })
          );
        }
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchCat =
        activeTab === "ALL" ||
        item.kategori.toLowerCase().includes(activeTab.toLowerCase());
      const matchQuery =
        !q ||
        item.judul.toLowerCase().includes(q) ||
        item.ringkasan.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [items, activeTab, query]);

  const featured = filtered[0];
  const restItems = filtered.slice(1);

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-white px-3 py-2 shadow-xs">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            aria-label="Kembali ke Beranda"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[9px] font-extrabold uppercase text-emerald-700">
            <CheckCircle2 className="h-2.5 w-2.5" />
            Terverifikasi
          </span>
        </div>

        <div className="relative w-40">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari berita..."
            className="w-full rounded-full border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-[11px] text-slate-800 outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <div className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-xl border border-emerald-900/40 bg-[#0f5c35] px-2 py-1 text-white">
        {FILTER_TABS.map((tab) => {
          const active = tab.match === activeTab;
          return (
            <button
              key={tab.match}
              type="button"
              onClick={() => setActiveTab(tab.match)}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-bold transition ${
                active
                  ? "bg-white text-emerald-900 shadow-xs"
                  : "text-white/90 hover:bg-white/10"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="h-56 animate-pulse rounded-2xl bg-white" />
          <div className="h-24 animate-pulse rounded-2xl bg-white" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-100 bg-white p-6 text-center text-xs text-slate-500">
          Belum ada berita yang cocok dengan filter ini.
        </div>
      ) : (
        <div className="space-y-4">
          {featured && (
            <Link
              href={`/berita/${encodeURIComponent(featured.routeKey || featured.id)}`}
              className="block space-y-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs transition hover:border-emerald-200"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-slate-100">
                {featured.gambar && !brokenImages[featured.id] ? (
                  <img
                    src={featured.gambar}
                    alt={featured.judul}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBrokenImages((p) => ({ ...p, [featured.id]: true }))
                    }
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-emerald-300">
                    <Newspaper className="h-10 w-10" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                <span className="absolute left-2.5 top-2.5 rounded-full bg-emerald-700 px-2.5 py-0.5 text-[9px] font-black uppercase text-white">
                  {featured.kategori}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-slate-500">
                <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                  <PenTool className="h-2.5 w-2.5" />
                  {featured.penulis}
                </span>
                {featured.tanggal && <span>• {featured.tanggal}</span>}
                <span className="inline-flex items-center gap-0.5 font-bold text-emerald-600">
                  <Eye className="h-3 w-3" />
                  {featured.views}
                </span>
              </div>

              <h2 className="line-clamp-2 text-sm font-black leading-snug text-slate-900">
                {featured.judul}
              </h2>

              {featured.ringkasan && (
                <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                  {featured.ringkasan}
                </p>
              )}

              <p className="text-[11px] font-extrabold text-[#0f7a46]">
                Baca Selengkapnya →
              </p>
            </Link>
          )}

          {restItems.length > 0 && (
            <section className="space-y-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                  <span>Warta &amp; Artikel Lainnya</span>
                </h3>
                <span className="text-[10px] font-bold text-slate-400">
                  {restItems.length} Berita Lainnya
                </span>
              </div>

              <div className="space-y-2.5">
                {restItems.map((item) => {
                  const hasImg = Boolean(item.gambar && !brokenImages[item.id]);
                  return (
                    <Link
                      key={item.id}
                      href={`/berita/${encodeURIComponent(item.routeKey || item.id)}`}
                      className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-2.5 transition hover:border-emerald-200 hover:bg-emerald-50/40"
                    >
                      <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-200">
                        {hasImg ? (
                          <img
                            src={item.gambar}
                            alt={item.judul}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenImages((prev) => ({
                                ...prev,
                                [item.id]: true,
                              }))
                            }
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-emerald-400">
                            <Newspaper className="h-5 w-5" />
                          </div>
                        )}
                        <span className="absolute left-1.5 top-1.5 rounded-full bg-emerald-800/90 px-1.5 py-0.5 text-[7px] font-black uppercase text-white">
                          {item.kategori}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[9px] text-slate-400">
                          {item.tanggal && (
                            <span className="inline-flex items-center gap-0.5">
                              <Calendar className="h-2.5 w-2.5" />
                              {item.tanggal}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-0.5 font-bold text-emerald-600">
                            <Eye className="h-2.5 w-2.5" />
                            {item.views}
                          </span>
                        </div>
                        <h4 className="line-clamp-2 text-xs font-bold leading-snug text-slate-800">
                          {item.judul}
                        </h4>
                        <p className="truncate text-[10px] font-semibold text-emerald-700">
                          {item.penulis}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
