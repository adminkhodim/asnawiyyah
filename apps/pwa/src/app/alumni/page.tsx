import { ExternalLink, GraduationCap, Users } from "lucide-react";
import { SubpageHeader } from "@/components/SubpageHeader";

export default function AlumniPage() {
  return (
    <div className="space-y-3.5">
      <SubpageHeader eyebrow="SILATURAHMI" title="Ikatan Alumni" />

      <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 p-4 text-white shadow-sm">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
          <GraduationCap className="h-5 w-5" />
        </span>
        <h2 className="mt-2.5 text-base font-extrabold">
          Jejaring Alumni PPTQ Asnawiyyah
        </h2>
        <p className="mt-1 text-[11px] leading-relaxed text-amber-50">
          Menjaga sanad silaturahmi, ukhuwah, dan pendataan alumni dari seluruh
          angkatan.
        </p>
      </div>

      <div className="space-y-2.5 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
            <Users className="h-4.5 w-4.5" />
          </span>
          <div>
            <h3 className="text-xs font-extrabold text-slate-900">
              Pendataan Alumni Resmi
            </h3>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
              Alumni dapat memperbarui data domisili, profesi, dan tahun lulus
              agar tetap terhubung dengan agenda pesantren.
            </p>
          </div>
        </div>

        <a
          href="https://www.asnawiyyah.or.id/kehidupan-santri/ikatan-alumni/form-data-alumni"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0f5c35] px-4 py-2.5 text-xs font-bold text-white"
        >
          <span>Isi Form Data Alumni</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
