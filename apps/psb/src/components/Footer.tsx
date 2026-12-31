import { Clock, ExternalLink, MapPin, MessageCircle } from "lucide-react";
import { buildWaUrl, PSB_CONFIG } from "@/lib/psb-config";

export function Footer() {
  const waUrl = buildWaUrl(
    `Assalamu'alaikum Panitia PSB PPTQ Asnawiyyah, saya ingin informasi pendaftaran santri baru TA ${PSB_CONFIG.academicYear}.`
  );

  return (
    <footer className="mt-auto border-t border-emerald-500/20 bg-gradient-to-b from-[#0a2e1b] to-[#061d11] text-emerald-100/80 no-print">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <img
              src="/assets/img/brand-header.png"
              alt="PPTQ Asnawiyyah"
              className="h-11 w-auto object-contain"
            />
            <p className="max-w-sm text-xs leading-relaxed text-emerald-100/75">
              Portal resmi Penerimaan Santri Baru (PSB) Tahun Ajaran{" "}
              {PSB_CONFIG.academicYear} Pondok Pesantren Tahfidzul Qur&apos;an
              Asnawiyyah Pilangwetan.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={PSB_CONFIG.social.instagram}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
              >
                Instagram
              </a>
              <a
                href={PSB_CONFIG.social.youtube}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
              >
                YouTube
              </a>
              <a
                href={PSB_CONFIG.social.facebook}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
              >
                Facebook
              </a>
            </div>
          </div>

          <div className="space-y-3 md:col-span-3">
            <h3 className="text-xs font-extrabold tracking-wider text-white uppercase">
              Navigasi
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <a href="#program" className="hover:text-amber-300">
                  Pilihan Program
                </a>
              </li>
              <li>
                <a href="#alur" className="hover:text-amber-300">
                  Jadwal &amp; Alur Daftar
                </a>
              </li>
              <li>
                <a href="#biaya" className="hover:text-amber-300">
                  Ringkasan Biaya &amp; Syarat
                </a>
              </li>
              <li>
                <a href={PSB_CONFIG.ppdbUrl} className="hover:text-amber-300">
                  Formulir &amp; Cek Status
                </a>
              </li>
              <li>
                <a
                  href={PSB_CONFIG.mainSiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-amber-300"
                >
                  <span>Website Utama</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-3 md:col-span-4">
            <h3 className="text-xs font-extrabold tracking-wider text-white uppercase">
              Sekretariat &amp; Panitia PSB
            </h3>
            <div className="space-y-2 text-xs">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>{PSB_CONFIG.address}</span>
              </p>
              <p className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>{PSB_CONFIG.serviceHours}</span>
              </p>
            </div>
            <div className="pt-1">
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-500"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WA Panitia: {PSB_CONFIG.whatsappDisplay}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-5 text-center text-[11px] text-emerald-200/70">
          © 2027 PPTQ Asnawiyyah Pilangwetan •{" "}
          <a
            href={PSB_CONFIG.siteUrl}
            className="font-semibold text-amber-300 hover:underline"
          >
            psb.asnawiyyah.or.id
          </a>
        </div>
      </div>
    </footer>
  );
}
