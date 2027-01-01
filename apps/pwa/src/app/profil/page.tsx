import Link from "next/link";
import {
  ArrowLeft,
  Landmark,
  MapPin,
  Network,
  Target,
} from "lucide-react";

const PROFIL_SUBMENUS = [
  { label: "Sejarah", href: "/profil/sejarah", icon: Landmark },
  { label: "Visi Misi", href: "/profil/visi-misi", icon: Target },
  { label: "Struktur", href: "/profil/struktur", icon: Network },
] as const;

export default function ProfilPage() {
  return (
    <div className="space-y-5 rounded-3xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <Link
          href="/"
          aria-label="Kembali ke Beranda"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="leading-tight">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0f7a46]">
            Tentang Kami
          </p>
          <h1 className="text-base font-bold text-slate-800">
            Profil PPTQ Asnawiyyah
          </h1>
        </div>
      </div>

      <section
        style={{
          background:
            "linear-gradient(135deg, #022c22 0%, #064e3b 50%, #047857 100%)",
        }}
        className="relative overflow-hidden rounded-[2rem] p-5 text-white shadow-lg"
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -bottom-12 -right-8 h-36 w-36 rounded-full border-[24px] border-white/5" />

        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-950">
              <MapPin className="h-3 w-3" />
              Pilangwetan, Demak
            </span>
            <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-50">
              Berdiri sejak 1981
            </span>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-200">
              Pondok Pesantren Tahfidzul Qur&apos;an
            </p>
            <h2 className="mt-0.5 text-2xl font-extrabold tracking-tight">
              PPTQ Asnawiyyah
            </h2>
          </div>

          <p className="text-xs leading-relaxed text-emerald-50/95">
            Mencetak Generasi Qur&apos;ani, Berakhlak Mulia, Unggul dalam Ilmu
            Syariah, dan Berwawasan Luas.
          </p>
        </div>
      </section>

      <section aria-label="Submenu Profil" className="grid grid-cols-3 gap-3">
        {PROFIL_SUBMENUS.map(({ label, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex flex-col items-center gap-2.5 rounded-[1.5rem] border border-slate-100 bg-white px-2 py-4 text-center shadow-xs transition hover:shadow-md"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#0f7a46] transition group-hover:bg-emerald-600 group-hover:text-white">
              <Icon className="h-5 w-5" />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wide text-slate-700">
              {label}
            </span>
          </Link>
        ))}
      </section>
    </div>
  );
}
