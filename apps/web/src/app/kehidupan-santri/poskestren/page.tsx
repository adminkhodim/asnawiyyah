import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Clock,
  HeartPulse,
  MessageCircle,
  Stethoscope,
} from "lucide-react";

const LAYANAN_KESEHATAN = [
  {
    title: "Pemeriksaan Kesehatan Harian",
    desc: "Layanan pemeriksaan awal, penanganan keluhan ringan, dan pemberian obat P3K bagi santri.",
    Icon: Stethoscope,
  },
  {
    title: "Screening & Imunisasi Berkala",
    desc: "Bekerja sama dengan Puskesmas Kebonagung untuk pemeriksaan kesehatan dan imunisasi rutin.",
    Icon: Activity,
  },
  {
    title: "Rujukan & Koordinasi Wali Santri",
    desc: "Penanganan rujukan cepat ke fasilitas kesehatan terdekat serta informasi ke wali santri.",
    Icon: HeartPulse,
  },
];

export default function PoskestrenPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex items-center gap-3">
        <Link
          href="/layanan"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <p className="text-[10px] font-bold tracking-wider text-emerald-700 uppercase">
            KESEHATAN SANTRI
          </p>
          <h1 className="text-xl font-extrabold text-slate-900">
            Pos Kesehatan Pesantren (Poskestren)
          </h1>
        </div>
      </div>

      {/* Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#0a4a2e] to-[#0f6840] p-6 text-white shadow-md sm:p-8">
        <h2 className="text-lg font-extrabold sm:text-2xl">
          Menjaga Kesehatan Jasmani &amp; Lingkungan Santri
        </h2>
        <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-emerald-100/90 sm:text-sm">
          Poskestren PPTQ Asnawiyyah hadir sebagai garda terdepan layanan
          kesehatan preventif, kuratif ringan, serta edukasi pola hidup bersih
          dan sehat di asrama.
        </p>
      </div>

      {/* Grid Layanan */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {LAYANAN_KESEHATAN.map(({ title, desc, Icon }) => (
          <div
            key={title}
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Icon className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-sm font-extrabold text-slate-900">
              {title}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              {desc}
            </p>
          </div>
        ))}
      </div>

      {/* Jam Layanan & Kontak */}
      <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <Clock className="h-5 w-5 shrink-0 text-emerald-700" />
          <div>
            <p className="font-bold text-slate-900">Jam Operasional Piket</p>
            <p>Setiap hari • Siaga 24 Jam untuk kondisi darurat santri</p>
          </div>
        </div>
        <a
          href="https://wa.me/6282322998290"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Hubungi Petugas Kesehatan</span>
        </a>
      </div>
    </div>
  );
}
