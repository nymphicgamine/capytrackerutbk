import React from "react";
import type { CapyCosmeticItem } from "@/lib/phase3-data";

const COAT_PALETTES = [
  { body: "#9c6639", shadow: "#84522a", snout: "#734623", ear: "#5e371b" },
  { body: "#b07c4f", shadow: "#96653b", snout: "#7f522c", ear: "#664021" },
  { body: "#8c5935", shadow: "#734627", snout: "#60391f", ear: "#4d2c17" },
  { body: "#a87148", shadow: "#8d5b37", snout: "#784b2b", ear: "#5c381f" },
] as const;

const FUR_PALETTES: Record<
  string,
  { body: string; shadow: string; snout: string; ear: string }
> = {
  classic_chestnut: COAT_PALETTES[0],
  matcha_cream: {
    body: "#8ca870",
    shadow: "#728f58",
    snout: "#5d7845",
    ear: "#465e32",
  },
  caramel_latte: {
    body: "#c98b4b",
    shadow: "#b07437",
    snout: "#945f2a",
    ear: "#73481e",
  },
  mochi_snow: {
    body: "#e8dfd2",
    shadow: "#cfc2b0",
    snout: "#b8a894",
    ear: "#968572",
  },
  golden_utbk: {
    body: "#e9a825",
    shadow: "#cc8c14",
    snout: "#ad730d",
    ear: "#855507",
  },
};

