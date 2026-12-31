import { MessageCircle } from "lucide-react";
import { buildWaUrl, PSB_CONFIG } from "@/lib/psb-config";

export function FloatingWaButton() {
  const url = buildWaUrl(
    `Assalamu'alaikum Panitia PSB PPTQ Asnawiyyah, saya ingin konsultasi pendaftaran santri baru TA ${PSB_CONFIG.academicYear}.`
  );

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      aria-label="Hubungi Panitia PSB via WhatsApp"
      className="fixed right-5 bottom-5 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white shadow-xl shadow-emerald-950/30 transition hover:scale-105 hover:bg-emerald-700 no-print"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">Tanya Panitia</span>
    </a>
  );
}
