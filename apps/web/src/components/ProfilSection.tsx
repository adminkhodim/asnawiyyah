const PILLARS = [
  {
    badge: "01",
    title: "Tahsin & Standarisasi",
    desc: "Pembenaran makharijul huruf dan sifat huruf secara komprehensif sebelum menghafal.",
  },
  {
    badge: "02",
    title: "Tahfidz Mutqin",
    desc: "Metode setoran hafalan baru terstruktur dengan target terukur berstandar sanad.",
  },
  {
    badge: "03",
    title: "Muroja'ah Terjadwal",
    desc: "Sistem penjagaan hafalan melalui pengulangan intensif dan ujian tasmi' bil ghoib.",
  },
];

export function ProfilSection() {
  return (
    <section id="profil" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Kutipan Pengasuh */}
          <div className="space-y-4 lg:col-span-5 lg:border-r lg:border-slate-100 lg:pr-8">
            <div className="flex items-center gap-3.5">
              <img
                src="/assets/img/abi-cholil.jpg"
                alt="KH. Ibrahim Cholilullah"
                className="h-12 w-12 rounded-full object-cover ring-2 ring-emerald-100"
              />
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  KH. Ibrahim Cholilullah
                </h3>
                <p className="text-xs text-slate-500">
                  Pengasuh &amp; Pimpinan Pesantren
                </p>
              </div>
            </div>
            <blockquote className="text-xs italic leading-relaxed text-slate-600 sm:text-sm">
              &ldquo;Pendidikan pesantren bukan sekadar transfer ilmu
              pengetahuan, melainkan penanaman adab dan integritas moral yang
              berakar pada keteladanan salafus shalih.&rdquo;
            </blockquote>
          </div>

          {/* 3 Pilar */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 lg:col-span-7">
            {PILLARS.map((item) => (
              <div key={item.badge} className="space-y-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-xs font-bold text-emerald-700">
                  {item.badge}
                </span>
                <h4 className="text-sm font-bold text-slate-900">
                  {item.title}
                </h4>
                <p className="text-xs leading-relaxed text-slate-500">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