function renderHeadgear(code: string) {
  switch (code) {
    case "none":
      return null;
    case "crown":
      return (
        <>
          <rect x="5" y="4" width="9" height="3" fill="#2d1b10" />
          <rect x="6" y="4" width="7" height="2" fill="#e9a825" />
          <rect x="6" y="3" width="1" height="1" fill="#ffd166" />
          <rect x="9" y="2" width="1" height="2" fill="#ffd166" />
          <rect x="12" y="3" width="1" height="1" fill="#ffd166" />
          <rect x="9" y="4" width="1" height="1" fill="#c84b31" />
          <rect x="7" y="5" width="1" height="1" fill="#3b82f6" />
          <rect x="11" y="5" width="1" height="1" fill="#3b82f6" />
        </>
      );
    case "beanie":
      return (
        <>
          <rect x="5" y="4" width="9" height="3" fill="#1e3d24" />
          <rect x="6" y="3" width="7" height="3" fill="#3a7d44" />
          <rect x="7" y="2" width="5" height="1" fill="#529e5e" />
          <rect x="8" y="1" width="3" height="1" fill="#6eb378" />
          <rect x="6" y="5" width="7" height="1" fill="#2b5e33" />
        </>
      );
    case "red_cap":
      return (
        <>
          <rect x="5" y="4" width="10" height="2" fill="#7a1f12" />
          <rect x="6" y="3" width="7" height="3" fill="#c84b31" />
          <rect x="7" y="2" width="5" height="1" fill="#e36449" />
          <rect x="11" y="5" width="5" height="1" fill="#c84b31" />
        </>
      );
    case "straw_hat":
      return (
        <>
          <rect x="4" y="5" width="11" height="2" fill="#b38436" />
          <rect x="5" y="5" width="9" height="1" fill="#f0cb75" />
          <rect x="6" y="3" width="7" height="2" fill="#e8c067" />
          <rect x="7" y="2" width="5" height="1" fill="#f7dd94" />
          <rect x="6" y="4" width="7" height="1" fill="#c84b31" />
        </>
      );
    case "caping":
      return (
        <>
          <rect x="3" y="5" width="13" height="2" fill="#8f632b" />
          <rect x="4" y="5" width="11" height="1" fill="#d4a964" />
          <rect x="6" y="4" width="7" height="1" fill="#e8c37d" />
          <rect x="8" y="3" width="3" height="1" fill="#f2d699" />
          <rect x="9" y="2" width="1" height="1" fill="#c84b31" />
        </>
      );
    case "fedora":
      return (
        <>
          <rect x="4" y="5" width="11" height="2" fill="#3b2314" />
          <rect x="5" y="5" width="9" height="1" fill="#8c583a" />
          <rect x="6" y="3" width="7" height="2" fill="#9c6639" />
          <rect x="7" y="2" width="5" height="1" fill="#b87e4b" />
          <rect x="6" y="4" width="7" height="1" fill="#4a2b1a" />
          <rect x="10" y="4" width="1" height="1" fill="#e9a825" />
        </>
      );
    case "top_hat":
      return (
        <>
          <rect x="4" y="5" width="11" height="2" fill="#18171c" />
          <rect x="6" y="1" width="7" height="4" fill="#2c2a30" />
          <rect x="7" y="1" width="2" height="3" fill="#4a4852" />
          <rect x="6" y="4" width="7" height="1" fill="#c84b31" />
        </>
      );
    case "hard_hat":
      return (
        <>
          <rect x="5" y="5" width="10" height="2" fill="#b88414" />
          <rect x="6" y="3" width="7" height="3" fill="#f2c12e" />
          <rect x="7" y="2" width="5" height="1" fill="#ffe169" />
          <rect x="9" y="2" width="1" height="3" fill="#d99b00" />
        </>
      );
    case "chef_hat":
      return (
        <>
          <rect x="6" y="4" width="7" height="3" fill="#d9d6ce" />
          <rect x="7" y="4" width="5" height="2" fill="#fffdf9" />
          <rect x="5" y="2" width="9" height="2" fill="#fffdf9" />
          <rect x="6" y="1" width="3" height="1" fill="#ffffff" />
          <rect x="10" y="1" width="3" height="1" fill="#ffffff" />
        </>
      );
    case "cowboy_hat":
      return (
        <>
          <rect x="3" y="4" width="2" height="2" fill="#73411d" />
          <rect x="14" y="4" width="2" height="2" fill="#73411d" />
          <rect x="4" y="5" width="11" height="2" fill="#9c5c2b" />
          <rect x="6" y="3" width="7" height="2" fill="#b56e35" />
          <rect x="9" y="4" width="1" height="1" fill="#ffd166" />
        </>
      );
    case "miner_helm":
      return (
        <>
          <rect x="5" y="5" width="10" height="2" fill="#4d311a" />
          <rect x="6" y="3" width="7" height="3" fill="#8c5a32" />
          <rect x="7" y="2" width="5" height="1" fill="#a87042" />
          <rect x="11" y="3" width="2" height="2" fill="#2d1b10" />
          <rect x="11" y="3" width="2" height="2" fill="#ffe169" />
        </>
      );
    case "wizard_hat":
      return (
        <>
          <rect x="4" y="5" width="11" height="2" fill="#3c1f61" />
          <rect x="6" y="3" width="7" height="2" fill="#6b3fa0" />
          <rect x="7" y="2" width="5" height="1" fill="#8452bd" />
          <rect x="8" y="1" width="3" height="1" fill="#6b3fa0" />
          <rect x="10" y="0" width="2" height="1" fill="#8452bd" />
          <rect x="6" y="4" width="7" height="1" fill="#3c1f61" />
          <rect x="9" y="4" width="2" height="1" fill="#ffd166" />
        </>
      );
    case "knight_helm":
      return (
        <>
          <rect x="8" y="0" width="4" height="2" fill="#2563eb" />
          <rect x="11" y="1" width="2" height="2" fill="#3b82f6" />
          <rect x="6" y="2" width="7" height="5" fill="#64748b" />
          <rect x="7" y="2" width="5" height="4" fill="#94a3b8" />
          <rect x="8" y="3" width="2" height="2" fill="#cbd5e1" />
          <rect x="9" y="5" width="4" height="1" fill="#1e293b" />
        </>
      );
    case "pirate_hat":
      return (
        <>
          <rect x="4" y="5" width="11" height="1" fill="#c84b31" />
          <rect x="5" y="3" width="9" height="2" fill="#262329" />
          <rect x="7" y="2" width="5" height="1" fill="#3a3640" />
          <rect x="9" y="3" width="2" height="2" fill="#fffdf9" />
        </>
      );
    case "aviator_helm":
      return (
        <>
          <rect x="5" y="4" width="9" height="4" fill="#593318" />
          <rect x="6" y="3" width="7" height="3" fill="#7c4c28" />
          <rect x="7" y="2" width="5" height="1" fill="#996136" />
          <rect x="7" y="4" width="2" height="2" fill="#93c5fd" />
          <rect x="10" y="4" width="2" height="2" fill="#93c5fd" />
        </>
      );
    case "sprout":
      return (
        <>
          <rect x="9" y="4" width="1" height="3" fill="#3a7d44" />
          <rect x="7" y="3" width="2" height="1" fill="#6eb378" />
          <rect x="10" y="3" width="2" height="1" fill="#6eb378" />
        </>
      );
    case "yuzu":
    default:
      return (
        <>
          <rect x="8" y="3" width="1" height="1" fill="#4e8b57" />
          <rect x="9" y="3" width="1" height="1" fill="#6eb378" />
          <rect x="7" y="4" width="4" height="2" fill="#ff8c42" />
          <rect x="8" y="4" width="1" height="1" fill="#ffd166" />
        </>
      );
  }
}

