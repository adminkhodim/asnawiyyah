import { ExternalLink, UserPlus, CheckCircle2 } from "lucide-react";
import { SubpageHeader } from "@/components/SubpageHeader";

const STEPS = [
  "Siapkan data diri calon santri & wali santri.",
  "Pilih jenjang / program pendidikan yang dituju.",
  "Isi formulir pendaftaran online di portal resmi PSB.",
  "Pantau konfirmasi & jadwal tes/wawancara melalui panitia.",
] as const;

export default function PsbPage() {
  return (
    <div className="space-y-3.5">
      <SubpageHeader eyebrow="PENDAFTARAN" title="PSB 2027/2028" />

      <div className="rounded-2xl bg-gradient-to-br from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25] p-4 text-white shadow-sm">
        <span className="inline-block rounded-full bg-[#facc15] px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-950">
          DIBUKA
        </span>
        <h2 className="mt-2 text-base font-extrabold">
          Penerimaan Santri Baru 2027/2028
        </h2>
        <p className="mt-1 text-[11px] leading-relaxed text-emerald-100">
          Pendaftaran resmi santri baru PPTQ Asnawiyyah Pilangwetan, Kebonagung,
          Demak.
        </p>
        <a
          href="https://psb.asnawiyyah.or.id"
          target="_blank"
          rel="noreferrer"
          className="mt-3.5 flex items-center justify-center gap-1.5 rounded-xl bg-[#facc15] px-4 py-2.5 text-xs font-extrabold text-emerald-950 shadow-xs"
        >
          <UserPlus className="h-4 w-4" />
          <span>Daftar di psb.asnawiyyah.or.id</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <section className="space-y-2.5 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
        <h3 className="text-xs font-extrabold text-slate-900">
          Alur Pendaftaran Singkat
        </h3>
        <div className="space-y-2">
          {STEPS.map((step, i) => (
            <div key={step} className="flex items-start gap-2.5 text-[11px] text-slate-600">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0f7a46]" />
              <span>
                <strong className="text-slate-800">{i + 1}.</strong> {step}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
