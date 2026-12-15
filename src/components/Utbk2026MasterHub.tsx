"use client";

import React, { useState } from "react";
import { BarChart3, BookOpen, CalendarRange, Home } from "lucide-react";
import { UtbkDashboardPanel } from "./UtbkDashboardPanel";
import { BankMateriClient } from "./BankMateriClient";
import { AnalitikClient } from "./AnalitikClient";
import { StudyPlannerClient } from "./StudyPlannerClient";

type HubTab = "dashboard" | "materi" | "subtes" | "rencana";

export function Utbk2026MasterHub({
  userId,
  profileTargetDate,
  dailyStudyMins,
}: {
  userId: string;
  profileTargetDate: string | null;
  dailyStudyMins: number;
}) {
  const [tab, setTab] = useState<HubTab>("dashboard");

  return (
    <div className="space-y-3">
      <div className="pixel-box flex flex-wrap gap-2 p-2">
        {(
          [
            { id: "dashboard" as const, label: "Peta Belajar", Icon: Home },
            { id: "materi" as const, label: "Bank Materi", Icon: BookOpen },
            { id: "subtes" as const, label: "7 Subtes & Tryout", Icon: BarChart3 },
            { id: "rencana" as const, label: "Jadwal Mingguan", Icon: CalendarRange },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`pixel-btn inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold cursor-pointer ${
              tab === id
                ? "bg-[#D97724] text-[#FFFDF9]"
                : "rpg-subcard bg-[#FAF3E6] text-[#2D1B10]"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {tab === "dashboard" && (
        <UtbkDashboardPanel
          userId={userId}
          profileTargetDate={profileTargetDate}
          dailyStudyMins={dailyStudyMins}
        />
      )}
      {tab === "materi" && (
        <BankMateriClient userId={userId} profileTargetDate={profileTargetDate} />
      )}
      {tab === "subtes" && (
        <AnalitikClient userId={userId} profileTargetDate={profileTargetDate} />
      )}
      {tab === "rencana" && (
        <StudyPlannerClient userId={userId} profileTargetDate={profileTargetDate} />
      )}
    </div>
  );
}
