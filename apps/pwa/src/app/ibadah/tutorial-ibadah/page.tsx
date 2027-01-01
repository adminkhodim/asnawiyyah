"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Search, X } from "lucide-react";

const TUTORIAL_CHAPTERS = [
  { id: "thaharah", title: "Bab Thaharah (Bersuci)", count: "6 Materi", items: ["Macam-Macam Air & Najis", "Tata Cara Wudhu Sempurna", "Hal-Hal yang Membatalkan Wudhu", "Mandi Wajib (Janabah)", "Tayamum"] },
  { id: "shalat-fardhu", title: "Tata Cara Shalat Fardhu", count: "7 Materi", items: ["Syarat Sah & Syarat Wajib Shalat", "Rukun Qalbi, Qauli, & Fi'li", "Bacaan Niat, Iftitah, & Ruku'", "I'tidal, Sujud, & Duduk Tasyahud"] },
  { id: "shalat-sunnah", title: "Shalat Sunnah & Nawafil", count: "8 Materi", items: ["Shalat Rawatib", "Shalat Dhuha", "Shalat Tahajud & Witir", "Shalat Hajat & Istikharah"] },
  { id: "sujud", title: "Panduan Sujud Khusus", count: "4 Materi", items: ["Sujud Sahwi", "Sujud Tilawah", "Sujud Syukur"] },
  { id: "berjamaah", title: "Shalat Berjamaah & Masbuq", count: "5 Materi", items: ["Tata Cara Shalat Berjamaah", "Panduan Makmum Masbuq", "Adab Imam & Makmum"] },
  { id: "safar", title: "Shalat Safar (Jamak & Qashar)", count: "5 Materi", items: ["Syarat Jamak Taqdim & Ta'khir", "Syarat Qashar Shalat", "Niat Jamak Qashar"] },
  { id: "jenazah", title: "Perawatan & Shalat Jenazah", count: "5 Materi", items: ["Memandikan & Mengkafani", "Tata Cara Shalat Jenazah (4 Takbir)", "Menguburkan Jenazah"] },
  { id: "puasa", title: "Panduan Puasa Fardhu & Sunnah", count: "6 Materi", items: ["Rukun & Syarat Puasa Ramadhan", "Hal-Hal yang Membatalkan Puasa", "Puasa Sunnah Senin-Kamis & Ayyamul Bidh"] },
] as const;

export default function TutorialIbadahPage() {
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState("Semua Bab");
  const [modalItem, setModalItem] = useState<(typeof TUTORIAL_CHAPTERS)[number] | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TUTORIAL_CHAPTERS.filter((c) => {
      const matchCat = activeCat === "Semua Bab" || c.title.includes(activeCat);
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
          <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[9px] font-extrabold uppercase text-emerald-800">
            FIKIH SYAFI&apos;IYYAH
          </span>
          <h1 className="mt-0.5 text-sm font-bold text-slate-800">
            Tutorial &amp; Panduan Ibadah Santri
          </h1>
        </div>
      </div>

      <section className="space-y-2 rounded-3xl bg-gradient-to-br from-[#0d6b3d] via-[#0f5c35] to-slate-900 p-4 text-white shadow-md">
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-[9px] font-extrabold uppercase">
            FIKIH IBADAH SANTRI
          </span>
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[9px] font-bold">
            8 Bab Panduan Praktis
          </span>
        </div>
        <h2 className="text-base font-extrabold">
          Panduan Praktis Tata Cara &amp; Rukun Ibadah
        </h2>
        <p
          dir="rtl"
          className="text-right font-[family-name:var(--font-arabic)] text-sm text-amber-200"
        >
          صَلُّوا كَمَا رَأَيْتُمُونِي أُصَلِّي
        </p>
      </section>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari panduan wudhu, shalat fardhu, sujud sahwi, jenazah..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs outline-none focus:border-emerald-600"
        />
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {["Semua Bab", "Thaharah", "Fardhu", "Sunnah", "Sujud", "Berjamaah", "Safar", "Jenazah", "Puasa"].map(
          (chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setActiveCat(chip)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[10px] font-bold ${
                activeCat === chip
                  ? "bg-emerald-700 text-white"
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
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-3.5 text-left shadow-xs hover:border-emerald-400"
          >
            <div>
              <h3 className="text-xs font-extrabold text-slate-900">
                {item.title}
              </h3>
              <span className="mt-1 inline-block rounded-full bg-[#e6f6ee] px-2 py-0.5 text-[9px] font-bold text-[#0f7a46]">
                {item.count} · Buka Panduan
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
              className="w-full rounded-xl bg-[#0f5c35] py-2 text-xs font-bold text-white"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
