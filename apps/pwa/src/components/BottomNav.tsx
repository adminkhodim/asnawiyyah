"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  BookOpen,
  Newspaper,
  CalendarDays,
  Settings,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/ibadah", label: "Ibadah", icon: BookOpen },
  { href: "/berita", label: "Berita", icon: Newspaper },
  { href: "/kalender", label: "Kalender", icon: CalendarDays },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi Utama"
      className="fixed bottom-0 left-1/2 z-30 flex h-16 w-full max-w-md -translate-x-1/2 items-center justify-around border-t border-emerald-800/30 bg-emerald-700 px-2 text-emerald-100 shadow-lg"
    >
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active =
          href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition ${
              active
                ? "text-amber-300"
                : "text-emerald-100/85 hover:text-white"
            }`}
          >
            <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
