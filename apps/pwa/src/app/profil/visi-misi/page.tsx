"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Home, Target } from "lucide-react";

interface VisiMisiData {
  visi: string;
  misi: string;
  tujuan: string;
}

const DEFAULT_TUJUAN = [
  "Membentuk dan mengembangkan generasi muslimah yang tangguh, berwawasan al-Qur'an memiliki keimanan dan ketaqwaan, berakhlak mulia dan beramal sholih.",
  "Mengembangkan kualitas SDM melalui pendekatan Agama, ilmu pengetahuan dan teknologi sebagai wujud partisipasi dalam memajukan bangsa.",
  "Menegakkan ajaran Islam yang murni dengan manhaj Ahlussunnah Wal Jama'ah dalam wadah Negara Kesatuan Republik Indonesia yang berdasarkan Pancasila dan UUD 45.",
];

export default function VisiMisiPage() {
  const [dbData, setDbData] = useState<VisiMisiData | null>(null);

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) return;

    fetch(`${sbUrl}/rest/v1/pengaturan?select=*`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((rows) => {
        if (!mounted || !Array.isArray(rows)) return;
        for (const r of rows) {
          if (r && typeof r === "object") {
            const raw =
              r.visi_misi ||
              r.tujuan_visi_misi ||
              ((r.key === "visi_misi" || r.key === "tujuan_visi_misi") &&
                r.value);
            if (!raw) continue;

            if (typeof raw === "object" && raw !== null) {
              const obj = raw as Record<string, unknown>;
              const visi = String(obj.visi || "").trim();
              const misi = Array.isArray(obj.misi)
                ? obj.misi.join("\n")
                : String(obj.misi || "").trim();
              const tujuan = String(obj.tujuan || "").trim();
              if (visi || misi || tujuan) {
                setDbData({ visi, misi, tujuan });
                break;
              }
            } else if (typeof raw === "string" && raw.trim()) {
              try {
                const parsed = JSON.parse(raw) as Record<string, unknown>;
                const visi = String(parsed.visi || "").trim();
                const misi = Array.isArray(parsed.misi)
                  ? parsed.misi.join("\n")
                  : String(parsed.misi || "").trim();
                const tujuan = String(parsed.tujuan || "").trim();
                if (visi || misi || tujuan) {
                  setDbData({ visi, misi, tujuan });
                  break;
                }
              } catch {
                setDbData({ visi: raw.trim(), misi: "", tujuan: "" });
                break;
              }
            }
          }
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="space-y-5 rounded-3xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Link
            href="/profil"
            aria-label="Kembali ke Profil"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="leading-tight">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0f7a46]">
              Profil PPTQ Asnawiyyah
            </p>
            <h1 className="text-base font-bold text-slate-800">
              Visi &amp; Misi
            </h1>
          </div>
        </div>
        <Link
          href="/"
          aria-label="Kembali ke Beranda"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-slate-200"
        >
          <Home className="h-4 w-4" />
        </Link>
      </div>

      <div className="space-y-4 rounded-3xl border border-slate-100 bg-slate-50 p-5 text-xs leading-relaxed text-slate-600">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-100 bg-white text-[#0f7a46] shadow-xs">
            <Target className="h-5 w-5" />
          </span>
          <h2 className="text-sm font-extrabold text-slate-800">
            Arah &amp; Tujuan
          </h2>
        </div>

        {dbData ? (
          <div className="space-y-3">
            {dbData.visi && (
              <div>
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#0f7a46]">
                  Visi
                </h3>
                <p className="mt-1 whitespace-pre-line">{dbData.visi}</p>
              </div>
            )}
            {dbData.misi && (
              <div>
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#0f7a46]">
                  Misi
                </h3>
                <p className="mt-1 whitespace-pre-line">{dbData.misi}</p>
              </div>
            )}
            {dbData.tujuan && (
              <div>
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#0f7a46]">
                  Tujuan
                </h3>
                <p className="mt-1 whitespace-pre-line">{dbData.tujuan}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <p>
              Secara historis, pesantren merupakan lembaga pendidikan yang
              multifungsi. Disamping ia menjadi benteng pertahanan moral bangsa
              pondok pesantren juga sekaligus menjadi pusat penyiaran (dakwah)
              Islam, yang di dalamnya menekankan pada kajian tafaqquh fi ad-din
              (memahami agama secara komprehensif).
            </p>
            <p>
              Untuk bisa mengawal itu semua, setiap pesantren harus mempunyai
              tujuan yang jelas agar kedepan nilai-nilai kepesantrenan tidak
              luntur di tengah jalan. Dasar penyelenggaraan pendidikan dan
              pembinaan PPTQ Asnawiyyah sebagai Pondok Pesantren berbasis
              Tahfidz al-Qur&apos;an adalah al-amr bi al-ma&apos;ruf wa al-nahy
              &apos;an al-munkar (menganjurkan pada kebaikan dan mencegah adanya
              kemungkaran), ketakwaan, kesadaran untuk mengamalkan nilai-nilai
              agama, keikhlasan dalam mengemban amanat ilahi, kesederhanaan, dan
              saling menolong terhadap sesama manusia.
            </p>
            <p className="font-bold text-slate-800">
              Tujuan pendirian PPTQ Asnawiyyah adalah sebagai berikut:
            </p>
            <ul className="list-disc space-y-2 pl-4">
              {DEFAULT_TUJUAN.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
