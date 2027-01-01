import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  BookOpenCheck,
  ChevronRight,
  ScrollText,
  Sparkles,
} from "lucide-react";

export default function MaulidHubPage() {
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
          <span className="inline-block rounded-full bg-purple-100 px-2.5 py-0.5 text-[9px] font-extrabold uppercase text-purple-800">
            MAULID
          </span>
          <h1 className="mt-0.5 text-sm font-bold text-slate-800">
            Kitab Maulid Nabi
          </h1>
        </div>
      </div>

      <div className="space-y-2.5">
        <Link
          href="/ibadah/qasidah-burdah"
          className="flex items-center justify-between gap-3 rounded-2xl border-2 border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-white p-3.5 shadow-sm transition hover:border-emerald-500"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <BookOpenCheck className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="text-xs font-extrabold text-slate-900">
                  Qasidah Burdah (قصيدة البردة)
                </h2>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[8px] font-extrabold uppercase text-emerald-800">
                  10 FASAL
                </span>
              </div>
              <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-500">
                Karya Al-Imam Syarafuddin Al-Bushiri (Arab, Latin &amp; Terjemah)
              </p>
            </div>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <ChevronRight className="h-4 w-4" />
          </span>
        </Link>

        <Link
          href="/ibadah/maulid-dibai"
          className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm transition hover:border-purple-500"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
              <Sparkles className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-xs font-extrabold text-slate-900">
                Maulid Ad-Diba&apos;i (الإمام الديبعي)
              </h2>
              <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-500">
                Disertai bacaan fatihah, qasidah, dan doa penutup
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
        </Link>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-3.5 opacity-80 shadow-sm">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <ScrollText className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-xs font-extrabold text-slate-900">
                Maulid Simtuddurar (سمط الدرر)
              </h2>
              <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-500">
                Al-Habib Ali bin Muhammad Al-Habsyi
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-bold text-slate-500">
            Segera
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-3.5 opacity-80 shadow-sm">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <BookOpen className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-xs font-extrabold text-slate-900">
                Maulid Al-Barzanji (البرزنجي)
              </h2>
              <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-500">
                Sayyid Ja&apos;far bin Hasan Al-Barzanji
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-bold text-slate-500">
            Segera
          </span>
        </div>
      </div>
    </div>
  );
}
