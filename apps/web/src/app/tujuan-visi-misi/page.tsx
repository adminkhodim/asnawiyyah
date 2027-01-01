import Link from "next/link";
import { ArrowLeft, Home, Target } from "lucide-react";

export default function VisiMisiPage() {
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
              Visi &amp; Misi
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

      {/* Main Card */}
      <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-xs sm:p-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Target className="h-4 w-4" />
          </span>
          <h2 className="text-base font-bold text-slate-900">
            Arah &amp; Tujuan
          </h2>
        </div>

        <p>
          Secara historis, pesantren merupakan lembaga pendidikan yang
          multifungsi. Disamping ia menjadi benteng pertahanan moral bangsa
          pondok pesantren juga sekaligus menjadi pusat penyiaran (dakwah)
          Islam, yang di dalamnya menekankan pada kajian tafaqquh fi ad-din
          (memahami agama secara komprehensif).
        </p>
        <p>
          Untuk bisa mengawal itu semua, setiap pesantren harus mempunyai tujuan
          yang jelas agar kedepan nilai-nilai kepesantrenan tidak luntur di
          tengah jalan. Dasar penyelenggaraan pendidikan dan pembinaan PPTQ
          Asnawiyyah sebagai Pondok Pesantren berbasis Tahfidz al-Qur&apos;an
          adalah al-amr bi al-ma&apos;ruf wa al-nahy &apos;an al-munkar
          (menganjurkan pada kebaikan dan mencegah adanya kemungkaran),
          ketakwaan, kesadaran untuk mengamalkan nilai-nilai agama, keikhlasan
          dalam mengemban amanat ilahi, kesederhanaan, dan saling menolong
          terhadap sesama manusia.
        </p>
        <p className="font-semibold text-slate-900">
          Tujuan pendirian PPTQ Asnawiyyah adalah sebagai berikut:
        </p>
        <ul className="space-y-2.5 pl-4 text-slate-700">
          <li className="list-disc">
            Membentuk dan mengembangkan generasi muslimah yang tangguh,
            berwawasan al-Qur&apos;an memiliki keimanan dan ketaqwaan,
            berakhlak mulia dan beramal sholih.
          </li>
          <li className="list-disc">
            Mengembangkan kualitas SDM melalui pendekatan Agama, ilmu
            pengetahuan dan teknologi sebagai wujud partisipasi dalam memajukan
            bangsa.
          </li>
          <li className="list-disc">
            Menegakkan ajaran Islam yang murni dengan manhaj Ahlussunnah Wal
            Jama&apos;ah dalam wadah Negara Kesatuan Republik Indonesia yang
            berdasarkan Pancasila dan UUD 45.
          </li>
        </ul>
      </div>
    </div>
  );
}
