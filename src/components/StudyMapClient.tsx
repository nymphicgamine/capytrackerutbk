"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  ALL_SUBMATERI,
  CURRICULUM_PLAYLISTS,
} from "@/lib/curriculum-153";
import type { UserSubmateriProgressRow } from "@/lib/types";
import { PixelIcon } from "./ui/PixelIcons";
import {
  PixelBadge,
  PixelButton,
  PixelCard,
  PixelProgressBar,
} from "./ui/PixelUI";

export function StudyMapClient({
  progressRows,
}: {
  progressRows: UserSubmateriProgressRow[];
}) {
  const statusMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of progressRows) {
      map.set(row.submateri_id, row.status);
    }
    return map;
  }, [progressRows]);

  const totalSubmateri = ALL_SUBMATERI.length;
  const totalMastered = ALL_SUBMATERI.filter((item) => {
    const st = statusMap.get(item.id);
    return st === "paham" || st === "cukup";
  }).length;

  return (
    <div className="space-y-5">
      <PixelCard
        title="CAPY VILLAGE — UTBK DISTRICT MAP"
        subtitle="Explore 4 study districts covering all 153 UTBK/SNBT submateri."
        badge={
          <PixelBadge tone="moss">
            {totalMastered} / {totalSubmateri} SUBMATERI
          </PixelBadge>
        }
      >
        <div className="mb-5 border-2 border-[#d4be98] bg-[#faf3e6] p-3.5">
          <PixelProgressBar
            value={totalMastered}
            max={totalSubmateri}
            label="Total Village Mastery (Cukup Paham + Paham Banget)"
            tone="moss"
          />
        </div>

        {/* 4 Interactive Capy Village District Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {CURRICULUM_PLAYLISTS.map((district, idx) => {
            const items = ALL_SUBMATERI.filter(
              (s) => s.playlistId === district.id
            );
            const paham = items.filter(
              (s) => statusMap.get(s.id) === "paham"
            ).length;
            const cukup = items.filter(
              (s) => statusMap.get(s.id) === "cukup"
            ).length;
            const bingung = items.filter(
              (s) => statusMap.get(s.id) === "bingung"
            ).length;
            const mastered = paham + cukup;

            return (
              <article
                key={district.id}
                className="flex flex-col justify-between border-3 border-[#3b261c] bg-[#faf3e6] p-4 shadow-[0_4px_0_0_#3b261c]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#3b261c] font-pixel text-xs text-[#fffdf9]"
                        style={{ backgroundColor: district.accentHex }}
                      >
                        D{idx + 1}
                      </span>
                      <div>
                        <p className="font-pixel text-[8px] text-[#8c583a]">
                          {district.districtName.toUpperCase()}
                        </p>
                        <h3 className="mt-0.5 text-base font-bold text-[#2a1810]">
                          {district.name}
                        </h3>
                      </div>
                    </div>

                    <PixelBadge tone="amber">
                      {items.length} SUBMATERI
                    </PixelBadge>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[#5c3a21]">
                    {district.tagline}
                  </p>

                  <div className="mt-3">
                    <PixelProgressBar
                      value={mastered}
                      max={items.length}
                      label={`${district.chapters.length} Bab · ${paham} Paham · ${cukup} Cukup · ${bingung} Bingung`}
                      tone="moss"
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#e3d2b4] pt-3">
                  <div className="flex gap-1">
                    {district.subtestTags.map((tag) => (
                      <PixelBadge key={tag} tone="wood">
                        {tag}
                      </PixelBadge>
                    ))}
                  </div>

                  <Link href={`/bank-materi?playlist=${district.id}`}>
                    <PixelButton type="button" variant="primary" size="sm">
                      <PixelIcon name="map" className="h-3.5 w-3.5" />
                      <span>MASUK LOKASI</span>
                    </PixelButton>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </PixelCard>
    </div>
  );
}
