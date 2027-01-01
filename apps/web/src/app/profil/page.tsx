import Link from "next/link";
import { ArrowLeft, Landmark, MapPin, Network, Target } from "lucide-react";

const PROFIL_CARDS = [
  {
    title: "SEJARAH",
    href: "/sejarah-berdirinya",
    Icon: Landmark,
  },
  {
    title: "VISI MISI",
    href: "/tujuan-visi-misi",
    Icon: Target,
  },
  {
    title: "STRUKTUR",
    href: "/struktur-kepengurusan",
    Icon: Network,
  },
];

export default function ProfilOverviewPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="text-[10px] font-bold tracking-wider text-emerald-700 uppercase">
              TENTANG KAMI
            </p>
            <h1 className="text-xl font-extrabold text-slate-900">
              Profil PPTQ Asnawiyyah
            </h1>
          </div>
        </div>
        <Link
          href="/ppdb"
          className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800"
        >
          Daftar PPDB →
        </Link>
      </div>

      {/* Hero Banner Hijau */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a3c25] via-[#0d5434] to-[#116b43] p-8 text-white shadow-md sm:p-10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-[10px] font-extrabold tracking-wider text-slate-950 uppercase">
            <MapPin className="h-3 w-3" />
            PILANGWETAN, DEMAK
          </span>
          <span className="inline-block rounded-full border border-emerald-400/30 bg-emerald-900/60 px-3 py-1 text-[10px] font-bold tracking-wider text-emerald-100 uppercase">
            BERDIRI SEJAK 1981
          </span>
        </div>

        <p className="mt-5 text-[11px] font-bold tracking-widest text-emerald-300 uppercase">
          PONDOK PESANTREN TAHFIDZUL QUR&apos;AN
        </p>
        <h2 className="mt-1 text-3xl font-extrabold sm:text-4xl">
          PPTQ Asnawiyyah
        </h2>
        <p className="mt-3 max-w-2xl text-xs leading-relaxed text-emerald-100/90 sm:text-sm">
          Mencetak Generasi Qur&apos;ani, Berakhlak Mulia, Unggul dalam Ilmu
          Syariah, dan Berwawasan Luas.
        </p>
      </div>

      {/* 3-Column Navigation Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {PROFIL_CARDS.map(({ title, href, Icon }) => (
          <Link
            key={title}
            href={href}
            className="group flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-700 group-hover:text-white">
              <Icon className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-xs font-extrabold tracking-wider text-slate-900 uppercase">
              {title}
            </h3>
          </Link>
        ))}
      </div>
    </div>
  );
}
