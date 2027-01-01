import Link from "next/link";
import { Clock, MapPin, MessageCircle } from "lucide-react";

const PROFIL_LINKS = [
  { label: "Profil & Sejarah", href: "/sejarah-berdirinya" },
  { label: "Visi & Misi", href: "/tujuan-visi-misi" },
  { label: "Struktur Pengurus", href: "/struktur-kepengurusan" },
  { label: "Semua Program", href: "/pendidikan/semua-program-pilihan" },
  { label: "PPDB Online", href: "/ppdb" },
];

const SANTRI_LINKS = [
  { label: "Jadwal Kegiatan", href: "/kehidupan-santri/jadwal-kegiatan" },
  { label: "Unit Kegiatan (UKS)", href: "/kehidupan-santri/unit-kegiatan" },
  { label: "Alumni (HASANAH)", href: "/kehidupan-santri/ikatan-alumni" },
  { label: "AsnawiyyahNews", href: "/berita" },
  { label: "Galeri Foto & Video", href: "/layanan/galeri" },
];

export function Footer() {
  return (
    <footer className="mt-auto border-t border-emerald-500/20 bg-gradient-to-b from-[#0a2e1b] to-[#061d11] text-emerald-100/80">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Kolom 1: Identitas & Deskripsi */}
          <div className="space-y-4 lg:col-span-4">
            <Link href="/" className="inline-block">
              <img
                src="/assets/img/brand-header.png"
                alt="PPTQ Asnawiyyah"
                width={180}
                height={44}
                className="h-11 w-auto object-contain"
              />
            </Link>
            <p className="max-w-sm text-xs leading-relaxed text-emerald-100/75">
              Pondok Pesantren Tahfidzul Qur&apos;an Asnawiyyah Pilangwetan
              berdiri sejak 1981, memadukan pendidikan Al-Qur&apos;an bersanad,
              kajian kitab kuning, dan pendidikan formal unggulan.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href="https://www.instagram.com/pptqasnawiyyah"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
              >
                Instagram
              </a>
              <a
                href="https://www.youtube.com/@pptqasnawiyyah"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
              >
                YouTube
              </a>
              <a
                href="https://www.facebook.com/pptqasnawiyyah"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
              >
                Facebook
              </a>
            </div>
          </div>

          {/* Kolom 2: Profil & Pendidikan */}
          <div className="space-y-3 lg:col-span-2">
            <h3 className="text-xs font-extrabold tracking-wider text-white uppercase">
              Profil &amp; Program
            </h3>
            <ul className="space-y-2 text-xs">
              {PROFIL_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="transition hover:text-amber-400"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Kolom 3: Kehidupan Santri & Informasi */}
          <div className="space-y-3 lg:col-span-3">
            <h3 className="text-xs font-extrabold tracking-wider text-white uppercase">
              Santri &amp; Informasi
            </h3>
            <ul className="space-y-2 text-xs">
              {SANTRI_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="transition hover:text-amber-400"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Kolom 4: Kontak & Sekretariat */}
          <div className="space-y-3 lg:col-span-3">
            <h3 className="text-xs font-extrabold tracking-wider text-white uppercase">
              Sekretariat Pesantren
            </h3>
            <div className="space-y-2.5 text-xs">
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  Desa Pilangwetan, Kec. Kebonagung, Kab. Demak, Jawa Tengah
                </span>
              </p>
              <p className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>Sabtu – Kamis, 08.00 – 16.00 WIB</span>
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/layanan"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-600"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Pusat Layanan</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-10 border-t border-white/10 pt-6 text-center text-[11px] text-emerald-200/70">
          <p>
            © 2026 PPTQ Asnawiyyah Pilangwetan. All Rights Reserved. •{" "}
            <a
              href="https://khodim.com"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-amber-400 hover:underline"
            >
              khodim.com
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
