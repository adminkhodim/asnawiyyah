"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Eye, Search } from "lucide-react";

interface BeritaItem {
  id: string;
  slug?: string;
  judul: string;
  kategori: string;
  tanggal: string;
  ringkasan: string;
  gambar?: string;
  penulis?: string;
  views: number;
}

const CATEGORIES = [
  "Semua",
  "Dawuh Pengasuh",
  "Kabar Alumni",
  "Warta Pondok",
  "Prestasi Santri",
  "Artikel & Opini",
  "Kajian Keilmuan",
  "PPDB",
];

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

export default function BeritaListPage() {
  const [items, setItems] = useState<BeritaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCat, setActiveCat] = useState("Semua");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

    fetch(`${sbUrl}/rest/v1/berita?status=eq.Publish&order=created_at.desc`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((list) => {
        if (!Array.isArray(list)) return;
        setItems(
          list.map((item: Record<string, unknown>, idx: number) => {
            const raw = String(item.ringkasan || item.isi || item.konten || "");
            const clean = raw.replace(/<[^>]+>/g, "").trim();
            return {
              id: String(item.id || idx),
              slug: item.slug ? String(item.slug) : undefined,
              judul: String(item.judul || item.title || "Berita Pesantren"),
              kategori: String(item.kategori || "KEGIATAN").toUpperCase(),
              tanggal: formatTanggal(
                String(item.tanggal || item.created_at || "")
              ),
              ringkasan:
                clean.length > 140 ? `${clean.slice(0, 140)}...` : clean,
              gambar: String(item.gambar_url || item.gambar || item.image || ""),
              penulis: String(item.penulis || "Tim Redaksi PPTQ Asnawiyyah"),
              views: Number(item.views || 0),
            };
          })
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = items.filter((it) => {
    const matchCat =
      activeCat === "Semua" ||
      it.kategori.toLowerCase().includes(activeCat.toLowerCase());
    const matchQuery =
      !query.trim() ||
      it.judul.toLowerCase().includes(query.toLowerCase()) ||
      it.ringkasan.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQuery;
  });

  const headline = filtered[0];
  const leftSide = filtered.slice(1, 3);
  const rightSide = filtered.slice(3, 5);
  const others = filtered.slice(5);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-extrabold tracking-tight text-emerald-800 sm:text-2xl">
              Asnawiyyah<span className="text-emerald-600">News</span>
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
              <CheckCircle2 className="h-3 w-3" />
              TERVERIFIKASI
            </span>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari berita..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-full border border-slate-200 bg-white py-2 pr-4 pl-9 text-xs outline-none focus:border-emerald-600"
          />
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto rounded-2xl bg-[#0d5434] p-2 text-xs font-bold text-emerald-100">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCat(cat)}
            className={`shrink-0 rounded-xl px-3.5 py-1.5 transition ${
              activeCat === cat
                ? "bg-white text-emerald-900 shadow-xs"
                : "hover:bg-white/10 hover:text-white"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="py-12 text-center text-sm text-slate-500">
          Memuat berita...
        </p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Tidak ada berita yang sesuai.
        </div>
      ) : (
        <>
          {/* Hero 3-Column Layout */}
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
            {/* Left Side (2 items) */}
            <div className="order-2 space-y-4 lg:order-1 lg:col-span-3">
              {leftSide.map((item) => (
                <Link
                  key={item.id}
                  href={`/berita/${item.slug || item.id}`}
                  className="group block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs transition hover:shadow-md"
                >
                  <div className="relative h-36 bg-emerald-950">
                    {item.gambar && (
                      <img
                        src={item.gambar}
                        alt={item.judul}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    )}
                    <span className="absolute top-2.5 left-2.5 rounded-md bg-emerald-700 px-2 py-0.5 text-[9px] font-bold text-white uppercase">
                      {item.kategori}
                    </span>
                  </div>
                  <div className="space-y-1.5 p-3.5">
                    <p className="flex items-center gap-2 text-[10px] text-slate-400">
                      <span>{item.tanggal}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3 w-3" /> {item.views}
                      </span>
                    </p>
                    <h3 className="line-clamp-2 text-xs font-bold leading-snug text-slate-900 group-hover:text-emerald-700">
                      {item.judul}
                    </h3>
                    <p className="line-clamp-1 text-[11px] text-slate-500">
                      {item.ringkasan}
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            {/* Center Headline */}
            {headline && (
              <div className="order-1 lg:order-2 lg:col-span-6">
                <Link
                  href={`/berita/${headline.slug || headline.id}`}
                  className="group block overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md"
                >
                  <div className="relative h-64 bg-emerald-950 sm:h-80">
                    {headline.gambar && (
                      <img
                        src={headline.gambar}
                        alt={headline.judul}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    )}
                    <span className="absolute top-4 left-4 rounded-lg bg-emerald-600 px-3 py-1 text-[10px] font-extrabold text-white uppercase">
                      {headline.kategori}
                    </span>
                  </div>
                  <div className="space-y-3 p-6">
                    <p className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <span className="font-bold text-emerald-700">
                        {headline.penulis}
                      </span>
                      <span>•</span>
                      <span>{headline.tanggal}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" /> {headline.views}
                      </span>
                    </p>
                    <h2 className="text-xl font-extrabold leading-snug text-slate-900 group-hover:text-emerald-700 sm:text-2xl">
                      {headline.judul}
                    </h2>
                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                      {headline.ringkasan}
                    </p>
                    <span className="inline-block text-xs font-bold text-emerald-700 group-hover:underline">
                      Baca Selengkapnya →
                    </span>
                  </div>
                </Link>
              </div>
            )}

            {/* Right Side (2 items) */}
            <div className="order-3 space-y-4 lg:col-span-3">
              {rightSide.map((item) => (
                <Link
                  key={item.id}
                  href={`/berita/${item.slug || item.id}`}
                  className="group block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs transition hover:shadow-md"
                >
                  <div className="relative h-36 bg-emerald-950">
                    {item.gambar && (
                      <img
                        src={item.gambar}
                        alt={item.judul}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    )}
                    <span className="absolute top-2.5 left-2.5 rounded-md bg-emerald-700 px-2 py-0.5 text-[9px] font-bold text-white uppercase">
                      {item.kategori}
                    </span>
                  </div>
                  <div className="space-y-1.5 p-3.5">
                    <p className="flex items-center gap-2 text-[10px] text-slate-400">
                      <span>{item.tanggal}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3 w-3" /> {item.views}
                      </span>
                    </p>
                    <h3 className="line-clamp-2 text-xs font-bold leading-snug text-slate-900 group-hover:text-emerald-700">
                      {item.judul}
                    </h3>
                    <p className="line-clamp-1 text-[11px] text-slate-500">
                      {item.ringkasan}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Warta & Artikel Lainnya */}
          {others.length > 0 && (
            <section className="space-y-5 pt-4">
              <div className="flex items-center justify-between border-t border-slate-200 pt-6">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Warta &amp; Artikel Lainnya
                  </h2>
                </div>
                <span className="text-xs font-semibold text-slate-400">
                  {others.length} Berita Lainnya
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {others.map((item) => (
                  <Link
                    key={item.id}
                    href={`/berita/${item.slug || item.id}`}
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="relative h-44 bg-emerald-950">
                      {item.gambar && (
                        <img
                          src={item.gambar}
                          alt={item.judul}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      )}
                      <span className="absolute top-3 left-3 rounded-md bg-emerald-700 px-2.5 py-0.5 text-[10px] font-bold text-white uppercase">
                        {item.kategori}
                      </span>
                    </div>
                    <div className="space-y-2 p-5">
                      <p className="flex items-center gap-2 text-[11px] text-slate-500">
                        <span>{item.tanggal}</span>
                        <span>•</span>
                        <span className="font-semibold text-emerald-700">
                          {item.penulis}
                        </span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3 w-3" /> {item.views}
                        </span>
                      </p>
                      <h3 className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 group-hover:text-emerald-700">
                        {item.judul}
                      </h3>
                      <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {item.ringkasan}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
