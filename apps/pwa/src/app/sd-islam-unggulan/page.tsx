import { ExternalLink, School, Award, BookOpenCheck, Users } from "lucide-react";
import { SubpageHeader } from "@/components/SubpageHeader";

const HIGHLIGHTS = [
  { label: "Kurikulum Terpadu", desc: "Memadukan kurikulum nasional dengan nilai-nilai Qur'ani.", icon: BookOpenCheck },
  { label: "Karakter & Disiplin", desc: "Pembiasaan ibadah harian, adab, dan kepramukaan rutin.", icon: Award },
  { label: "Lingkungan Pesantren", desc: "Pembinaan langsung di lingkungan PPTQ Asnawiyyah.", icon: Users },
] as const;

export default function SdIslamUnggulanPage() {
  return (
    <div className="space-y-3.5">
      <SubpageHeader eyebrow="PENDIDIKAN FORMAL" title="SD Islam Unggulan" />

      <div className="rounded-2xl bg-gradient-to-br from-[#0284c7] to-[#0369a1] p-4 text-white shadow-sm">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
          <School className="h-5 w-5" />
        </span>
        <h2 className="mt-2.5 text-base font-extrabold">
          SD Islam Unggulan Asnawiyyah
        </h2>
        <p className="mt-1 text-[11px] leading-relaxed text-sky-100">
          Pilangwetan, Kebonagung, Kab. Demak — mencetak generasi cerdas,
          disiplin, dan berakhlakul karimah.
        </p>
      </div>

      <div className="space-y-2.5">
        {HIGHLIGHTS.map(({ label, desc, icon: Icon }) => (
          <div
            key={label}
            className="flex items-start gap-3 rounded-2xl border border-slate-200/70 bg-white p-3.5 shadow-xs"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Icon className="h-4.5 w-4.5" />
            </span>
            <div>
              <h3 className="text-xs font-extrabold text-slate-900">{label}</h3>
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                {desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      <a
        href="https://www.asnawiyyah.or.id/sd-islam-unggulan"
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0f5c35] px-4 py-2.5 text-xs font-bold text-white shadow-xs"
      >
        <span>Buka Halaman Resmi SD Islam Unggulan</span>
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}
