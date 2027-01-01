"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Search, X } from "lucide-react";

const DOA_CATEGORIES = [
  { id: "keseharian", title: "Doa Keseharian", count: "8 Doa", items: ["Doa Bangun Tidur", "Doa Sebelum & Sesudah Makan", "Doa Keluar & Masuk Rumah", "Doa Sebelum Tidur"] },
  { id: "rezeki", title: "Doa Rezeki & Usaha", count: "6 Doa", items: ["Doa Memohon Rezeki Halal", "Doa Kelancaran Usaha", "Doa Pelunas Hutang"] },
  { id: "tolak-bala", title: "Doa Tolak Bala", count: "6 Doa", items: ["Doa Tolak Bala Lengkap", "Doa Berlindung dari Wabah", "Doa Keselamatan Dunia Akhirat"] },
  { id: "kesehatan", title: "Doa Kesehatan & Kesembuhan", count: "5 Doa", items: ["Doa Menjenguk Orang Sakit", "Doa Kesembuhan (Allahumma Rabban Nas)", "Doa Ketenangan Hati"] },
  { id: "shalat-wudhu", title: "Doa Shalat & Wudhu", count: "7 Doa", items: ["Doa Sebelum & Sesudah Wudhu", "Doa Setelah Adzan", "Doa Qunut & Sujud"] },
  { id: "safar", title: "Doa Safar (Perjalanan)", count: "5 Doa", items: ["Doa Naik Kendaraan", "Doa Perjalanan Jauh", "Doa Pulang dari Safar"] },
  { id: "ilmu", title: "Doa Penuntut Ilmu", count: "6 Doa", items: ["Doa Sebelum Belajar", "Doa Setelah Belajar", "Doa Kemudahan Menghafal Al-Qur'an"] },
  { id: "para-nabi", title: "Doa Para Nabi & Rasul", count: "7 Doa", items: ["Doa Nabi Adam AS", "Doa Nabi Ibrahim AS", "Doa Nabi Musa AS", "Doa Nabi Yunus AS"] },
  { id: "keluarga", title: "Pernikahan & Keluarga", count: "5 Doa", items: ["Doa Pengantin Baru", "Doa Memohon Keturunan Shalih", "Doa Untuk Kedua Orang Tua"] },
  { id: "khotmil", title: "Doa Acara & Khotmil Qur'an", count: "5 Doa", items: ["Doa Khotmil Qur'an", "Doa Penutup Majelis", "Doa Walimatul Ursy"] },
] as const;

export default function DoaHubPage() {
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState("Semua Kategori");
  const [modalItem, setModalItem] = useState<(typeof DOA_CATEGORIES)[number] | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DOA_CATEGORIES.filter((c) => {
      const matchCat = activeCat === "Semua Kategori" || c.title.includes(activeCat);
      const matchQ = !q || c.title.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [query, activeCat]);

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm">
        <Link
          href="/ibadah"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-700"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <ArrowLeft className="h-3.5 w-3.5" />
          </span>
          <span>Kembali</span>
        </Link>
        <div className="text-right leading-tight">
          <span className="inline-block rounded-full bg-orange-100 px-2.5 py-0.5 text-[9px] font-extrabold uppercase text-orange-800">
            AMALIAH NAHDLIYIN
          </span>
          <h1 className="mt-0.5 text-sm font-bold text-slate-800">
            Kumpulan Doa Harian &amp; Pilihan
          </h1>
        </div>
      </div>

      <section className="space-y-2 rounded-3xl bg-gradient-to-br from-amber-600 via-orange-600 to-slate-900 p-4 text-white shadow-md">
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[9px] font-extrabold uppercase text-emerald-950">
            REFERENSI NU ONLINE DOA
          </span>
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[9px] font-bold">
            10 Kategori Utama
          </span>
        </div>
        <h2 className="text-base font-extrabold">
          Himpunan Doa Ma&apos;tsur &amp; Doa Keseharian Santri
        </h2>
        <p
          dir="rtl"
          className="text-right font-[family-name:var(--font-arabic)] text-sm text-amber-200"
        >
          وَقَالَ رَبُّكُمُ ادْعُونِي أَسْتَجِبْ لَكُمْ
        </p>
      </section>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari doa keseharian, rezeki, kesehatan, tolak bala..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs outline-none focus:border-orange-500"
        />
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {["Semua Kategori", "Keseharian", "Rezeki", "Tolak Bala", "Kesehatan", "Shalat", "Safar", "Ilmu", "Nabi", "Keluarga"].map(
          (chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setActiveCat(chip)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[10px] font-bold ${
                activeCat === chip
                  ? "bg-orange-600 text-white"
                  : "border border-slate-200 bg-white text-slate-600"
              }`}
            >
              {chip}
            </button>
          )
        )}
      </div>

      <div className="space-y-2.5">
        {filtered.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setModalItem(item)}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-3.5 text-left shadow-xs hover:border-orange-300"
          >
            <div>
              <h3 className="text-xs font-extrabold text-slate-900">
                {item.title}
              </h3>
              <span className="mt-1 inline-block rounded-full bg-orange-50 px-2 py-0.5 text-[9px] font-bold text-orange-700">
                {item.count} · Buka Daftar Isi
              </span>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </button>
        ))}
      </div>

      {modalItem && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4">
          <div className="w-full max-w-[400px] space-y-3 rounded-3xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">
                {modalItem.title}
              </h3>
              <button
                type="button"
                onClick={() => setModalItem(null)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-700">
              {modalItem.items.map((it, i) => (
                <li
                  key={it}
                  className="rounded-xl bg-slate-50 px-3 py-2 font-semibold"
                >
                  {i + 1}. {it}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setModalItem(null)}
              className="w-full rounded-xl bg-orange-600 py-2 text-xs font-bold text-white"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