function renderOutfit(code: string | null | undefined) {
  if (!code) return null;
  const out = code.toLowerCase();
  if (out.includes("scarf")) {
    return (
      <>
        <rect x="6" y="11" width="8" height="1" fill="#c84b31" />
        <rect x="11" y="12" width="2" height="3" fill="#ffd166" />
      </>
    );
  }
  if (out.includes("hoodie_moss")) {
    return (
      <>
        <rect x="4" y="12" width="10" height="4" fill="#3a7d44" />
        <rect x="6" y="13" width="6" height="2" fill="#4e8b57" />
        <rect x="8" y="14" width="2" height="1" fill="#f6d089" />
      </>
    );
  }
  if (out.includes("jas_lab")) {
    return (
      <>
        <rect x="4" y="12" width="10" height="4" fill="#f5f4ef" />
        <rect x="8" y="12" width="2" height="4" fill="#3b82f6" />
        <rect x="6" y="14" width="2" height="1" fill="#cbd5e1" />
      </>
    );
  }
  if (out.includes("almamater_ui")) {
    return (
      <>
        <rect x="4" y="12" width="10" height="4" fill="#f2c12e" />
        <rect x="8" y="12" width="2" height="4" fill="#fffdf9" />
        <rect x="6" y="13" width="1" height="1" fill="#3b2314" />
      </>
    );
  }
  if (out.includes("almamater_itb")) {
    return (
      <>
        <rect x="4" y="12" width="10" height="4" fill="#26548c" />
        <rect x="8" y="12" width="2" height="4" fill="#fffdf9" />
        <rect x="6" y="13" width="1" height="1" fill="#e9a825" />
      </>
    );
  }
  if (out.includes("almamater_ugm")) {
    return (
      <>
        <rect x="4" y="12" width="10" height="4" fill="#8f7d60" />
        <rect x="8" y="12" width="2" height="4" fill="#faf3e6" />
        <rect x="6" y="13" width="1" height="1" fill="#e9a825" />
      </>
    );
  }
  if (out.includes("jubah_prof")) {
    return (
      <>
        <rect x="4" y="12" width="10" height="4" fill="#3b2314" />
        <rect x="7" y="12" width="4" height="4" fill="#d97724" />
        <rect x="8" y="13" width="2" height="2" fill="#e9a825" />
      </>
    );
  }
  return null;
}

