"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookOpen, Layers, ListOrdered, Search } from "lucide-react";

interface SurahItem {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
  tempatTurun: string;
  arti: string;
}

type QuranTab = "surah" | "pojok";

function getJuzRange(juz: number): [number, number] {
  if (juz === 1) return [1, 21];
  if (juz === 30) return [582, 604];
  const start = 22 + (juz - 2) * 20;
  return [start, Math.min(604, start + 19)];
}

export default function QuranIndexPage() {
  const router = useRouter();
  const [tab, setTab] = useState<QuranTab>("surah");
  const [surahs, setSurahs] = useState<SurahItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selectedJuz, setSelectedJuz] = useState(1);
  const [jumpPage, setJumpPage] = useState("");

  useEffect(() => {
    let mounted = true;
    fetch("https://equran.id/api/v2/surat")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!mounted) return;
        if (Array.isArray(json?.data)) {
          setSurahs(json.data);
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

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        s.namaLatin.toLowerCase().includes(q) ||
        s.arti.toLowerCase().includes(q) ||
        String(s.nomor) === q
    );
  }, [surahs, query]);

  const [juzStart, juzEnd] = getJuzRange(selectedJuz);
  const juzPages = useMemo(() => {
    const arr: number[] = [];
    for (let p = juzStart; p <= juzEnd; p++) arr.push(p);
    return arr;
  }, [juzStart, juzEnd]);

  function handleQuickJump(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(jumpPage);
    if (n >= 1 && n <= 604) {
      router.push(`/ibadah/quran/halaman/${n}`);
    }
  }

  return (
    <div className="space-y-3.5">
      <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm">
        <Link
          href="/ibadah"
          aria-label="Kembali ke Ibadah"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition hover:bg-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
        <div className="min-w-0 leading-tight">
          <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">
            Al-Qur&apos;an Digital
          </p>
          <h1 className="truncate text-base font-bold text-slate-800">
            {tab === "surah"
              ? "Daftar Surah"
              : "Qur'an Pojok (Per Halaman & Juz)"}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-1.5 rounded-2xl bg-slate-100 p-1.5 shadow-inner">
        <button
          type="button"
          onClick={() => setTab("surah")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-bold transition ${
            tab === "surah"
              ? "bg-white text-emerald-700 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <ListOrdered className="h-3.5 w-3.5" />
          <span>Daftar Surah (1-114)</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("pojok")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-bold transition ${
            tab === "pojok"
              ? "bg-white text-emerald-700 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Qur&apos;an Pojok</span>
        </button>
      </div>

      {tab === "surah" ? (
        <div className="space-y-3">
          <div className="rounded-2xl border border-slate-100 bg-white p-3 shadow-xs">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama surah (contoh: Yasin, Al Kahfi)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-xs text-slate-800 outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <div
                  key={n}
                  className="h-18 animate-pulse rounded-2xl bg-white"
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredSurahs.map((s) => (
                <Link
                  key={s.nomor}
                  href={`/ibadah/quran/${s.nomor}`}
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm transition hover:border-emerald-500 hover:shadow-md"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-sm font-bold text-slate-600 transition group-hover:bg-emerald-50 group-hover:text-emerald-700">
                      {s.nomor}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-bold text-slate-800 group-hover:text-emerald-700">
                        {s.namaLatin}
                      </h2>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400">
                        {s.tempatTurun} • {s.jumlahAyat} Ayat
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="font-[family-name:var(--font-arabic)] text-xl text-emerald-700">
                      {s.nama}
                    </span>
                    <p className="mt-0.5 text-[9px] text-slate-400">{s.arti}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          <div className="space-y-2.5 rounded-2xl border border-emerald-500/20 bg-gradient-to-r from-emerald-600/10 via-teal-600/5 to-white p-4">
            <span className="inline-block rounded-full bg-emerald-600 px-2.5 py-0.5 text-[9px] font-extrabold uppercase text-white">
              Standar Tahfidz Kudus &amp; Madinah
            </span>
            <h2 className="text-sm font-extrabold text-slate-900">
              Mushaf Qur&apos;an Pojok (604 Halaman)
            </h2>
            <p className="text-[11px] leading-relaxed text-slate-600">
              1 Juz = 20 Halaman (10 lembar). Setiap halaman selalu ditutup
              dengan akhir ayat di pojok.
            </p>
            <form onSubmit={handleQuickJump} className="flex gap-2 pt-1">
              <input
                type="number"
                min={1}
                max={604}
                value={jumpPage}
                onChange={(e) => setJumpPage(e.target.value)}
                placeholder="Halaman 1-604"
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-600"
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Buka
              </button>
            </form>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                <Layers className="h-3.5 w-3.5 text-emerald-600" />
                <span>Pilih Berdasarkan Juz (1-30)</span>
              </h3>
              <span className="text-[10px] font-bold text-emerald-700">
                Juz {selectedJuz} (Hal {juzStart} - {juzEnd})
              </span>
            </div>

            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
              {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
                <button
                  key={j}
                  type="button"
                  onClick={() => setSelectedJuz(j)}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                    selectedJuz === j
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  Juz {j}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {juzPages.map((p) => (
                <Link
                  key={p}
                  href={`/ibadah/quran/halaman/${p}`}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50 p-2.5 transition hover:border-emerald-500 hover:bg-emerald-50"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-xs font-extrabold text-white">
                    {p}
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p className="text-xs font-bold text-slate-800">
                      Halaman {p}
                    </p>
                    <p className="text-[9px] text-slate-400">
                      Lembar ke-{Math.ceil(p / 2)} · Ayat Pojok
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
