import React from "react";
import Link from "next/link";
import { PixelBadge, PixelButton, PixelCard } from "./ui/PixelUI";
import { PixelIcon, type PixelIconName } from "./ui/PixelIcons";
import { PixelCapybaraSprite } from "./PixelCapybaraSprite";

export function PhasePlaceholder({
  icon,
  title,
  phaseBadge,
  summary,
  upcomingFeatures,
}: {
  icon: PixelIconName;
  title: string;
  phaseBadge: string;
  summary: string;
  upcomingFeatures: string[];
}) {
  return (
    <PixelCard
      title={title}
      subtitle="Navigation room connected — logic scheduled for upcoming phase."
      badge={<PixelBadge tone="amber">{phaseBadge}</PixelBadge>}
    >
      <div className="flex flex-col items-center py-6 text-center">
        <div className="mb-4 flex items-center gap-3 border-3 border-[#3b261c] bg-[#faf3e6] px-4 py-3 shadow-[0_4px_0_0_#3b261c]">
          <PixelIcon name={icon} className="h-9 w-9" />
          <PixelCapybaraSprite className="h-12 w-12" />
        </div>

        <p className="max-w-lg text-sm leading-relaxed text-[#2a1810]">
          {summary}
        </p>

        <div className="mt-5 w-full max-w-md border-2 border-[#8c583a] bg-[#fffdf9] p-4 text-left">
          <p className="font-pixel text-[10px] text-[#5c3a21]">
            PLANNED FOR THIS ROOM:
          </p>
          <ul className="mt-2.5 space-y-1.5 text-xs text-[#2a1810]">
            {upcomingFeatures.map((feat) => (
              <li key={feat} className="flex items-start gap-2">
                <span className="font-pixel text-[10px] text-[#4e8b57]">+</span>
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6">
          <Link href="/">
            <PixelButton type="button" variant="primary">
              RETURN TO THE BURROW
            </PixelButton>
          </Link>
        </div>
      </div>
    </PixelCard>
  );
}
