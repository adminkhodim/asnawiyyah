"use client";

import { usePathname } from "next/navigation";
import { PwaHeader } from "@/components/PwaHeader";
import { BottomNav } from "@/components/BottomNav";

export function PwaShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isQuranMode = pathname?.startsWith("/ibadah/quran");

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col bg-[#f4f7f8] shadow-[0_0_24px_rgba(15,23,42,0.08)]">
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
