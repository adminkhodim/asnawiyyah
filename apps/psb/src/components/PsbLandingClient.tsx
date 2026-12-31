"use client";

import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  Download,
  HeartHandshake,
  MessageCircle,
  Search,
  ShieldCheck,
} from "lucide-react";
import {
  ALUR_PENDAFTARAN,
  buildWaUrl,
  KEUNGGULAN_LIST,
  PSB_CONFIG,
  RINGKASAN_BIAYA,
  SYARAT_RINGKAS,
  type ProgramItem,
} from "@/lib/psb-config";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { ProgramSection } from "@/components/ProgramSection";
import { FaqSection } from "@/components/FaqSection";
import { Footer } from "@/components/Footer";
import { FloatingWaButton } from "@/components/FloatingWaButton";
import { Reveal } from "@/components/Reveal";

const KEUNGGULAN_ICONS = [Award, BookOpenCheck, HeartHandshake, ShieldCheck];

export function PsbLandingClient({ programs }: { programs: ProgramItem[] }) {
  const waBrosurUrl = buildWaUrl(
    `Assalamu'alaikum Panitia PSB PPTQ Asnawiyyah, mohon kirimkan Brosur PDF & rincian biaya PSB TA ${PSB_CONFIG.academicYear}.`
  );

  return (
    <>
      <Navbar />

      <main className="flex-1">
        <HeroSection programs={programs} />

        {/* Keunggulan */}
        <section
          id="keunggulan"
          className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8"
        >
          <Reveal className="mb-8 text-center">
            <p className="text-sm font-bold tracking-wider text-emerald-800 uppercase">
              Kenapa Memilih Kami
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Pendidikan Al-Qur&apos;an yang Terarah &amp; Terpercaya
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {KEUNGGULAN_LIST.map((item, idx) => {
              const Icon = KEUNGGULAN_ICONS[idx % KEUNGGULAN_ICONS.length];
              return (
                <Reveal key={item.title} delay={idx * 90} className="h-full">
                  <div className="group h-full rounded-3xl border border-slate-200 bg-white p-6 shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:border-emerald-300 hover:shadow-lg hover:shadow-emerald-900/10">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800 transition-all duration-300 group-hover:scale-105 group-hover:bg-emerald-800 group-hover:text-white">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="mt-4 font-serif text-lg font-bold text-slate-900 transition-colors group-hover:text-emerald-900">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-base leading-relaxed text-slate-700">
                      {item.desc}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* Pilihan Program */}
        <ProgramSection programs={programs} />

        {/* Jadwal & Alur Pendaftaran */}
        <section id="alur" className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
            <Reveal className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-sm font-bold tracking-wider text-emerald-800 uppercase">
                  Jadwal &amp; Tahapan
                </p>
                <h2 className="mt-1 font-serif text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  Alur Pendaftaran Santri Baru
                </h2>
              </div>
              <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-900 shadow-2xs transition hover:border-amber-300">
                <CalendarDays className="h-5 w-5 text-amber-700" />
                <span>{PSB_CONFIG.quotaLabel}</span>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {ALUR_PENDAFTARAN.map((item, idx) => (
                <Reveal key={item.step} delay={idx * 90} className="h-full">
                  <div className="group relative h-full rounded-3xl border border-slate-200 bg-slate-50/80 p-6 transition-all duration-300 hover:-translate-y-1.5 hover:border-emerald-300 hover:bg-white hover:shadow-lg hover:shadow-emerald-900/10">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-800 text-sm font-bold text-white transition-transform duration-300 group-hover:scale-110 group-hover:bg-amber-500 group-hover:text-slate-950">
                      {item.step}
                    </span>
                    <h3 className="mt-4 font-serif text-lg font-bold text-slate-900 transition-colors group-hover:text-emerald-900">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-base leading-relaxed text-slate-700">
                      {item.desc}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Ringkasan Biaya & Syarat */}
        <section
          id="biaya"
          className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8"
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Ringkasan Biaya */}
            <Reveal delay={0} className="lg:col-span-7">
              <div className="h-full rounded-3xl border border-slate-200 bg-white p-6 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg sm:p-7">
                <p className="text-sm font-bold tracking-wider text-emerald-800 uppercase">
                  Informasi Administrasi
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold text-slate-900 sm:text-3xl">
                  Ringkasan Biaya Pendidikan
                </h2>
                <p className="mt-2 text-base leading-relaxed text-slate-700">
                  Rincian nominal resmi per jenjang dan program tercantum
                  lengkap dalam{" "}
                  <strong>Brosur PDF PSB {PSB_CONFIG.academicYear}</strong>.
                </p>

                <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
                  <table className="w-full text-left text-sm sm:text-base">
                    <thead className="bg-slate-50 text-xs font-bold tracking-wider text-slate-600 uppercase">
                      <tr>
                        <th className="px-4 py-3">Komponen</th>
                        <th className="px-4 py-3 text-right">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {RINGKASAN_BIAYA.map((row) => (
                        <tr
                          key={row.komponen}
                          className="transition-colors hover:bg-emerald-50/50"
                        >
                          <td className="px-4 py-3.5 font-bold text-slate-900">
                            {row.komponen}
                            <span className="mt-0.5 block text-sm font-normal text-slate-600">
                              {row.keterangan}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900 sm:text-sm">
                              {row.nominal}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href={PSB_CONFIG.brosurPdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-900 hover:shadow-md sm:text-base"
                  >
                    <Download className="h-4 w-4" />
                    <span>Unduh Brosur &amp; Rincian Biaya</span>
                  </a>
                  <a
                    href={waBrosurUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900 sm:text-base"
                  >
                    <MessageCircle className="h-4 w-4 text-emerald-700" />
                    <span>Minta Brosur via WA</span>
                  </a>
                </div>
              </div>
            </Reveal>

            {/* Ringkasan Syarat */}
            <Reveal delay={120} className="lg:col-span-5">
              <div className="h-full rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-emerald-900 to-emerald-800 p-6 text-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-7">
                <p className="text-sm font-bold tracking-wider text-amber-300 uppercase">
                  Kelengkapan Berkas
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold sm:text-3xl">
                  Persyaratan Umum
                </h2>
                <p className="mt-2 text-base text-emerald-50/90">
                  Siapkan dokumen berikut sebelum verifikasi berkas bersama
                  panitia:
                </p>

                <ul className="mt-5 space-y-3.5 text-base leading-relaxed text-emerald-50">
                  {SYARAT_RINGKAS.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 transition-transform duration-200 hover:translate-x-1"
                    >
                      <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-amber-300" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 rounded-2xl border border-white/20 bg-white/10 p-4 text-sm leading-relaxed text-emerald-50">
                  <strong className="text-amber-300">Catatan:</strong> Berkas
                  khusus tambahan untuk masing-masing program (Anak / Dewasa /
                  SD Islam Unggulan) dapat dilihat pada Brosur PDF resmi.
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Final CTA menuju portal PPDB resmi */}
        <section
          id="pendaftaran"
          className="mx-auto max-w-6xl px-4 py-4 sm:px-6 lg:px-8 no-print"
        >
          <Reveal>
            <div className="rounded-3xl bg-gradient-to-r from-[#064e3b] via-[#047857] to-[#059669] px-6 py-12 text-center text-white shadow-lg transition-all duration-300 hover:shadow-2xl sm:px-10">
              <p className="text-sm font-bold tracking-wider text-amber-300 uppercase">
                Pendaftaran Online • TA {PSB_CONFIG.academicYear}
              </p>
              <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
                Siap Bergabung Menjadi Santri PPTQ Asnawiyyah?
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-emerald-50/95 sm:text-lg">
                Pendaftaran dibuka{" "}
                <strong>{PSB_CONFIG.quotaLabel.toLowerCase()}</strong>. Formulir
                pendaftaran dan cek status seleksi tersedia langsung di portal
                resmi PPDB PPTQ Asnawiyyah.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={PSB_CONFIG.ppdbUrl}
                  className="inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-6 py-3.5 text-base font-bold text-slate-950 shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-400 hover:shadow-lg"
                >
                  <span>Daftar di Portal PPDB</span>
                  <ArrowRight className="h-5 w-5" />
                </a>
                <a
                  href={PSB_CONFIG.ppdbUrl}
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/35 bg-white/10 px-6 py-3.5 text-base font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/20"
                >
                  <Search className="h-5 w-5" />
                  <span>Cek Status Pendaftaran</span>
                </a>
                <a
                  href={waBrosurUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/35 bg-white/10 px-6 py-3.5 text-base font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/20"
                >
                  <MessageCircle className="h-5 w-5" />
                  <span>WA {PSB_CONFIG.whatsappDisplay}</span>
                </a>
              </div>
            </div>
          </Reveal>
        </section>

        {/* FAQ */}
        <FaqSection />
      </main>

      <Footer />
      <FloatingWaButton />
    </>
  );
}
