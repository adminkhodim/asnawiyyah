"use client";

import { useState } from "react";
import { Menu, X, FileSignature, Search } from "lucide-react";
import { PSB_CONFIG } from "@/lib/psb-config";
import { ShareButton } from "@/components/ShareButton";

const NAV_LINKS = [
  { label: "Keunggulan", href: "#keunggulan" },
  { label: "Program", href: "#program" },
  { label: "Alur & Jadwal", href: "#alur" },
  { label: "Biaya & Syarat", href: "#biaya" },
  { label: "FAQ", href: "#faq" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-[#14532d]/95 text-white shadow-md backdrop-blur-md no-print">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        {/* Logo & Judul disamakan dengan web public */}
        <a href="#beranda" className="group flex shrink-0 items-center">
          <img
            src="/assets/img/brand-header.png"
            alt="PPTQ Asnawiyyah"
            width={180}
            height={44}
            className="h-11 w-auto object-contain transition-transform group-hover:scale-105"
          />
        </a>

        <nav className="hidden items-center gap-1 text-xs md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-xl px-3.5 py-2 font-bold text-emerald-100 transition hover:bg-[#166534] hover:text-white"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ShareButton variant="subtle" />
          <a
            href={PSB_CONFIG.ppdbUrl}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/20"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Cek Status</span>
          </a>
          <a
            href={PSB_CONFIG.ppdbUrl}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-xs transition hover:bg-amber-400"
          >
            <FileSignature className="h-3.5 w-3.5" />
            <span>Daftar Sekarang</span>
          </a>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 text-white md:hidden"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-[#14532d] px-4 py-4 shadow-lg md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-bold text-emerald-100 hover:bg-[#166534] hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
            <a
              href={PSB_CONFIG.ppdbUrl}
              onClick={() => setOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 py-2.5 text-xs font-bold text-white"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Cek Status</span>
            </a>
            <a
              href={PSB_CONFIG.ppdbUrl}
              onClick={() => setOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-xs font-extrabold text-slate-950"
            >
              <FileSignature className="h-3.5 w-3.5" />
              <span>Daftar</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
