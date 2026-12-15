import React from "react";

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

export function PixelCapybaraSprite({
  className = "w-20 h-20",
  mood = "cozy",
  accessory = null,
  fur = null,
  outfit = null,
  variantIndex = 0,
  flipX = false,
}: {
  className?: string;
  mood?: string;
  accessory?: string | null;
  fur?: string | null;
  outfit?: string | null;
  variantIndex?: number;
  flipX?: boolean;
}) {
  const palette =
    (fur && FUR_PALETTES[fur]) ||
    COAT_PALETTES[Math.abs(variantIndex) % COAT_PALETTES.length];
  const acc = (accessory ?? "").toLowerCase();
  const out = (outfit ?? "").toLowerCase();

  return (
    <svg
      viewBox="0 0 16 16"
      className={`pixel-art-svg ${className}`}
      style={flipX ? { transform: "scaleX(-1)" } : undefined}
      role="img"
      aria-label={`Pixel Capybara (${mood})`}
    >
      {/* Head Accessory: crown / beanie / sprout / default yuzu */}
      {acc.includes("crown") ? (
        <>
          <rect x="4" y="2" width="7" height="2" fill="#e9a825" />
          <rect x="4" y="1" width="1" height="1" fill="#ffd166" />
          <rect x="7" y="1" width="1" height="1" fill="#ffd166" />
          <rect x="10" y="1" width="1" height="1" fill="#ffd166" />
          <rect x="7" y="2" width="1" height="1" fill="#c84b31" />
        </>
      ) : acc.includes("beanie") || acc.includes("hat") ? (
        <>
          <rect x="4" y="2" width="7" height="2" fill="#c84b31" />
          <rect x="5" y="1" width="5" height="1" fill="#e0674c" />
          <rect x="7" y="0" width="2" height="1" fill="#ffd166" />
        </>
      ) : acc.includes("sprout") || acc.includes("leaf") ? (
        <>
          <rect x="7" y="2" width="1" height="2" fill="#4e8b57" />
          <rect x="5" y="1" width="2" height="1" fill="#6eb378" />
          <rect x="8" y="1" width="2" height="1" fill="#6eb378" />
        </>
      ) : acc === "none" ? null : (
        <>
          <rect x="6" y="1" width="1" height="1" fill="#4e8b57" />
          <rect x="7" y="1" width="1" height="1" fill="#6eb378" />
          <rect x="5" y="2" width="3" height="2" fill="#ff8c42" />
          <rect x="6" y="2" width="1" height="1" fill="#ffd166" />
        </>
      )}

      {/* Ears */}
      <rect x="3" y="4" width="2" height="2" fill={palette.ear} />
      <rect x="10" y="4" width="2" height="2" fill={palette.ear} />

      {/* Head & Snout */}
      <rect x="3" y="5" width="9" height="5" fill={palette.body} />
      <rect x="11" y="6" width="3" height="4" fill={palette.snout} />
      {/* Nostril & Smile */}
      <rect x="13" y="7" width="1" height="1" fill="#2a1810" />
      <rect x="11" y="9" width="2" height="1" fill="#3b261c" />
      {/* Eye or Glasses */}
      {acc.includes("glass") ? (
        <>
          <rect x="7" y="6" width="4" height="2" fill="#2a1810" />
          <rect x="8" y="7" width="2" height="1" fill="#93c5fd" />
        </>
      ) : (
        <rect x="8" y="7" width="2" height="1" fill="#2a1810" />
      )}
      {/* Blush */}
      <rect x="8" y="8" width="1" height="1" fill="#e07a5f" />

      {/* Plump Body */}
      <rect x="2" y="9" width="10" height="5" fill={palette.shadow} />
      <rect x="3" y="10" width="8" height="3" fill={palette.body} />

      {/* Outfits */}
      {(out.includes("scarf") || acc.includes("scarf")) && (
        <>
          <rect x="4" y="9" width="7" height="1" fill="#c84b31" />
          <rect x="9" y="10" width="2" height="2" fill="#ffd166" />
        </>
      )}
      {out.includes("hoodie_moss") && (
        <>
          <rect x="2" y="10" width="10" height="4" fill="#3a7d44" />
          <rect x="4" y="11" width="6" height="2" fill="#4e8b57" />
          <rect x="6" y="12" width="2" height="1" fill="#f6d089" />
        </>
      )}
      {out.includes("almamater_ui") && (
        <>
          <rect x="2" y="10" width="10" height="4" fill="#f2c12e" />
          <rect x="6" y="10" width="2" height="4" fill="#fffdf9" />
          <rect x="4" y="11" width="1" height="1" fill="#3b2314" />
        </>
      )}
      {out.includes("almamater_itb") && (
        <>
          <rect x="2" y="10" width="10" height="4" fill="#26548c" />
          <rect x="6" y="10" width="2" height="4" fill="#fffdf9" />
          <rect x="4" y="11" width="1" height="1" fill="#e9a825" />
        </>
      )}
      {out.includes("jubah_prof") && (
        <>
          <rect x="2" y="10" width="10" height="4" fill="#3b2314" />
          <rect x="5" y="10" width="4" height="4" fill="#d97724" />
          <rect x="6" y="11" width="2" height="2" fill="#e9a825" />
        </>
      )}

      {/* Little Paws */}
      <rect x="3" y="14" width="2" height="1" fill="#5c3a21" />
      <rect x="9" y="14" width="2" height="1" fill="#5c3a21" />
    </svg>
  );
}
