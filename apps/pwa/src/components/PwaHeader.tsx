import Link from "next/link";
import { Bell } from "lucide-react";

export function PwaHeader() {
  return (
    <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between bg-[#0f5c35] px-3.5 text-white shadow-sm">
      <Link href="/" className="flex items-center">
        <img
          src="/assets/img/brand-header.png"
          alt="PPTQ Asnawiyyah"
          className="h-9 w-auto object-contain"
        />
      </Link>
      <Link
        href="/notifikasi"
        aria-label="Pemberitahuan & Approval Izin"
        className="flex h-9 w-9 items-center justify-center rounded-full bg-white/12 text-[#facc15] transition hover:bg-white/20"
      >
        <Bell className="h-[18px] w-[18px] fill-[#facc15]" />
      </Link>
    </header>
  );
}
