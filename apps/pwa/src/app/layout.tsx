import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Amiri } from "next/font/google";
import { PwaHeader } from "@/components/PwaHeader";
import { BottomNav } from "@/components/BottomNav";
import { SwRegister } from "@/components/SwRegister";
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

export const metadata: Metadata = {
  title: "PPTQ Asnawiyyah - Aplikasi Mobile Santri & Wali",
  description:
    "Aplikasi PWA Resmi Pondok Pesantren Tahfidzul Qur'an Asnawiyyah Pilangwetan, Kebonagung, Demak.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Asnawiyyah",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f5c35",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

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
      <body className="min-h-full bg-[#e9eff2] font-sans text-slate-900">
        <SwRegister />
        <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col bg-[#f4f7f8] shadow-[0_0_24px_rgba(15,23,42,0.08)]">
          <PwaHeader />
          <main className="flex-1 overflow-y-auto px-3.5 pb-24 pt-3">
            {children}
          </main>
          <BottomNav />
        </div>
      </body>
    </html>
  );
}
