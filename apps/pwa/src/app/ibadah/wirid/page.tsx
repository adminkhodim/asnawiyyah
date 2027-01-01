"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Search, X } from "lucide-react";

const WIRID_CATEGORIES = [
  {
    id: "wirid-harian",
    title: "Wirid Harian",
    arabic: "الأوراد اليومية",
    count: "6 Bacaan",
    items: [
      "Wirid Ba'da Shalat Maktubah",
      "Dzikir & Doa Pagi Hari",
      "Dzikir & Doa Petang Hari",
      "Wirid Sebelum Tidur",
      "Wirid Bangun Tidur & Qiyamul Lail",
      "Dzikir Pembuka Pintu Rezeki",
    ],
  },
  {
    id: "shalawat",
    title: "Shalawat",
    arabic: "الصلوات المأثورة",
    count: "35 Bacaan",
    items: [
      "Shalawat Nariyah",
      "Shalawat Thibbil Qulub",
      "Shalawat Munjiyat",
      "Shalawat Badriyah",
      "Shalawat Fatih",
    ],
  },
  {
    id: "asmaul-husna",
    title: "Asmaul Husna",
    arabic: "الأسماء الحسنى",
    count: "3 Bacaan",
    items: ["99 Asmaul Husna Lengkap", "Doa Asmaul Husna", "Nazham Asmaul Husna"],
  },
  {
    id: "istighotsah",
    title: "Istighotsah & Mujahadah",
    arabic: "الاستغاثة والمجاهدة",
    count: "7 Bacaan",
    items: ["Istighotsah Kubro NU", "Mujahadah Malam Jumat", "Tawasul & Doa"],
  },
  {
    id: "ratib",
    title: "Ratib",
    arabic: "الرواتب المشهورة",
    count: "6 Bacaan",
    items: ["Ratib Al-Haddad", "Ratib Al-Atthas", "Ratib Al-Aydrus"],
  },
  {
    id: "hizib",
    title: "Hizib",
    arabic: "الأحزاب المباركة",
    count: "9 Bacaan",
    items: ["Hizib Nashor", "Hizib Bahar", "Hizib Nawawi"],
  },
  {
    id: "manaqib",
    title: "Manaqib Syekh Abdul Qadir",
    arabic: "مناقب الشيخ عبد القادر",
    count: "9 Bab Lengkap",
    href: "/ibadah/wirid/manaqib",
    items: [],
  },
  {
    id: "dalail",
    title: "Dala'ilul Khairat",
    arabic: "دلائل الخيرات",
    count: "13 Bacaan",
    items: ["Hizib Hari Senin – Ahad", "Doa Khatam Dala'ilul Khairat"],
  },
] as const;

export default function WiridHubPage() {
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState("Semua Kategori");
  const [modalItem, setModalItem] = useState<(typeof WIRID_CATEGORIES)[number] | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WIRID_CATEGORIES.filter((c) => {
      const matchCat = activeCat === "Semua Kategori" || c.title.includes(activeCat);
      const matchQ =
        !q || c.title.toLowerCase().includes(q) || c.arabic.includes(q);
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
          <span className="inline-block rounded-full bg-indigo-100 px-2.5 py-0.5 text-[9px] font-extrabold uppercase text-indigo-800">
            AMALIAH NAHDLIYIN
          </span>
          <h1 className="mt-0.5 text-sm font-bold text-slate-800">
            Kumpulan Wirid &amp; Dzikir
          </h1>
        </div>
      </div>

      <section className="space-y-2 rounded-3xl bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 p-4 text-white shadow-md">
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-full bg-indigo-500 px-2.5 py-0.5 text-[9px] font-extrabold uppercase">
            REFERENSI NU ONLINE
          </span>
          <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[9px] font-bold text-emerald-200">
            8 Kategori Utama
          </span>
        </div>
        <h2 className="text-base font-extrabold">
          Kumpulan Bacaan Wirid, Shalawat &amp; Dzikir
        </h2>
        <p
          dir="rtl"
          className="text-right font-[family-name:var(--font-arabic)] text-sm text-amber-200"
        >
          أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ
        </p>
      </section>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari wirid, shalawat, ratib, hizib, istighotsah..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs outline-none focus:border-indigo-500"
        />
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {["Semua Kategori", "Wirid Harian", "Shalawat", "Ratib", "Hizib", "Istighotsah", "Asmaul Husna", "Manaqib", "Dala'ilul Khairat"].map(
          (chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setActiveCat(chip)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[10px] font-bold ${
                activeCat === chip
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-200 bg-white text-slate-600"
              }`}
            >
              {chip}
            </button>
          )
        )}
      </div>

      <div className="space-y-2.5">
        {filtered.map((item) =>
          "href" in item && item.href ? (
            <Link
              key={item.id}
              href={item.href}
              className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-3.5 shadow-xs"
            >
              <div>
                <p className="font-[family-name:var(--font-arabic)] text-sm text-indigo-700">
                  {item.arabic}
                </p>
                <h3 className="text-xs font-extrabold text-slate-900">
                  {item.title}
                </h3>
                <span className="mt-1 inline-block rounded-full bg-indigo-100 px-2 py-0.5 text-[9px] font-bold text-indigo-700">
                  {item.count} · Buka Halaman Bacaan
                </span>
              </div>
              <ChevronRight className="h-4 w-4 text-indigo-600" />
            </Link>
          ) : (
            <button
              key={item.id}
              type="button"
              onClick={() => setModalItem(item)}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-3.5 text-left shadow-xs hover:border-indigo-300"
            >
              <div>
                <p className="font-[family-name:var(--font-arabic)] text-sm text-indigo-700">
                  {item.arabic}
                </p>
                <h3 className="text-xs font-extrabold text-slate-900">
                  {item.title}
                </h3>
                <span className="mt-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold text-slate-600">
                  {item.count} · Buka Daftar Isi
                </span>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </button>
          )
        )}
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
              className="w-full rounded-xl bg-indigo-600 py-2 text-xs font-bold text-white"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
