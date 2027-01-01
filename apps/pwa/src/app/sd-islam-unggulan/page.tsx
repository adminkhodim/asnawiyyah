import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";

export default function SdIslamUnggulanPage() {
  return (
    <div className="flex flex-col overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-white px-3.5 py-2.5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f5c35] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#0a3f25]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Beranda</span>
        </Link>
        <a
          href="https://www.asnawiyyah.or.id/sd-islam-unggulan/"
          target="_blank"
          rel="noreferrer"
          aria-label="Buka di tab baru"
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50"
        >
          <span>Tab Baru</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      <iframe
        src="https://www.asnawiyyah.or.id/sd-islam-unggulan/"
        title="SD Islam Unggulan Asnawiyyah"
        className="h-[calc(100vh-190px)] min-h-[520px] w-full border-0 bg-white"
        loading="lazy"
      />
    </div>
  );
}
