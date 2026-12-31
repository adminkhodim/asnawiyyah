import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Amiri } from "next/font/google";
import { PSB_CONFIG } from "@/lib/psb-config";
import { fetchPsbBannerImage } from "@/lib/supabase";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const amiri = Amiri({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "700"],
});

export async function generateMetadata(): Promise<Metadata> {
  const bannerImageUrl = await fetchPsbBannerImage();

  return {
    metadataBase: new URL(PSB_CONFIG.siteUrl),
    title: `PSB ${PSB_CONFIG.academicYear} — PPTQ Asnawiyyah Pilangwetan`,
    description: `Penerimaan Santri Baru Tahun Ajaran ${PSB_CONFIG.academicYear} PPTQ Asnawiyyah Pilangwetan. Pendaftaran dibuka mulai ${PSB_CONFIG.waveStartLabel} ${PSB_CONFIG.waveEndLabel.toLowerCase()}.`,
    icons: {
      icon: "/assets/img/logo-asnawiyyah.jpg",
      shortcut: "/assets/img/logo-asnawiyyah.jpg",
      apple: "/assets/img/logo-asnawiyyah.jpg",
    },
    openGraph: {
      type: "website",
      url: PSB_CONFIG.siteUrl,
      siteName: "PSB PPTQ Asnawiyyah",
      title: `Penerimaan Santri Baru ${PSB_CONFIG.academicYear} — PPTQ Asnawiyyah`,
      description: `Pendaftaran mulai ${PSB_CONFIG.waveStartLabel} s/d Kuota Penuh. Daftar online sekarang atau unduh brosur resmi.`,
      images: [
        {
          url: bannerImageUrl,
          width: 1200,
          height: 630,
          alt: `Penerimaan Santri Baru ${PSB_CONFIG.academicYear} PPTQ Asnawiyyah Pilangwetan`,
        },
      ],
      locale: "id_ID",
    },
    twitter: {
      card: "summary_large_image",
      title: `PSB ${PSB_CONFIG.academicYear} — PPTQ Asnawiyyah Pilangwetan`,
      description: `Pendaftaran mulai ${PSB_CONFIG.waveStartLabel} s/d Kuota Penuh.`,
      images: [bannerImageUrl],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${amiri.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-slate-50 font-sans text-slate-900">
        {children}
      </body>
    </html>
  );
}
