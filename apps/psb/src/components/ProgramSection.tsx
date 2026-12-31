"use client";

import { ArrowRight, Check, ExternalLink } from "lucide-react";
import { PSB_CONFIG, type ProgramItem } from "@/lib/psb-config";
import { Reveal } from "@/components/Reveal";

export function ProgramSection({ programs }: { programs: ProgramItem[] }) {
  return (
    <section
      id="program"
      className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8"
    >
      <Reveal className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-bold tracking-wider text-emerald-800 uppercase">
            Jenjang &amp; Pembinaan
          </p>
          <h2 className="mt-1 font-serif text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Pilihan Program Pesantren
          </h2>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-slate-700">
            Pilih program yang sesuai dengan usia dan tujuan pendidikan calon
            santri, lalu lanjutkan pendaftaran di portal PPDB resmi.
          </p>
        </div>
        <a
          href="https://asnawiyyah.or.id/pendidikan/semua-program-pilihan"
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-emerald-800 transition hover:translate-x-0.5 hover:text-emerald-950"
        >
          <span>Lihat Detail Kurikulum</span>
          <ExternalLink className="h-4 w-4" />
        </a>
      </Reveal>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {programs.map((prog, idx) => (
          <Reveal key={prog.id} delay={idx * 90} className="h-full">
            <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:border-emerald-300 hover:shadow-xl hover:shadow-emerald-900/10">
              <div className="relative h-40 overflow-hidden bg-gradient-to-br from-emerald-900 to-emerald-700">
                {prog.image && (
                  <img
                    src={prog.image}
                    alt={prog.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                <span
                  className={`absolute top-3 left-3 inline-block rounded-full px-3 py-1 text-xs font-bold shadow-xs ${prog.badgeClass}`}
                >
                  {prog.badge}
                </span>
                <span className="absolute bottom-2.5 left-3 rounded-lg bg-black/55 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                  {prog.audience}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-serif text-lg leading-snug font-bold text-slate-900 transition-colors group-hover:text-emerald-900">
                  {prog.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700 sm:text-base">
                  {prog.desc}
                </p>

                {prog.points.length > 0 && (
                  <ul className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-sm text-slate-700">
                    {prog.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-700" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-auto pt-5">
                  <a
                    href={PSB_CONFIG.ppdbUrl}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-50 py-3 text-sm font-bold text-emerald-900 transition-all duration-200 hover:bg-emerald-800 hover:text-white group-hover:bg-emerald-800 group-hover:text-white"
                  >
                    <span>Daftar Program Ini</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </a>
                </div>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
