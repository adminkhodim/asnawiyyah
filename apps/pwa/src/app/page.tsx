import Link from "next/link";
import {
  Clock,
  GraduationCap,
  CalendarCheck,
  Users,
  School,
  Building2,
  UserCheck,
  Images,
  ClipboardList,
  ChevronRight,
} from "lucide-react";

const QUICK_MENUS = [
  { label: "Program Pilihan", icon: GraduationCap, href: "https://www.asnawiyyah.or.id/pendidikan/semua-program-pilihan" },
  { label: "Jadwal Kegiatan", icon: CalendarCheck, href: "/kalender" },
  { label: "Unit Kegiatan", icon: Users, href: "https://www.asnawiyyah.or.id/kehidupan-santri/unit-kegiatan" },
  { label: "SD Islam Unggulan", icon: School, href: "https://www.asnawiyyah.or.id/sd-islam-unggulan" },
  { label: "Profil", icon: Building2, href: "https://www.asnawiyyah.or.id/profil" },
  { label: "Alumni", icon: UserCheck, href: "https://www.asnawiyyah.or.id/kehidupan-santri/ikatan-alumni" },
  { label: "Galeri", icon: Images, href: "https://www.asnawiyyah.or.id/layanan/galeri" },
  { label: "PSB", icon: ClipboardList, href: "https://psb.asnawiyyah.or.id" },
] as const;

export default function HomePage() {
  return (
    <div className="space-y-4">
      <Link
        href="/ibadah"
        className="block rounded-2xl bg-gradient-to-br from-emerald-600 to-green-700 p-4 text-white shadow-sm transition active:scale-[0.99]"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] font-medium text-emerald-100">
              Kab. Demak, Jawa Tengah
            </p>
            <p className="mt-1 text-lg font-extrabold tracking-tight">
              Portal Ibadah & Jadwal Sholat
            </p>
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
            <Clock className="h-5 w-5" />
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-white/15 pt-2.5 text-[11px] text-emerald-50">
          <span>Kerangka Fase 3 (`apps/pwa`) siap dihubungkan</span>
          <ChevronRight className="h-4 w-4" />
        </div>
      </Link>

      <section aria-label="Menu Cepat" className="grid grid-cols-4 gap-2.5">
        {QUICK_MENUS.map(({ label, icon: Icon, href }) => {
          const isExternal = href.startsWith("http");
          const cardClass =
            "flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white px-1.5 py-3 text-center shadow-xs transition hover:border-emerald-200 hover:bg-emerald-50/40";
          const inner = (
            <>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Icon className="h-5 w-5" />
              </span>
              <span className="line-clamp-2 text-[10px] font-semibold leading-tight text-slate-700">
                {label}
              </span>
            </>
          );

          return isExternal ? (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noreferrer"
              className={cardClass}
            >
              {inner}
            </a>
          ) : (
            <Link key={label} href={href} className={cardClass}>
              {inner}
            </Link>
          );
        })}
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900">Headline</h2>
          <Link
            href="/berita"
            className="text-xs font-bold text-emerald-700 hover:underline"
          >
            Lihat Semua
          </Link>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          Feed berita Supabase dan banner carousel akan dimigrasikan dari{" "}
          <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">
            app/index.html
          </code>{" "}
          dengan lazy-load gambar dan tanpa error Google Identity Services.
        </p>
      </section>
    </div>
  );
}