function renderProp(code: string | null | undefined) {
  if (!code) return null;
  switch (code) {
    case "buku_utbk":
      return (
        <>
          <rect x="15" y="12" width="4" height="5" fill="#23572b" />
          <rect x="16" y="13" width="2" height="3" fill="#4e8b57" />
          <rect x="15" y="13" width="1" height="3" fill="#fffdf9" />
        </>
      );
    case "clipboard":
      return (
        <>
          <rect x="15" y="11" width="4" height="6" fill="#8c583a" />
          <rect x="16" y="11" width="2" height="1" fill="#cbd5e1" />
          <rect x="16" y="12" width="2" height="4" fill="#fffdf9" />
          <rect x="16" y="13" width="2" height="1" fill="#3a7d44" />
        </>
      );
    case "teh_hangat":
      return (
        <>
          <rect x="15" y="13" width="3" height="3" fill="#fffdf9" />
          <rect x="18" y="14" width="1" height="1" fill="#d9c2a3" />
          <rect x="16" y="13" width="1" height="1" fill="#d97724" />
          <rect x="16" y="11" width="1" height="1" fill="#faf3e6" />
        </>
      );
    case "lentera":
      return (
        <>
          <rect x="15" y="11" width="4" height="1" fill="#3b2314" />
          <rect x="15" y="12" width="4" height="4" fill="#ffd166" />
          <rect x="16" y="13" width="2" height="2" fill="#fffdf9" />
          <rect x="15" y="16" width="4" height="1" fill="#3b2314" />
        </>
      );
    case "piala_snbt":
      return (
        <>
          <rect x="15" y="11" width="4" height="3" fill="#e9a825" />
          <rect x="16" y="11" width="1" height="2" fill="#ffe169" />
          <rect x="16" y="14" width="2" height="1" fill="#cc8c14" />
          <rect x="15" y="15" width="4" height="1" fill="#855507" />
        </>
      );
    default:
      return null;
  }
}

function renderFaceAndAura(code: string | null | undefined) {
  if (!code) return null;
  switch (code) {
    case "glasses":
      return (
        <>
          <rect x="9" y="8" width="4" height="2" fill="#2a1810" />
          <rect x="10" y="9" width="2" height="1" fill="#93c5fd" />
        </>
      );
    case "shades":
      return (
        <>
          <rect x="8" y="8" width="6" height="2" fill="#18171c" />
          <rect x="10" y="8" width="1" height="1" fill="#64748b" />
        </>
      );
    case "blush_star":
      return (
        <>
          <rect x="9" y="10" width="2" height="1" fill="#f28482" />
          <rect x="2" y="7" width="1" height="1" fill="#ffd166" />
          <rect x="16" y="5" width="1" height="1" fill="#ffd166" />
        </>
      );
    case "aura_fokus":
      return (
        <>
          <rect x="2" y="6" width="1" height="2" fill="#58b368" />
          <rect x="1" y="12" width="2" height="1" fill="#77d69e" />
          <rect x="17" y="6" width="1" height="2" fill="#58b368" />
          <rect x="16" y="3" width="1" height="1" fill="#a8f5be" />
        </>
      );
    case "aura_emas":
      return (
        <>
          <rect x="2" y="5" width="1" height="1" fill="#ffd166" />
          <rect x="1" y="10" width="2" height="1" fill="#e9a825" />
          <rect x="17" y="4" width="2" height="1" fill="#ffd166" />
          <rect x="17" y="9" width="1" height="1" fill="#e9a825" />
          <rect x="3" y="2" width="1" height="1" fill="#fff3b0" />
        </>
      );
    default:
      return null;
  }
}

