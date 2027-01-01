import { ExternalLink, Landmark, MapPin, Target, History } from "lucide-react";
import { SubpageHeader } from "@/components/SubpageHeader";

export default function ProfilPage() {
  return (
    <div className="space-y-3.5">
      <SubpageHeader eyebrow="TENTANG KAMI" title="Profil PPTQ Asnawiyyah" />

      <div className="rounded-2xl bg-gradient-to-br from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25] p-4 text-white shadow-sm">
        <div className="flex items-center gap-3">
          <img
            src="/assets/img/logo-asnawiyyah.jpg"
            alt="Logo PPTQ Asnawiyyah"
            className="h-12 w-12 rounded-2xl border border-white/30 object-cover"
          />
          <div>
            <h2 className="text-sm font-extrabold">PPTQ Asnawiyyah</h2>
            <p className="mt-0.5 flex items-center gap-1 text-[10px] text-emerald-100">
              <MapPin className="h-3 w-3 text-[#facc15]" />
              Pilangwetan, Kebonagung, Kab. Demak
            </p>
          </div>
        </div>
      </div>

      <section className="space-y-2.5">
        <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
          <h3 className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
            <History className="h-4 w-4 text-[#0f7a46]" />
            <span>Sejarah Singkat</span>
          </h3>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
            Didirikan pada 5 Desember 1981 di Pilangwetan, Kebonagung, Demak,
            Pondok Pesantren Tahfidzul Qur&apos;an Asnawiyyah terus berkhidmah
            membina generasi penghafal Al-Qur&apos;an dan berilmu agama.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
          <h3 className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
            <Target className="h-4 w-4 text-[#0f7a46]" />
            <span>Visi &amp; Misi</span>
          </h3>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
            Menjadikan hafalan Al-Qur&apos;an sebagai cerminan akhlak, menguasai
            khazanah keilmuan Islam salafiyah, serta siap berkontribusi bagi umat
            dan bangsa.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
          <h3 className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
            <Landmark className="h-4 w-4 text-[#0f7a46]" />
            <span>Alamat Lengkap</span>
          </h3>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
            Pilangwetan RT 03 / RW 01, Kecamatan Kebonagung, Kabupaten Demak,
            Jawa Tengah 59583.
          </p>
        </div>
      </section>

      <a
        href="https://www.asnawiyyah.or.id/profil"
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-[#0f5c35] shadow-xs"
      >
        <span>Lihat Profil &amp; Kepengurusan Lengkap</span>
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}
