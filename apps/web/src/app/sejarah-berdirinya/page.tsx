import Link from "next/link";
import { ArrowLeft, Home } from "lucide-react";

export default function SejarahPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/profil"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="text-[10px] font-bold tracking-wider text-emerald-700 uppercase">
              PROFIL PPTQ ASNAWIYYAH
            </p>
            <h1 className="text-xl font-extrabold text-slate-900">
              Sejarah Berdirinya
            </h1>
          </div>
        </div>
        <Link
          href="/"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50"
        >
          <Home className="h-4 w-4" />
        </Link>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Card: 1981 */}
        <div className="rounded-3xl border border-emerald-100 bg-emerald-50/70 p-6 text-center lg:col-span-2">
          <p className="text-[10px] font-bold tracking-wider text-emerald-700 uppercase">
            DIDIRIKAN
          </p>
          <p className="mt-1 text-3xl font-extrabold text-emerald-800">1981</p>
          <p className="mt-1 text-xs font-medium text-emerald-700">
            5 Desember 1981
          </p>
        </div>

        {/* Right Card: Narrative */}
        <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-xs sm:p-8 lg:col-span-10">
          <p>
            Pondok Pesantren Tahfidz al-Qur&apos;an Asnawiyyah (PPTQ
            Asnawiyyah) didirikan oleh <strong>H.M. Muchozin</strong> dan{" "}
            <strong>Hj. Siti Hajar Harni</strong> pada tahun 1981 di desa
            Pilangwetan Kebonagung Demak. Pendirian pesantren ini pada
            hakikatnya dilandasi oleh rasa tanggung jawab pribadi beliau selaku
            hamba Allah untuk membumikan al-Qur&apos;an yaitu membentuk atau
            mempersiapkan manusia yang Akram (lebih bertakwa kepada Allah SWT)
            dan Shalih (yang mampu mewarisi bumi ini dalam arti luas, mengelola,
            memanfaatkan, menyeimbangkan dan melestarikan) dengan tujuan akhir{" "}
            <span className="font-arabic text-base">سعادة الدارين</span>.
          </p>
          <p>
            Pemberian nama Asnawiyyah merupakan Tafa&apos;ul terhadap kakek dari
            pengasuh PPTQ Asnawiyyah yaitu H.M. Muchozin yang bernama K. Asnawi,
            seorang tokoh agama di desa Pilangwetan. Dengan pemberian nama
            tersebut diharapkan PPTQ Asnawiyyah kelak menjadi pesantren atau
            lembaga pendidikan Islam yang mampu memberikan sinar pencerahan yang
            menerangi dan mengarahkan umat dalam menggapai kebahagiaan dunia dan
            akhirat (al-sa&apos;adah fi al-darayn).
          </p>
          <p>
            PPTQ Asnawiyyah bermula dari sebuah tempat mengaji bagi
            pemudi-pemudi desa Pilangwetan, kegiatan tersebut diasuh secara
            langsung oleh Hj. Siti Hajar Harni dengan menempati ruang depan
            rumah beliau. Hal tersebut berjalan mulai tahun 1978, hingga pada
            akhirnya pada awal tahun 1981 ada santri luar yang ingin belajar
            al-Qur&apos;an kepada murid Hadrotus Syaikh KH. Arwani Kudus ini.
            Karena pada saat itu beliau belum mempunyai tempat untuk para santri
            dari luar (santri tetap), maka santri pertama PPTQ Asnawiyyah
            tersebut yang tak lain adalah Musyafa&apos;ah (sekarang menjadi
            pengasuh PP. An-Nur Mranggen), Hifdliyah (Sekarang mengelola Yayasan
            anak yatim-piatu di Semarang), Syarofah (Sekarang menjadi istri
            bapak Zuhdi, S.Pd.), Masnu&apos;ah dan Hazinah hanya menempati kamar
            kecil satu atap dengan pengasuh.
          </p>
          <p>
            Setelah beberapa bulan menempati tempat yang sangat sederhana dan
            sempit tersebut, akhirnya pada akhir tahun 1981 pengasuh memutuskan
            membuatkan rumah tersendiri untuk para santri yang letaknya di
            belakang rumah beliau. Rumah kecil cikal bakal asrama santri
            Asnawiyyah ini mempunyai 1 kamar tidur, 1 kamar dapur dan ruang
            tengah dijadikan sebagai musholla. Untuk MCK para santri masih ikut
            dengan nDalem. Dari rumah kecil itulah proses ngangsu kaweruh oleh
            para santri berjalan dengan khidmat dengan fasilitas yang serba
            terbatas.
          </p>
        </div>
      </div>
    </div>
  );
}
