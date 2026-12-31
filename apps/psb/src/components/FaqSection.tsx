"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { FAQ_LIST } from "@/lib/psb-config";

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="mb-8 text-center">
        <p className="text-sm font-bold tracking-wider text-emerald-800 uppercase">
          Tanya Jawab
        </p>
        <h2 className="mt-1 font-serif text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Pertanyaan yang Sering Diajukan
        </h2>
      </div>

      <div className="space-y-3.5">
        {FAQ_LIST.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={item.q}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs"
            >
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-base font-bold text-slate-900 transition hover:bg-slate-50 sm:text-lg"
                aria-expanded={isOpen}
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-emerald-800 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-slate-100 px-5 py-4 text-base leading-relaxed text-slate-700">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
