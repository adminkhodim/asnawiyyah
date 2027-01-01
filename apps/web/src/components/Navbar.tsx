"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Landmark,
  Target,
  Network,
  Layers,
  School,
  Baby,
  GraduationCap,
  UserCheck,
  CalendarCheck,
  Users,
  Headphones,
  Image as ImageIcon,
  UserPlus,
  ChevronDown,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";

interface DropdownItem {
  label: string;
  href: string;
  Icon: LucideIcon;
  color: string;
}

const MENU_DROPDOWNS: { label: string; items: DropdownItem[] }[] = [
  {
    label: "Tentang Kami",
    items: [
      { label: "Profil PPTQ Asnawiyyah", href: "/profil", Icon: Landmark, color: "text-emerald-700" },
      { label: "Profil & Sejarah", href: "/sejarah-berdirinya", Icon: Landmark, color: "text-emerald-700" },
      { label: "Visi & Misi", href: "/tujuan-visi-misi", Icon: Target, color: "text-emerald-700" },
      { label: "Struktur Pengurus", href: "/struktur-kepengurusan", Icon: Network, color: "text-emerald-700" },
    ],
  },
  {
    label: "Pendidikan",
    items: [
      { label: "Semua Program Pilihan", href: "/pendidikan/semua-program-pilihan", Icon: Layers, color: "text-amber-600" },
      { label: "SD Islam Unggulan", href: "/pendidikan/sd-islam-unggulan", Icon: School, color: "text-blue-600" },
      { label: "Pesantren Tahfidz Anak", href: "/pendidikan/tahfidz-anak", Icon: Baby, color: "text-amber-500" },
      { label: "Pesantren Dewasa Putra", href: "/pendidikan/dewasa-putra", Icon: GraduationCap, color: "text-emerald-700" },
      { label: "Pesantren Dewasa Putri", href: "/pendidikan/dewasa-putri", Icon: UserCheck, color: "text-purple-600" },
    ],
  },
  {
    label: "Kehidupan Santri",
    items: [
      { label: "Jadwal Kegiatan Santri", href: "/kehidupan-santri/jadwal-kegiatan", Icon: CalendarCheck, color: "text-rose-600" },
      { label: "Unit Kegiatan Santri (UKS)", href: "/kehidupan-santri/unit-kegiatan", Icon: Users, color: "text-blue-600" },
      { label: "Himpunan Alumni (HASANAH)", href: "/kehidupan-santri/ikatan-alumni", Icon: GraduationCap, color: "text-amber-600" },
    ],
  },
];

const LAYANAN_ITEMS: DropdownItem[] = [
  { label: "Pusat Layanan", href: "/layanan", Icon: Headphones, color: "text-emerald-700" },
  { label: "Galeri Dokumentasi", href: "/layanan/galeri", Icon: ImageIcon, color: "text-sky-600" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-[#14532d]/95 text-white shadow-md backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Logo Pesantren */}
        <Link href="/" className="group flex items-center">
          <img
            src="/assets/img/brand-header.png"
            alt="PPTQ Asnawiyyah"
            width={180}
            height={44}
            className="h-11 w-auto object-contain transition-transform group-hover:scale-105"
          />
        </Link>

        {/* Menu Navigasi Desktop */}
        <nav className="hidden items-center space-x-1 text-xs md:flex">
          <Link
            href="/"
            className="rounded-xl bg-[#166534] px-3.5 py-2 font-bold text-white transition"
          >
            Beranda
          </Link>

          {MENU_DROPDOWNS.map((menu) => (
            <div key={menu.label} className="group relative">
              <button
                type="button"
                className="flex items-center space-x-1 rounded-xl px-3.5 py-2 font-bold text-emerald-100 transition hover:bg-[#166534] hover:text-white"
              >
                <span>{menu.label}</span>
                <ChevronDown className="h-3 w-3 transition-transform duration-200 group-hover:rotate-180" />
              </button>
              <div className="invisible absolute top-full left-0 z-50 w-56 pt-2 opacity-0 transition-all duration-200 group-hover:visible group-hover:opacity-100">
                <div className="space-y-1 rounded-2xl border border-slate-100 bg-white p-2 text-slate-700 shadow-xl">
                  {menu.items.map(({ label, href, Icon, color }) => (
                    <Link
                      key={label}
                      href={href}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${color}`} />
                      <span>{label}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          ))}

          <Link
            href="/berita"
            className="rounded-xl px-3.5 py-2 font-bold text-emerald-100 transition hover:bg-[#166534] hover:text-white"
          >
            Berita
          </Link>

          {/* Dropdown: Layanan */}
          <div className="group relative">
            <button
              type="button"
              className="flex items-center space-x-1 rounded-xl px-3.5 py-2 font-bold text-emerald-100 transition hover:bg-[#166534] hover:text-white"
            >
              <span>Layanan</span>
              <ChevronDown className="h-3 w-3 transition-transform duration-200 group-hover:rotate-180" />
            </button>
            <div className="invisible absolute top-full right-0 z-50 w-52 pt-2 opacity-0 transition-all duration-200 group-hover:visible group-hover:opacity-100">
              <div className="space-y-1 rounded-2xl border border-slate-100 bg-white p-2 text-slate-700 shadow-xl">
                {LAYANAN_ITEMS.map(({ label, href, Icon, color }) => (
                  <Link
                    key={label}
                    href={href}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${color}`} />
                    <span>{label}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </nav>

        {/* Tombol CTA Kanan */}
        <div className="hidden items-center md:flex">
          <Link
            href="/ppdb"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-amber-400"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Daftar PPDB</span>
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label="Toggle Menu"
          className="inline-flex items-center justify-center rounded-lg border border-emerald-700 bg-[#166534] p-2 text-white md:hidden"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="border-t border-emerald-800 bg-[#14532d] px-4 py-3 md:hidden">
          <nav className="flex flex-col space-y-1.5 text-xs font-semibold">
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className="rounded-lg bg-[#166534] px-3 py-2 text-white"
            >
              Beranda
            </Link>
            {MENU_DROPDOWNS.map((menu) => (
              <div key={menu.label} className="space-y-1 pt-1">
                <p className="px-3 text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
                  {menu.label}
                </p>
                {menu.items.map(({ label, href, Icon }) => (
                  <Link
                    key={label}
                    href={href}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-emerald-100 hover:bg-[#166534]"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{label}</span>
                  </Link>
                ))}
              </div>
            ))}
            <Link
              href="/berita"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2 text-emerald-100 hover:bg-[#166534]"
            >
              Berita
            </Link>
            <Link
              href="/ppdb"
              onClick={() => setOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-center font-bold text-slate-950"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Daftar PPDB</span>
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
