"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  BookMarked,
  ChevronLeft,
  ChevronRight,
  Minus,
  Moon,
  Plus,
  Sun,
} from "lucide-react";

type PaperTheme = "putih" | "sepia" | "malam";

function getJuzForPage(page: number): number {
  if (page <= 21) return 1;
  if (page >= 582) return 30;
  return Math.floor((page - 22) / 20) + 2;
}

export default function QuranHalamanPage() {
  const params = useParams<{ page: string }>();
  const router = useRouter();
  const pageNum = Math.min(604, Math.max(1, Number(params?.page || 1)));
  const padded = String(pageNum).padStart(3, "0");
  const juz = getJuzForPage(pageNum);

  const [theme, setTheme] = useState<PaperTheme>("putih");
  const [zoom, setZoom] = useState(100);

  const paperBg =
    theme === "malam"
      ? "bg-slate-900"
      : theme === "sepia"
        ? "bg-[#f5ecd7]"
        : "bg-white";

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm">
        <div className="flex items-center gap-2">
          <Link
            href="/ibadah/quran"
            aria-label="Kembali ke Daftar Halaman"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
          <span className="rounded-full bg-[#e6f6ee] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0f7a46]">
            Juz {juz}
          </span>
        </div>

        <select
          value={pageNum}
          onChange={(e) =>
            router.push(`/ibadah/quran/halaman/${e.target.value}`)
          }
          aria-label="Pilih Halaman"
          className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none"
        >
          {Array.from({ length: 604 }, (_, i) => i + 1).map((p) => (
            <option key={p} value={p}>
              Hal. {p}
            </option>
          ))}
        </select>
      </div>

      <div
        className={`overflow-auto rounded-2xl border border-slate-200 p-2 shadow-sm ${paperBg}`}
      >
        <img
          src={`https://media.qurankemenag.net/khat2/QK_${padded}.webp`}
          alt={`Mushaf Kemenag RI Halaman ${pageNum}`}
          style={{ width: `${zoom}%` }}
          className={`mx-auto h-auto max-w-none transition-all ${
            theme === "malam" ? "invert" : ""
          }`}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-white p-2.5 shadow-sm">
        <div className="flex items-center gap-1">
          {[
            { key: "malam" as const, label: "Malam", Icon: Moon },
            { key: "putih" as const, label: "Putih", Icon: Sun },
            { key: "sepia" as const, label: "Sepia", Icon: BookMarked },
          ].map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTheme(key)}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold ${
                theme === key
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <Icon className="h-3 w-3" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Perkecil Ukuran"
            onClick={() => setZoom((z) => Math.max(80, z - 20))}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(100)}
            className="px-1.5 text-[10px] font-bold text-slate-700"
          >
            {zoom}%
          </button>
          <button
            type="button"
            aria-label="Perbesar Ukuran"
            onClick={() => setZoom((z) => Math.min(200, z + 20))}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={pageNum <= 1}
            onClick={() =>
              router.push(`/ibadah/quran/halaman/${Math.max(1, pageNum - 1)}`)
            }
            aria-label="Halaman Sebelumnya"
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={pageNum >= 604}
            onClick={() =>
              router.push(`/ibadah/quran/halaman/${Math.min(604, pageNum + 1)}`)
            }
            aria-label="Halaman Selanjutnya"
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700 disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
