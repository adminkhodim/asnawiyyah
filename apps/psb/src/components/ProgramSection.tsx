"use client";

import { ArrowRight, Check, ExternalLink } from "lucide-react";
import { PSB_CONFIG, type ProgramItem } from "@/lib/psb-config";

export function ProgramSection({ programs }: { programs: ProgramItem[] }) {
  return (
    <section
      id="program"
      className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-extrabold tracking-widest text-emerald-700 uppercase">
            Jenjang &amp; Pembinaan
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Pilihan Program Pesantren
          </h2>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-500 sm:text-sm">
            Pilih program yang sesuai dengan usia dan tujuan pendidikan calon
            santri, lalu lanjutkan pendaftaran di portal PPDB resmi.
          </p>
        </div>
        <a
          href="https://asnawiyyah.or.id/pendidikan/semua-program-pilihan"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-900"
        >
          <span>Lihat Detail Kurikulum</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {programs.map((prog) => (
          <article
            key={prog.id}
            className="flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="relative h-36 bg-gradient-to-br from-emerald-900 to-emerald-700">
              {prog.image && (
                <img
                  src={prog.image}
                  alt={prog.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              <span
                className={`absolute top-3 left-3 inline-block rounded-full px-3 py-1 text-[10px] font-bold shadow-xs ${prog.badgeClass}`}
              >
                {prog.badge}
              </span>
              <span className="absolute bottom-2.5 left-3 rounded-lg bg-black/45 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                {prog.audience}
              </span>
            </div>

            <div className="flex flex-1 flex-col p-5">
              <h3 className="text-sm font-extrabold text-slate-900">
                {prog.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {prog.desc}
              </p>

              {prog.points.length > 0 && (
                <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-600">
                  {prog.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-auto pt-4">
                <a
                  href={PSB_CONFIG.ppdbUrl}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-50 py-2.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-700 hover:text-white"
                >
                  <span>Daftar Program Ini</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
