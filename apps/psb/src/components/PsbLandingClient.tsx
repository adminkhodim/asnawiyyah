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

const KEUNGGULAN_ICONS = [Award, BookOpenCheck, HeartHandshake, ShieldCheck];

export function PsbLandingClient({ programs }: { programs: ProgramItem[] }) {
  const waBrosurUrl = buildWaUrl(
    `Assalamu'alaikum Panitia PSB PPTQ Asnawiyyah, mohon kirimkan Brosur PDF & rincian biaya PSB TA ${PSB_CONFIG.academicYear}.`
  );

  return (
    <>
      <Navbar />

      <main className="flex-1">
        <HeroSection />

        {/* Keunggulan */}
        <section
          id="keunggulan"
          className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8"
        >
          <div className="mb-8 text-center">
            <p className="text-[11px] font-extrabold tracking-widest text-emerald-700 uppercase">
              Kenapa Memilih Kami
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Pendidikan Al-Qur&apos;an yang Terarah &amp; Terpercaya
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {KEUNGGULAN_LIST.map((item, idx) => {
              const Icon = KEUNGGULAN_ICONS[idx % KEUNGGULAN_ICONS.length];
              return (
                <div
                  key={item.title}
                  className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-emerald-200 hover:shadow-sm"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-sm font-extrabold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pilihan Program */}
        <ProgramSection programs={programs} />

        {/* Jadwal & Alur Pendaftaran */}
        <section id="alur" className="border-y border-slate-200/70 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-extrabold tracking-widest text-emerald-700 uppercase">
                  Jadwal &amp; Tahapan
                </p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  Alur Pendaftaran Santri Baru
                </h2>
              </div>
              <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800">
                <CalendarDays className="h-4 w-4 text-amber-600" />
                <span>
                  {PSB_CONFIG.waveStartLabel} – {PSB_CONFIG.waveEndLabel}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {ALUR_PENDAFTARAN.map((item) => (
                <div
                  key={item.step}
                  className="relative rounded-3xl border border-slate-200/80 bg-slate-50/70 p-5"
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-xs font-extrabold text-white">
                    {item.step}
                  </span>
                  <h3 className="mt-4 text-sm font-extrabold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {item.desc}
                  </p>
                </div>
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
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-7">
              <p className="text-[11px] font-extrabold tracking-widest text-emerald-700 uppercase">
                Informasi Administrasi
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
                Ringkasan Biaya Pendidikan
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Rincian nominal resmi per jenjang dan program tercantum lengkap
                dalam <strong>Brosur PDF PSB {PSB_CONFIG.academicYear}</strong>.
              </p>

              <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200/80">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                    <tr>
                      <th className="px-4 py-3">Komponen</th>
                      <th className="px-4 py-3 text-right">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {RINGKASAN_BIAYA.map((row) => (
                      <tr key={row.komponen}>
                        <td className="px-4 py-3 font-bold text-slate-800">
                          {row.komponen}
                          <span className="mt-0.5 block text-[11px] font-normal text-slate-500">
                            {row.keterangan}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-800">
                            {row.nominal}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href={PSB_CONFIG.brosurPdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800"
                >
                  <Download className="h-4 w-4" />
                  <span>Unduh Brosur &amp; Rincian Biaya</span>
                </a>
                <a
                  href={waBrosurUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-800"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-600" />
                  <span>Minta Brosur via WA</span>
                </a>
              </div>
            </div>

            {/* Ringkasan Syarat */}
            <div className="rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-emerald-900 to-emerald-800 p-6 text-white shadow-sm lg:col-span-5">
              <p className="text-[11px] font-extrabold tracking-widest text-amber-300 uppercase">
                Kelengkapan Berkas
              </p>
              <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">
                Persyaratan Umum
              </h2>
              <p className="mt-1 text-xs text-emerald-100/80">
                Siapkan dokumen berikut sebelum verifikasi berkas bersama
                panitia:
              </p>

              <ul className="mt-5 space-y-3 text-xs leading-relaxed text-emerald-50">
                {SYARAT_RINGKAS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 rounded-2xl border border-white/15 bg-white/10 p-4 text-[11px] leading-relaxed text-emerald-50/90">
                <strong className="text-amber-300">Catatan:</strong> Berkas
                khusus tambahan untuk masing-masing program (Anak / Dewasa / SD
                Islam Unggulan) dapat dilihat pada Brosur PDF resmi.
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA menuju portal PPDB resmi */}
        <section
          id="pendaftaran"
          className="mx-auto max-w-6xl px-4 py-4 sm:px-6 lg:px-8 no-print"
        >
          <div className="rounded-3xl bg-gradient-to-r from-[#064e3b] via-[#047857] to-[#059669] px-6 py-10 text-center text-white shadow-lg sm:px-10">
            <p className="text-[11px] font-extrabold tracking-widest text-amber-300 uppercase">
              Pendaftaran Online • TA {PSB_CONFIG.academicYear}
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Siap Bergabung Menjadi Santri PPTQ Asnawiyyah?
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-emerald-50/90 sm:text-sm">
              Pendaftaran dibuka mulai{" "}
              <strong>{PSB_CONFIG.waveStartLabel}</strong> sampai kuota penuh.
              Formulir pendaftaran dan cek status seleksi tersedia langsung di
              portal resmi PPDB PPTQ Asnawiyyah.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <a
                href={PSB_CONFIG.ppdbUrl}
                className="inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-md transition hover:bg-amber-400"
              >
                <span>Daftar di Portal PPDB</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href={PSB_CONFIG.ppdbUrl}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/20"
              >
                <Search className="h-4 w-4" />
                <span>Cek Status Pendaftaran</span>
              </a>
              <a
                href={waBrosurUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/20"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WA {PSB_CONFIG.whatsappDisplay}</span>
              </a>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <FaqSection />
      </main>

      <Footer />
      <FloatingWaButton />
    </>
  );
}