export function PixelCapybaraSprite({
  className = "w-20 h-20",
  mood = "cozy",
  accessory = null,
  fur = null,
  outfit = null,
  prop = null,
  face = null,
  variantIndex = 0,
  flipX = false,
}: {
  className?: string;
  mood?: string;
  accessory?: string | null;
  fur?: string | null;
  outfit?: string | null;
  prop?: string | null;
  face?: string | null;
  variantIndex?: number;
  flipX?: boolean;
}) {
  const palette =
    (fur && FUR_PALETTES[fur]) ||
    COAT_PALETTES[Math.abs(variantIndex) % COAT_PALETTES.length];
  const headCode = (accessory ?? "yuzu").toLowerCase();
  // Legacy support: if old DB row stored "glasses" in equipped_accessory, show glasses on face
  const effectiveFace = face ?? (headCode.includes("glass") ? "glasses" : null);
  const effectiveHead = headCode.includes("glass") ? "none" : headCode;

  return (
    <svg
      viewBox="0 0 20 20"
      className={`pixel-art-svg overflow-visible ${className}`}
      style={flipX ? { transform: "scaleX(-1)" } : undefined}
      role="img"
      aria-label={`Pixel Capybara (${mood})`}
    >
      <g className="capy-idle-bob">
        {/* Aura behind/around Capy */}
        {(effectiveFace === "aura_fokus" || effectiveFace === "aura_emas") &&
          renderFaceAndAura(effectiveFace)}

        {/* Ears */}
        <rect x="5" y="6" width="2" height="2" fill={palette.ear} />
        <rect x="12" y="6" width="2" height="2" fill={palette.ear} />

        {/* Head & Snout */}
        <rect x="5" y="7" width="9" height="5" fill={palette.body} />
        <rect x="13" y="8" width="3" height="4" fill={palette.snout} />
        {/* Nostril & Smile */}
        <rect x="15" y="9" width="1" height="1" fill="#2a1810" />
        <rect x="13" y="11" width="2" height="1" fill="#3b261c" />
        {/* Eye */}
        <rect x="10" y="9" width="2" height="1" fill="#2a1810" />
        {/* Blush */}
        <rect x="10" y="10" width="1" height="1" fill="#e07a5f" />

        {/* Plump Body */}
        <rect x="4" y="11" width="10" height="5" fill={palette.shadow} />
        <rect x="5" y="12" width="8" height="3" fill={palette.body} />

        {/* Outfit */}
        {renderOutfit(outfit)}

        {/* Little Paws */}
        <rect x="5" y="16" width="2" height="1" fill="#5c3a21" />
        <rect x="11" y="16" width="2" height="1" fill="#5c3a21" />

        {/* Headgear */}
        {renderHeadgear(effectiveHead)}

        {/* Face overlay (glasses / shades / blush_star) */}
        {effectiveFace &&
          effectiveFace !== "aura_fokus" &&
          effectiveFace !== "aura_emas" &&
          renderFaceAndAura(effectiveFace)}

        {/* Held Prop */}
        {renderProp(prop)}
      </g>
    </svg>
  );
}

/**
 * Standalone crisp pixel icon for Shop cards & Blind Box reveals.
 */
export function PixelCosmeticIcon({
  item,
  className = "h-10 w-10",
}: {
  item: CapyCosmeticItem;
  className?: string;
}) {
  if (item.category === "fur") {
    const pal = FUR_PALETTES[item.code] ?? COAT_PALETTES[0];
    return (
      <svg viewBox="0 0 12 12" className={`pixel-art-svg ${className}`} aria-hidden="true">
        <rect x="2" y="2" width="8" height="8" fill={pal.shadow} />
        <rect x="3" y="3" width="6" height="6" fill={pal.body} />
        <rect x="3" y="3" width="3" height="2" fill={pal.snout} />
        <rect x="7" y="4" width="2" height="2" fill={pal.ear} />
      </svg>
    );
  }
  if (item.category === "head") {
    return (
      <svg viewBox="2 0 15 9" className={`pixel-art-svg ${className}`} aria-hidden="true">
        {renderHeadgear(item.code)}
      </svg>
    );
  }
  if (item.category === "outfit") {
    return (
      <svg viewBox="3 10 12 8" className={`pixel-art-svg ${className}`} aria-hidden="true">
        {renderOutfit(item.code)}
      </svg>
    );
  }
  if (item.category === "prop") {
    return (
      <svg viewBox="13 10 8 8" className={`pixel-art-svg ${className}`} aria-hidden="true">
        {renderProp(item.code)}
      </svg>
    );
  }
  return (
    <svg viewBox="0 2 20 12" className={`pixel-art-svg ${className}`} aria-hidden="true">
      {renderFaceAndAura(item.code)}
    </svg>
  );
}
