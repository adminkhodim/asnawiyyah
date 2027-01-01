"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Home } from "lucide-react";

const DEFAULT_SEJARAH = [
  "Pondok Pesantren Tahfidz al-Qur'an Asnawiyyah (PPTQ Asnawiyyah) didirikan oleh H.M. Muchozin dan Hj. Siti Hajar Harni pada tahun 1981 di desa Pilangwetan Kebonagung Demak. Pendirian pesantren ini pada hakikatnya dilandasi oleh rasa tanggung jawab pribadi beliau selaku hamba Allah untuk membumikan al-Qur'an yaitu membentuk atau mempersiapkan manusia yang Akram (lebih bertakwa kepada Allah SWT) dan Shalih (yang mampu mewarisi bumi ini dalam arti luas, mengelola, memanfaatkan, menyeimbangkan dan melestarikan) dengan tujuan akhir سعادة الدارين.",
  "Pemberian nama Asnawiyyah merupakan Tafa'ul terhadap kakek dari pengasuh PPTQ Asnawiyyah yaitu H.M. Muchozin yang bernama K. Asnawi, seorang tokoh agama di desa Pilangwetan. Dengan pemberian nama tersebut diharapkan PPTQ Asnawiyyah kelak menjadi pesantren atau lembaga pendidikan Islam yang mampu memberikan sinar pencerahan yang menerangi dan mengarahkan umat dalam menggapai kebahagiaan dunia dan akhirat (al-sa'adah fi al-darayn).",
  "PPTQ Asnawiyyah bermula dari sebuah tempat mengaji bagi pemudi-pemudi desa Pilangwetan, kegiatan tersebut diasuh secara langsung oleh Hj. Siti Hajar Harni dengan menempati ruang depan rumah beliau. Hal tersebut berjalan mulai tahun 1978, hingga pada akhirnya pada awal tahun 1981 ada santri luar yang ingin belajar al-Qur'an kepada murid Hadrotus Syaikh KH. Arwani Kudus ini. Karena pada saat itu beliau belum mempunyai tempat untuk para santri dari luar (santri tetap), maka santri pertama PPTQ Asnawiyyah tersebut yang tak lain adalah Musyafa'ah (sekarang menjadi pengasuh PP. An-Nur Mranggen), Hifdliyah (Sekarang mengelola Yayasan anak yatim-piatu di Semarang), Syarofah (Sekarang menjadi istri bapak Zuhdi, S.Pd.), Masnu'ah dan Hazinah hanya menempati kamar kecil satu atap dengan pengasuh.",
  "Setelah beberapa bulan menempati tempat yang sangat sederhana dan sempit tersebut, akhirnya pada akhir tahun 1981 pengasuh memutuskan membuatkan rumah tersendiri untuk para santri yang letaknya di belakang rumah beliau. Rumah kecil cikal bakal asrama santri Asnawiyyah ini mempunyai 1 kamar tidur, 1 kamar dapur dan ruang tengah dijadikan sebagai musholla. Untuk MCK para santri masih ikut dengan nDalem. Dari rumah kecil itulah proses ngangsu kaweruh oleh para santri berjalan dengan khidmat dengan fasilitas yang serba terbatas.",
];

export default function SejarahPage() {
  const [dbText, setDbText] = useState<string>("");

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
            const val =
              r.sejarah ||
              r.sejarah_berdirinya ||
              r.sejarah_pesantren ||
              ((r.key === "sejarah" ||
                r.key === "sejarah_berdirinya" ||
                r.key === "sejarah_pesantren") &&
                r.value);
            if (typeof val === "string" && val.trim()) {
              setDbText(val.replace(/<[^>]+>/g, " ").trim());
              break;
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
              Sejarah Berdirinya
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

      <div className="rounded-3xl border border-emerald-100 bg-emerald-50 p-5">
        <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#0f7a46]">
          Didirikan
        </p>
        <p className="mt-1 text-4xl font-black text-emerald-950">1981</p>
        <p className="mt-0.5 text-xs font-semibold text-[#0f7a46]">
          5 Desember 1981
        </p>
      </div>

      <div className="space-y-3 rounded-3xl border border-slate-100 bg-slate-50 p-5 text-xs leading-relaxed text-slate-600">
        {dbText ? (
          <p className="whitespace-pre-line">{dbText}</p>
        ) : (
          DEFAULT_SEJARAH.map((p, idx) => <p key={idx}>{p}</p>)
        )}
      </div>
    </div>
  );
}
