"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  MoonStar,
  Newspaper,
  CalendarDays,
  Settings,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/ibadah", label: "Ibadah", icon: MoonStar },
  { href: "/berita", label: "Berita", icon: Newspaper },
  { href: "/kalender", label: "Kalender", icon: CalendarDays },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi Utama"
      className="fixed bottom-0 left-1/2 z-30 flex h-[62px] w-full max-w-[430px] -translate-x-1/2 items-center justify-around bg-[#0f5c35] px-1 text-white/80 shadow-[0_-4px_16px_rgba(15,23,42,0.12)]"
    >
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active =
          href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-semibold transition ${
              active ? "text-[#a7f3d0]" : "text-white/80 hover:text-white"
            }`}
          >
            <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.3 : 1.9} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
