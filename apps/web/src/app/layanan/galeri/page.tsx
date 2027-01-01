"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Image as ImageIcon, X } from "lucide-react";

interface GaleriItem {
  id: string;
  judul: string;
  gambar?: string;
  kategori: string;
}

export default function GaleriPage() {
  const [items, setItems] = useState<GaleriItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCat, setActiveCat] = useState("Semua");
  const [selected, setSelected] = useState<GaleriItem | null>(null);

  useEffect(() => {
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

    fetch(`${sbUrl}/rest/v1/galeri?status=eq.Aktif&order=timestamp.desc`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!Array.isArray(data)) return;
        setItems(
          data.map((item: Record<string, unknown>, idx: number) => ({
            id: String(item.id || idx),
            judul: String(item.judul || item.caption || "Dokumentasi"),
            gambar: String(item.gambar_url || item.gambar || item.url || ""),
            kategori: String(item.kategori || "Kegiatan"),
          }))
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const categories = [
    "Semua",
    ...Array.from(new Set(items.map((it) => it.kategori).filter(Boolean))),
  ];

  const filtered =
    activeCat === "Semua"
      ? items
      : items.filter((it) => it.kategori === activeCat);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="text-[10px] font-bold tracking-wider text-emerald-700 uppercase">
              DOKUMENTASI PESANTREN
            </p>
            <h1 className="text-xl font-extrabold text-slate-900">
              Galeri Foto &amp; Video PPTQ Asnawiyyah
            </h1>
          </div>
        </div>
        <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 sm:inline-flex">
          <ImageIcon className="h-3.5 w-3.5" />
          <span>{items.length} Foto</span>
        </span>
      </div>

      {/* Filter Kategori */}
      {categories.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCat(cat)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                activeCat === cat
                  ? "bg-emerald-700 text-white shadow-2xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Grid 3 Kolom */}
      {loading ? (
        <p className="text-sm text-slate-500">Memuat galeri...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Belum ada foto dokumentasi.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelected(item)}
              className="group overflow-hidden rounded-3xl border border-slate-200 bg-white text-left shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative h-56 w-full overflow-hidden bg-emerald-950">
                {item.gambar && (
                  <img
                    src={item.gambar}
                    alt={item.judul}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                )}
                <span className="absolute top-3 left-3 rounded-full bg-black/60 px-3 py-1 text-[10px] font-bold text-white backdrop-blur-xs">
                  {item.kategori}
                </span>
              </div>
              <div className="p-4">
                <p className="line-clamp-2 text-xs font-bold text-slate-900">
                  {item.judul}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Video Highlight Kegiatan */}
      <section className="space-y-4 pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-emerald-600" />
            <h2 className="text-xs font-bold tracking-wider text-slate-700 uppercase">
              VIDEO HIGHLIGHT KEGIATAN
            </h2>
          </div>
          <a
            href="https://www.youtube.com/@pptqasnawiyyah"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
          >
            <span>Buka di YouTube</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
        <div className="relative aspect-video overflow-hidden rounded-3xl bg-slate-950 shadow-md">
          <iframe
            src="https://www.youtube.com/embed/Wwd8S9tDxCQ"
            title="Video Highlight Kegiatan PPTQ Asnawiyyah"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full"
          />
        </div>
      </section>

      {/* Ikuti Media Sosial Resmi */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-xs sm:p-8">
        <h2 className="text-sm font-extrabold text-slate-900">
          Ikuti Media Sosial Resmi PPTQ Asnawiyyah
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Dapatkan update dokumentasi foto &amp; video harian santri langsung
          dari official account kami:
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <a
            href="https://www.instagram.com/pptqasnawiyyah"
            target="_blank"
            rel="noreferrer"
            className="rounded-xl bg-gradient-to-r from-pink-600 to-rose-500 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:opacity-90"
          >
            Instagram
          </a>
          <a
            href="https://www.youtube.com/@pptqasnawiyyah"
            target="_blank"
            rel="noreferrer"
            className="rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-red-700"
          >
            YouTube
          </a>
          <a
            href="https://www.facebook.com/pptqasnawiyyah"
            target="_blank"
            rel="noreferrer"
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-blue-700"
          >
            Facebook
          </a>
        </div>
      </section>

      {/* Lightbox Modal */}
      {selected && (
        <div
          onClick={() => setSelected(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Tutup"
              className="absolute top-3 right-3 z-10 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
            >
              <X className="h-4 w-4" />
            </button>
            {selected.gambar && (
              <img
                src={selected.gambar}
                alt={selected.judul}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-full object-contain bg-slate-950"
              />
            )}
            <div className="p-4">
              <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                {selected.kategori}
              </span>
              <p className="mt-1.5 text-sm font-bold text-slate-900">
                {selected.judul}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
