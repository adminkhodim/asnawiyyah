import Link from "next/link";
import { BannerSlider } from "@/components/BannerSlider";

const STATS = [
  { value: "1.250+", label: "SANTRI AKTIF" },
  { value: "480+", label: "MUHAFIZH 30 JUZ" },
  { value: "3.500+", label: "ALUMNI TERSEBAR" },
  { value: "85", label: "ASATIDZ & PENGAJAR" },
];

export function HeroSection() {
  return (
    <section id="beranda" className="bg-slate-50 pb-8">
      {/* Hero Banner */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0d3b23] via-[#114a2c] to-[#0a2e1b] text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-end gap-4 px-4 pt-10 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:pt-16">
          <div className="space-y-6 pb-4 lg:col-span-7 lg:pb-24">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-900/60 px-3.5 py-1.5 text-[11px] font-bold tracking-wider text-emerald-200 uppercase">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Pondok Pesantren Tahfidzul Qur&apos;an Asnawiyyah
            </span>

            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Mencetak Generasi Qur&apos;ani,{" "}
              <span className="text-emerald-400">
                Berakhlak Mulia &amp; Berdaya Saing Global
              </span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-emerald-100/90 sm:text-base">
              Menyelenggarakan pendidikan terpadu berbasis Al-Qur&apos;an, serta
              penguasaan sains dan teknologi dalam lingkungan pesantren yang
              asri. Mulai dari Jenjang SD / MI, SMP / MTs, SMA / MA, Kuliah /
              Pra Sekolah.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/ppdb"
                className="rounded-xl bg-emerald-500 px-6 py-3 text-xs font-bold text-slate-950 shadow-md transition hover:bg-emerald-400 sm:text-sm"
              >
                Daftar PPDB Online
              </Link>
              <Link
                href="/profil"
                className="rounded-xl border border-emerald-400/30 bg-white/10 px-6 py-3 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/20 sm:text-sm"
              >
                Profil &amp; Kurikulum
              </Link>
            </div>
          </div>

          {/* Foto Santri di Kanan (Desktop) / Bawah Teks (Mobile) */}
          <div className="flex items-end justify-center self-end pb-8 lg:col-span-5 lg:justify-end lg:pb-0">
            <img
              src="/assets/img/kartu-santri.webp"
              alt="Santri PPTQ Asnawiyyah"
              className="h-auto w-full max-w-[340px] origin-bottom object-contain drop-shadow-2xl lg:w-[680px] lg:max-w-none"
            />
          </div>
        </div>
      </div>

      {/* Floating White Stats Bar */}
      <div className="relative z-10 mx-auto -mt-10 max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-lg md:grid-cols-4 md:divide-x md:divide-slate-100">
          {STATS.map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="text-2xl font-extrabold text-emerald-700 sm:text-3xl">
                {stat.value}
              </p>
              <p className="mt-1 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Banner Slider */}
      <BannerSlider />
    </section>
  );
}
