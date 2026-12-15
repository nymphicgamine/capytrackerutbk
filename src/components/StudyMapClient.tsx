"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { UTBK_SECTIONS } from "@/data/utbk2026Data";
import { useUtbkTrackerStore } from "@/lib/useUtbkTrackerStore";
import {
  PixelBadge,
  PixelCard,
  PixelProgressBar,
} from "./ui/PixelUI";

export function StudyMapClient({
  userId = "guest",
  profileTargetDate = null,
}: {
  userId?: string;
  profileTargetDate?: string | null;
}) {
  const { analytics } = useUtbkTrackerStore(userId, profileTargetDate);

  return (
    <PixelCard
      title="PETA KURIKULUM BAGIAN A–H"
      subtitle="Pilih distrik Bagian A–H untuk langsung membuka submateri dan playlist video di Bank Materi."
      badge={
        <PixelBadge tone="moss">
          {analytics.totalStats.completed} / {analytics.totalStats.total} SELESAI
        </PixelBadge>
      }
    >
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {UTBK_SECTIONS.map((sec) => {
          const st = analytics.bySection[sec.code];
          return (
            <Link
              key={sec.code}
              href={`/materials?section=${sec.code}`}
              className="rpg-subcard group min-w-0 flex flex-col justify-between gap-2.5 border border-[#5C4033]/50 bg-[#FFFDF9] p-3 transition-colors hover:border-[#3B2314] hover:bg-[#FAF3E6]"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 border border-[#5C4033]/50 bg-[#2D1B10] px-2 py-0.5 font-pixel text-[10px] text-[#E9A825]">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span>BAGIAN {sec.code}</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {sec.clusters.map((c) => (
                      <PixelBadge
                        key={c}
                        tone={c === "TPS" ? "amber" : "moss"}
                      >
                        {c}
                      </PixelBadge>
                    ))}
                  </div>
                </div>

                <h3 className="text-sm font-bold leading-snug break-words">
                  {sec.title.replace(`Bagian ${sec.code}: `, "")}
                </h3>
                <p className="text-xs leading-relaxed text-[#6e4e37]">
                  {sec.subtitle}
                </p>
              </div>

              <div className="space-y-2.5 border-t border-[#5C4033]/35 pt-2.5">
                <PixelProgressBar
                  value={st.completed}
                  max={st.total}
                  label={`${st.pct}%`}
                  tone={st.pct >= 75 ? "moss" : "amber"}
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {sec.subtests.map((sub) => (
                      <PixelBadge key={sub} tone="wood">
                        {sub}
                      </PixelBadge>
                    ))}
                  </div>

                  <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-bold text-[#D97724] group-hover:underline">
                    <span>Buka Materi</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </PixelCard>
  );
}
