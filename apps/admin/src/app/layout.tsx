import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Amiri } from "next/font/google";
import { UiFeedbackProvider } from "@/components/UiFeedbackProvider";
import { AuthProvider } from "@/context/AuthContext";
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
  title: "Portal Administrasi & Asatidz — PPTQ Asnawiyyah",
  description:
    "Pusat Kontrol Administrasi, Kesantrian, Tahfidz, dan CMS PPTQ Asnawiyyah Pilangwetan.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${amiri.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-slate-50 font-sans text-slate-900 dark:bg-[#0b131e] dark:text-slate-100">
        <AuthProvider>
          <UiFeedbackProvider>{children}</UiFeedbackProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
