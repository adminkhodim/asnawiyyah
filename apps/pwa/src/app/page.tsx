import Link from "next/link";
import {
  GraduationCap,
  CalendarCheck,
  Users,
  School,
  Building2,
  UserCheck,
  Images,
  ClipboardList,
} from "lucide-react";
import { PrayerCard } from "@/components/PrayerCard";
import { BannerCarousel } from "@/components/BannerCarousel";
import { HeadlineSection } from "@/components/HeadlineSection";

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
      <PrayerCard />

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

      <BannerCarousel />

      <HeadlineSection />
    </div>
  );
}
