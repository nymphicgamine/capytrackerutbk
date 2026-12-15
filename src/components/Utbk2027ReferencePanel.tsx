"use client";

import React, { useState } from "react";
import { Calendar, CheckCircle2, FileText, Info, Layers, ShieldAlert } from "lucide-react";
import {
  UTBK_2027_META,
  UTBK_2027_RULES,
  UTBK_2027_SCHEDULE,
  UTBK_CLUSTERS,
  UTBK_SUBTESTS,
} from "@/data/utbk2026Data";
import { useUtbkTrackerStore } from "@/lib/useUtbkTrackerStore";
import { PixelBadge, PixelButton, PixelCard, useToast } from "./ui/PixelUI";

type InfoTab = "struktur" | "jadwal" | "aturan";

export function Utbk2027ReferencePanel({
  userId,
  profileTargetDate,
}: {
  userId: string;
  profileTargetDate: string | null;
}) {
  const { pushToast } = useToast();
  const { state, setTargetDate } = useUtbkTrackerStore(userId, profileTargetDate);
  const [tab, setTab] = useState<InfoTab>("struktur");

  const isOfficialKickoffSet = state.targetDate === "2027-04-20";

  return (
    <PixelCard
      title="ACUAN RESMI UTBK-SNBT 2027 (STRUKTUR & JADWAL)"
      subtitle="Ringkasan resmi 7 subtes (160 soal • 195 menit), jadwal SNPMB 2027, serta pemisahan ketetapan resmi vs estimasi belajar."
      badge={
        <div className="flex flex-wrap items-center gap-1.5">
          <PixelBadge tone="moss">7 SUBTES • 160 SOAL</PixelBadge>
          <PixelBadge tone="amber">195 MENIT</PixelBadge>
        </div>
      }
    >
      <div className="space-y-3">
        {/* Responsive 3-tab bar compatible with 360px mobile screens */}
        <div
          role="tablist"
          aria-label="Informasi Acuan UTBK-SNBT 2027"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-[#5C4033]/35 pb-2.5"
        >
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "struktur" as const, label: "Struktur 7 Subtes", icon: Layers },
                { id: "jadwal" as const, label: "Jadwal Resmi 2027", icon: Calendar },
                { id: "aturan" as const, label: "Biaya & Aturan SNPMB", icon: FileText },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(item.id)}
                  className={`pixel-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                    active
                      ? "bg-[#D97724] text-[#FFFDF9]"
                      : "rpg-subcard bg-[#FAF3E6] text-[#2D1B10]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {!isOfficialKickoffSet ? (
            <PixelButton
              type="button"
              variant="moss"
              size="sm"
              onClick={() => {
                setTargetDate("2027-04-20");
                pushToast("Target countdown disetel ke Hari-1 UTBK (20 April 2027)!", "success");
              }}
            >
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <span>Set Countdown 20 Apr 2027</span>
            </PixelButton>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#3A7D44]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>Countdown aktif: 20 Apr 2027</span>
            </span>
          )}
        </div>

        {tab === "struktur" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {(["TPS", "LBM"] as const).map((clusterCode) => {
                const cluster = UTBK_CLUSTERS[clusterCode];
                const subs = UTBK_SUBTESTS.filter((s) => s.cluster === clusterCode);
                return (
                  <div
                    key={clusterCode}
                    className="rpg-subcard border-2 border-[#3B2314] bg-[#FAF3E6] p-3 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#5C4033]/30 pb-2">
                      <div>
                        <p className="font-pixel text-[10px] text-[#D97724]">{cluster.name}</p>
                        <h3 className="text-sm font-bold">{cluster.fullName}</h3>
                      </div>
                      <PixelBadge tone={clusterCode === "TPS" ? "amber" : "moss"}>
                        {cluster.totalQuestions} SOAL
                      </PixelBadge>
                    </div>

                    <ul className="space-y-2">
                      {subs.map((sub) => {
                        const isRenamedLip = sub.code === "LBI";
                        return (
                          <li
                            key={sub.code}
                            className={`rpg-subcard border p-2.5 text-xs ${
                              isRenamedLip
                                ? "border-2 border-[#3A7D44] bg-[#e7f6e9]/70"
                                : "border-[#5C4033]/40 bg-[#FFFDF9]"
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                                <PixelBadge tone="wood">
                                  {isRenamedLip ? "LIP / LBI" : sub.code}
                                </PixelBadge>
                                <span className="font-bold">{sub.name}</span>
                                {isRenamedLip && (
                                  <PixelBadge tone="moss">NAMA BARU 2027</PixelBadge>
                                )}
                              </div>
                              <span className="font-pixel text-[10px] text-[#2D1B10] shrink-0">
                                {sub.questionCount} SOAL
                              </span>
                            </div>
                            {sub.breakdown && (
                              <p className="mt-1 text-[11px] text-[#6e4e37]">
                                {sub.breakdown}
                              </p>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>

            <div className="rpg-subcard flex items-start gap-2 border border-[#5C4033]/45 bg-[#FFFDF9] p-2.5 text-[11px] text-[#6e4e37]">
              <Info className="h-4 w-4 shrink-0 text-[#D97724] mt-0.5" />
              <p className="leading-relaxed">
                <strong>Catatan Resmi vs Estimasi:</strong> Total{" "}
                <strong>7 subtes, {UTBK_2027_META.totalQuestions} soal (30+20+20+20+30+20+20), dan {UTBK_2027_META.totalMinutes} menit</strong>{" "}
                beserta perubahan nama <strong>Literasi Ilmu Pengetahuan (30 soal)</strong> adalah acuan resmi. Rincian durasi menit per subtes dan urutan prioritas P1–P3 merupakan estimasi/rekomendasi latihan pihak ketiga, bukan ketetapan resmi SNPMB.
              </p>
            </div>
          </div>
        )}

        {tab === "jadwal" && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {UTBK_2027_SCHEDULE.map((item, idx) => (
              <div
                key={item.id}
                className={`rpg-subcard border p-3 space-y-1.5 text-xs ${
                  item.highlight
                    ? "border-2 border-[#D97724] bg-[#FFFDF9]"
                    : "border-[#5C4033]/45 bg-[#FAF3E6]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel text-[9px] text-[#8c583a]">
                    TAHAP {idx + 1}
                  </span>
                  {item.highlight && <PixelBadge tone="amber">UTAMA</PixelBadge>}
                </div>
                <p className="font-bold text-sm leading-snug">{item.stage}</p>
                <p className="font-bold text-[#3A7D44]">{item.dateLabel}</p>
                {item.note && (
                  <p className="text-[11px] leading-relaxed text-[#6e4e37]">
                    {item.note}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === "aturan" && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {UTBK_2027_RULES.map((rule) => (
              <div
                key={rule.id}
                className="rpg-subcard border border-[#5C4033]/45 bg-[#FAF3E6] p-3 space-y-1.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <PixelBadge
                    tone={rule.sourceType === "RESMI SNPMB" ? "moss" : "sky"}
                  >
                    {rule.sourceType}
                  </PixelBadge>
                  {rule.id === "aturan-snbp" && (
                    <ShieldAlert className="h-3.5 w-3.5 text-[#c84b31] shrink-0" />
                  )}
                </div>
                <h3 className="font-bold text-sm leading-snug">
                  {rule.title.trim()}
                </h3>
                <p className="text-[11px] leading-relaxed text-[#6e4e37]">
                  {rule.detail}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </PixelCard>
  );
}
