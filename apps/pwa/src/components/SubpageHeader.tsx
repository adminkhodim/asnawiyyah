import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface SubpageHeaderProps {
  eyebrow: string;
  title: string;
  backHref?: string;
}

export function SubpageHeader({
  eyebrow,
  title,
  backHref = "/",
}: SubpageHeaderProps) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white px-3.5 py-3 shadow-xs">
      <Link
        href={backHref}
        aria-label="Kembali"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200"
      >
        <ArrowLeft className="h-4 w-4" />
      </Link>
      <div className="min-w-0 leading-tight">
        <p className="text-[9px] font-extrabold uppercase tracking-wider text-[#0f7a46]">
          {eyebrow}
        </p>
        <h1 className="truncate text-[14px] font-extrabold text-slate-900">
          {title}
        </h1>
      </div>
    </div>
  );
}
