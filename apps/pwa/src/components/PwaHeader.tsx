import Link from "next/link";
import { Bell } from "lucide-react";

export function PwaHeader() {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between bg-emerald-700 px-4 text-white shadow-sm">
      <Link href="/" className="flex items-center gap-2.5">
        <img
          src="/assets/img/logo-asnawiyyah.jpg"
          alt="Logo PPTQ Asnawiyyah"
          className="h-9 w-9 rounded-full border border-white/30 object-cover"
        />
        <div className="leading-tight">
          <div className="text-sm font-extrabold tracking-tight">
            PPTQ ASNAWIYYAH
          </div>
          <div className="text-[10px] font-medium tracking-wide text-emerald-100">
            PILANGWETAN · KEBONAGUNG · DEMAK
          </div>
        </div>
      </Link>
      <Link
        href="/pengaturan"
        aria-label="Pemberitahuan & Approval Izin"
        className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-amber-300 transition hover:bg-white/20"
      >
        <Bell className="h-4.5 w-4.5" />
      </Link>
    </header>
  );
}
