import Link from "next/link";
import {
  Layers,
  CalendarHeart,
  Users,
  School,
  Landmark,
  GraduationCap,
  Images,
  UserPlus,
} from "lucide-react";
import { PrayerCard } from "@/components/PrayerCard";
import { BannerCarousel } from "@/components/BannerCarousel";
import { HeadlineSection } from "@/components/HeadlineSection";

const QUICK_MENUS = [
  {
    label: "Program Pilihan",
    icon: Layers,
    bg: "bg-amber-50",
    color: "text-amber-700",
    href: "https://www.asnawiyyah.or.id/pendidikan/semua-program-pilihan",
  },
  {
    label: "Jadwal Kegiatan",
    icon: CalendarHeart,
    bg: "bg-rose-50",
    color: "text-rose-600",
    href: "/kalender",
  },
  {
    label: "Unit Kegiatan",
    icon: Users,
    bg: "bg-blue-50",
    color: "text-blue-600",
    href: "https://www.asnawiyyah.or.id/kehidupan-santri/unit-kegiatan",
  },
  {
    label: "SD Islam Unggulan",
    icon: School,
    bg: "bg-sky-50",
    color: "text-sky-600",
    href: "https://www.asnawiyyah.or.id/sd-islam-unggulan",
  },
  {
    label: "Profil",
    icon: Landmark,
    bg: "bg-teal-50",
    color: "text-teal-700",
    href: "https://www.asnawiyyah.or.id/profil",
  },
  {
    label: "Alumni",
    icon: GraduationCap,
    bg: "bg-orange-50",
    color: "text-orange-600",
    href: "https://www.asnawiyyah.or.id/kehidupan-santri/ikatan-alumni",
  },
  {
    label: "Galeri",
    icon: Images,
    bg: "bg-purple-50",
    color: "text-purple-600",
    href: "https://www.asnawiyyah.or.id/layanan/galeri",
  },
  {
    label: "PSB",
    icon: UserPlus,
    bg: "bg-emerald-50",
    color: "text-emerald-700",
    href: "https://psb.asnawiyyah.or.id",
  },
] as const;

export default function HomePage() {
  return (
    <div className="space-y-4">
      <PrayerCard />

      <section aria-label="Menu Cepat" className="grid grid-cols-4 gap-x-2 gap-y-3 pt-1">
        {QUICK_MENUS.map(({ label, icon: Icon, bg, color, href }) => {
          const isExternal = href.startsWith("http");
          const cardClass =
            "flex flex-col items-center gap-1.5 text-center transition active:scale-95";
          const inner = (
            <>
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-2xl ${bg} ${color}`}
              >
                <Icon className="h-[22px] w-[22px]" />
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
