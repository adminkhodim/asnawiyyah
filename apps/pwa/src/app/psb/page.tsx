import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  FileSignature,
  MessageCircle,
} from "lucide-react";

const PROGRAMS = [
  {
    slug: "sd-islam-unggulan",
    badge: "Anak-anak · 6-12 Th",
    badgeCls: "bg-blue-500 text-white",
    title: "SD Islam Unggulan Asnawiyyah",
  },
  {
    slug: "tahfidz-anak",
    badge: "Anak-anak · 6-12 Th",
    badgeCls: "bg-amber-500 text-emerald-950",
    title: "Pesantren Tahfidz Anak",
  },
  {
    slug: "dewasa-putra",
    badge: "Dewasa Putra",
    badgeCls: "bg-[#0f7a46] text-white",
    title: "Pesantren Dewasa Putra",
  },
  {
    slug: "dewasa-putri",
    badge: "Dewasa Putri",
    badgeCls: "bg-purple-600 text-white",
    title: "Pesantren Dewasa Putri",
  },
] as const;

const STEPS = [
  "Isi formulir pendaftaran langsung di aplikasi ini.",
  "Panitia memverifikasi data & menghubungi via WhatsApp.",
  "Ikuti tes pemetaan / wawancara sesuai jadwal.",
  "Selesaikan daftar ulang & resmi menjadi santri.",
] as const;

const FAQS = [
  {
    q: "Kapan batas akhir pendaftaran PSB 2027/2028?",
    a: "Pendaftaran dibuka hingga kuota terpenuhi di masing-masing program.",
  },
  {
    q: "Apakah bisa konsultasi sebelum mendaftar?",
    a: "Bisa, silakan klik tombol Konsultasi Panitia (WA) di atas pada jam layanan Sabtu–Kamis, 08.00–16.00 WIB.",
  },
  {
    q: "Bagaimana jika ingin melihat rincian biaya tiap program?",
    a: "Pilih salah satu dari 4 program di atas untuk melihat rincian biaya pendaftaran & syahriyah.",
  },
] as const;

export default function PsbPage() {
  return (
    <div className="space-y-5 rounded-3xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
        <Link
          href="/"
          aria-label="Kembali"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition hover:bg-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
        <div className="leading-tight">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#0f7a46]">
            Penerimaan Santri Baru
          </p>
          <h1 className="text-base font-bold text-slate-800">
            PSB PPTQ Asnawiyyah 2027/2028
          </h1>
        </div>
      </div>

      <section className="rounded-3xl bg-gradient-to-br from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25] p-5 text-white shadow-md">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#facc15] px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-950">
            Dibuka · TA 2027/2028
          </span>
          <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[9px] font-bold text-emerald-50">
            Sampai Kuota Terpenuhi
          </span>
        </div>

        <h2 className="mt-3 text-lg font-extrabold leading-snug">
          Penerimaan Santri Baru PPTQ Asnawiyyah
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-emerald-100">
          Desa Pilangwetan, Kec. Kebonagung, Kab. Demak — mencetak generasi
          Qur&apos;ani, berakhlak mulia, dan berilmu syariah.
        </p>

        <div className="mt-4 flex flex-col gap-2">
          <Link
            href="/psb/daftar"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#facc15] px-4 py-2.5 text-xs font-extrabold text-emerald-950 shadow transition hover:bg-amber-300"
          >
            <FileSignature className="h-4 w-4" />
            <span>Isi Formulir Pendaftaran</span>
          </Link>
          <a
            href="https://wa.me/628112787866?text=Assalamu'alaikum%20Panitia%20PSB%20PPTQ%20Asnawiyyah%2C%20saya%20ingin%20bertanya%20tentang%20pendaftaran%202027%2F2028."
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Konsultasi Panitia (0811-2787-866)</span>
          </a>
        </div>
      </section>

      <section className="space-y-2.5">
        <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-800">
          <span className="h-4 w-1.5 rounded-full bg-[#0f7a46]" />
          <span>4 Pilihan Program Pendidikan</span>
        </h3>
        <div className="space-y-2">
          {PROGRAMS.map((p) => (
            <Link
              key={p.slug}
              href={`/program/${p.slug}`}
              className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50 px-3.5 py-3 transition hover:border-emerald-200"
            >
              <div className="min-w-0 space-y-1">
                <span
                  className={`inline-block rounded-full px-2 py-0.5 text-[8px] font-extrabold uppercase ${p.badgeCls}`}
                >
                  {p.badge}
                </span>
                <p className="truncate text-xs font-extrabold text-slate-800">
                  {p.title}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-2.5 rounded-2xl border border-slate-100 bg-slate-50 p-4">
        <h3 className="text-xs font-extrabold text-slate-900">
          Alur Pendaftaran
        </h3>
        <div className="space-y-2">
          {STEPS.map((s, idx) => (
            <div
              key={s}
              className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-600"
            >
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0f7a46]" />
              <span>
                <strong className="text-slate-800">{idx + 1}.</strong> {s}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-800">
          <span className="h-4 w-1.5 rounded-full bg-[#0f7a46]" />
          <span>Pertanyaan Umum (FAQ)</span>
        </h3>
        <div className="space-y-2">
          {FAQS.map((f) => (
            <details
              key={f.q}
              className="rounded-2xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
            >
              <summary className="cursor-pointer list-none text-xs font-bold text-slate-800">
                {f.q}
              </summary>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
