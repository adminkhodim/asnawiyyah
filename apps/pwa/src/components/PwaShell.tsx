"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { PwaHeader } from "@/components/PwaHeader";
import { BottomNav } from "@/components/BottomNav";

export function PwaShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isQuranMode = pathname?.startsWith("/ibadah/quran");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("asnawiyyah_pwa_theme");
      document.documentElement.classList.toggle("dark", saved === "dark");
    } catch {
      // Ignore
    }
  }, []);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col bg-[#f4f7f8] text-slate-900 shadow-[0_0_24px_rgba(15,23,42,0.08)] dark:bg-[#0b131e] dark:text-slate-100">
      {!isQuranMode && <PwaHeader />}
      <main
        className={`flex-1 overflow-y-auto px-3.5 pt-3 ${
          isQuranMode ? "pb-4" : "pb-24"
        }`}
      >
        {children}
      </main>
      {!isQuranMode && <BottomNav />}
    </div>
  );
}
