"use client";

import React from "react";
import { useThemeMode } from "@/lib/useTheme";
import type { WallpaperId } from "@/lib/theme-config";

/**
 * 3-layer pixel-art scenic backdrop (far / mid / near + theme particles)
 * inspired by 16-bit RPG backgrounds. Pure SVG with crispEdges + GPU-only CSS
 * animations that automatically freeze under data-reduced-motion="true".
 */
const MossForestScene = React.memo(function MossForestScene() {
  return (
    <svg
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="pixel-art-svg h-full w-full"
    >
      {/* Static base sky bleed so parallax drift never exposes edges */}
      <rect x="-24" y="-12" width="368" height="204" fill="#23484e" />
      {/* FAR: glowing mint-emerald clearing & light shafts */}
      <g className="pixel-layer-far">
        <rect x="-20" y="-10" width="360" height="200" fill="#23484e" />
        <rect x="52" y="42" width="216" height="96" fill="#4f947c" />
        <rect x="70" y="54" width="180" height="74" fill="#77d69e" />
        <rect x="92" y="64" width="136" height="54" fill="#a8f5be" />
        {/* Dithered mist swirls in clearing */}
        <rect x="104" y="74" width="16" height="4" fill="#c6ffd5" />
        <rect x="108" y="82" width="8" height="4" fill="#77d69e" />
        <rect x="196" y="78" width="18" height="4" fill="#c6ffd5" />
        <rect x="200" y="86" width="10" height="4" fill="#77d69e" />
        <rect x="150" y="70" width="20" height="6" fill="#c6ffd5" />
        {/* Side forest glints */}
        <rect x="16" y="56" width="18" height="66" fill="#68be8e" />
        <rect x="22" y="64" width="10" height="48" fill="#9df2b6" />
        <rect x="292" y="52" width="20" height="64" fill="#68be8e" />
        <rect x="296" y="60" width="12" height="46" fill="#9df2b6" />
      </g>

      {/* MID: silhouetted tree trunks & hanging pixel vines */}
      <g className="pixel-layer-mid">
        <rect x="58" y="38" width="14" height="106" fill="#3a7567" />
        <rect x="90" y="48" width="16" height="96" fill="#468974" />
        <rect x="128" y="40" width="12" height="104" fill="#3a7567" />
        <rect x="176" y="44" width="14" height="100" fill="#468974" />
        <rect x="218" y="48" width="16" height="96" fill="#3a7567" />
        <rect x="250" y="42" width="14" height="102" fill="#468974" />
        {/* Hanging dark vines */}
        <rect x="150" y="20" width="4" height="66" fill="#1e3e44" />
        <rect x="146" y="34" width="12" height="4" fill="#2a555b" />
        <rect x="194" y="22" width="6" height="78" fill="#1e3e44" />
        <rect x="154" y="46" width="42" height="4" fill="#1e3e44" />
        <rect x="168" y="50" width="4" height="24" fill="#2a555b" />
      </g>

      {/* NEAR: lush dark-teal canopy top + moss foliage bottom */}
      <g className="pixel-layer-near">
        {/* Top canopy clusters */}
        <rect x="-12" y="-6" width="344" height="32" fill="#1f4147" />
        <rect x="0" y="26" width="84" height="18" fill="#274f54" />
        <rect x="228" y="26" width="92" height="20" fill="#274f54" />
        <rect x="16" y="6" width="28" height="12" fill="#467a5c" />
        <rect x="64" y="10" width="36" height="14" fill="#528c65" />
        <rect x="124" y="4" width="32" height="10" fill="#467a5c" />
        <rect x="206" y="12" width="30" height="12" fill="#528c65" />
        <rect x="268" y="6" width="34" height="14" fill="#467a5c" />
        {/* Side canopy edges */}
        <rect x="0" y="44" width="18" height="100" fill="#1f4147" />
        <rect x="306" y="46" width="14" height="98" fill="#1f4147" />
        {/* Bottom mossy floor bushes */}
        <rect x="-12" y="142" width="344" height="44" fill="#1f4147" />
        <rect x="24" y="136" width="54" height="14" fill="#3a6e54" />
        <rect x="108" y="138" width="66" height="14" fill="#4c8560" />
        <rect x="210" y="136" width="62" height="14" fill="#3a6e54" />
        <rect x="44" y="152" width="32" height="12" fill="#599667" />
        <rect x="148" y="154" width="42" height="12" fill="#599667" />
        <rect x="248" y="150" width="36" height="14" fill="#4c8560" />
      </g>

      {/* PARTICLES: glowing forest spores / fireflies */}
      <g className="pixel-particles">
        <rect x="86" y="72" width="3" height="3" fill="#dcffe6" />
        <rect x="162" y="96" width="3" height="3" fill="#dcffe6" />
        <rect x="234" y="80" width="3" height="3" fill="#dcffe6" />
        <rect x="118" y="114" width="2" height="6" fill="#a8f5be" />
        <rect x="208" y="64" width="2" height="6" fill="#a8f5be" />
      </g>
      <g className="pixel-particles pixel-particles-delayed">
        <rect x="64" y="98" width="3" height="3" fill="#fef08a" />
        <rect x="138" y="62" width="3" height="3" fill="#c6ffd5" />
        <rect x="192" y="108" width="3" height="3" fill="#fef08a" />
        <rect x="262" y="94" width="3" height="3" fill="#dcffe6" />
      </g>
    </svg>
  );
});

const LavenderMeadowScene = React.memo(function LavenderMeadowScene() {
  return (
    <svg
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="pixel-art-svg h-full w-full"
    >
      <rect x="-24" y="-12" width="368" height="204" fill="#a9bce8" />
      {/* FAR: periwinkle sky + towering blush-white pixel cumulus clouds */}
      <g className="pixel-layer-far">
        <rect x="-20" y="-10" width="360" height="200" fill="#a9bce8" />
        <rect x="-20" y="56" width="360" height="58" fill="#c7c3ea" />
        <rect x="-20" y="94" width="360" height="30" fill="#e1d4ef" />
        {/* Giant center cumulus cloud */}
        <rect x="112" y="18" width="38" height="14" fill="#fffdfc" />
        <rect x="102" y="32" width="62" height="22" fill="#fffdfc" />
        <rect x="84" y="54" width="96" height="26" fill="#fffdfc" />
        <rect x="102" y="32" width="18" height="48" fill="#f7e3e8" />
        <rect x="74" y="68" width="134" height="24" fill="#f7e3e8" />
        {/* Right cloud bank */}
        <rect x="202" y="42" width="52" height="18" fill="#fffdfc" />
        <rect x="188" y="60" width="84" height="24" fill="#f7e3e8" />
        <rect x="256" y="16" width="44" height="10" fill="#fffdfc" />
        <rect x="272" y="26" width="38" height="12" fill="#f7e3e8" />
        {/* Left wispy clouds */}
        <rect x="10" y="18" width="42" height="8" fill="#fffdfc" />
        <rect x="22" y="34" width="36" height="8" fill="#f7e3e8" />
        <rect x="52" y="46" width="26" height="10" fill="#f7e3e8" />
      </g>

      {/* MID: layered misty lavender mountains & dark pine silhouettes */}
      <g className="pixel-layer-mid">
        {/* Distant pale ridge */}
        <polygon points="-16,118 46,96 98,108 158,98 224,104 282,88 336,102 336,140 -16,140" fill="#c8bbe6" />
        {/* Closer indigo-lavender ridge */}
        <polygon points="-16,126 36,108 82,122 146,118 202,110 264,116 336,104 336,145 -16,145" fill="#9a90cb" />
        <polygon points="-16,134 52,122 114,132 184,126 248,118 336,128 336,150 -16,150" fill="#7c76b3" />
        {/* Left pine cluster */}
        <rect x="44" y="106" width="8" height="22" fill="#2d4f4e" />
        <rect x="38" y="114" width="20" height="14" fill="#2d4f4e" />
        <rect x="58" y="118" width="12" height="12" fill="#3a615d" />
        {/* Right pine grove */}
        <rect x="242" y="102" width="10" height="28" fill="#2d4f4e" />
        <rect x="234" y="110" width="26" height="20" fill="#2d4f4e" />
        <rect x="272" y="92" width="12" height="38" fill="#244242" />
        <rect x="262" y="102" width="32" height="28" fill="#244242" />
        <rect x="294" y="104" width="16" height="26" fill="#2d4f4e" />
      </g>

      {/* NEAR: pixel grass meadow & pink/lavender/white wildflowers */}
      <g className="pixel-layer-near">
        <rect x="-12" y="128" width="344" height="58" fill="#9db96c" />
        <rect x="-12" y="140" width="344" height="46" fill="#7ea157" />
        <rect x="-12" y="156" width="344" height="30" fill="#426955" />
        {/* Grass pixel blades */}
        <rect x="18" y="132" width="4" height="14" fill="#b4cf7e" />
        <rect x="82" y="136" width="4" height="12" fill="#b4cf7e" />
        <rect x="164" y="134" width="4" height="14" fill="#b4cf7e" />
        <rect x="236" y="132" width="4" height="16" fill="#b4cf7e" />
        {/* Wildflowers */}
        <rect x="24" y="152" width="4" height="4" fill="#fffdf9" />
        <rect x="36" y="158" width="4" height="4" fill="#e59cd4" />
        <rect x="52" y="150" width="4" height="4" fill="#c79cf2" />
        <rect x="88" y="148" width="6" height="4" fill="#d79ce8" />
        <rect x="104" y="156" width="4" height="4" fill="#f7b2c4" />
        <rect x="132" y="160" width="4" height="4" fill="#b59be8" />
        <rect x="192" y="152" width="4" height="4" fill="#d79ce8" />
        <rect x="212" y="158" width="6" height="4" fill="#fffdf9" />
        <rect x="244" y="148" width="4" height="4" fill="#f7b2c4" />
        <rect x="278" y="154" width="6" height="4" fill="#f2a8b8" />
        <rect x="296" y="160" width="4" height="4" fill="#fffdf9" />
      </g>

      {/* PARTICLES: floating petals */}
      <g className="pixel-particles">
        <rect x="64" y="88" width="3" height="3" fill="#fff3f7" />
        <rect x="174" y="76" width="3" height="3" fill="#f7d4eb" />
        <rect x="256" y="84" width="3" height="3" fill="#fff3f7" />
        <rect x="116" y="114" width="4" height="3" fill="#f7b2c4" />
      </g>
      <g className="pixel-particles pixel-particles-delayed">
        <rect x="38" y="106" width="3" height="3" fill="#e59cd4" />
        <rect x="142" y="92" width="3" height="3" fill="#fffdf9" />
        <rect x="214" y="110" width="4" height="3" fill="#d79ce8" />
        <rect x="284" y="74" width="3" height="3" fill="#f7b2c4" />
      </g>
    </svg>
  );
});

const JurnalKremScene = React.memo(function JurnalKremScene() {
  return (
    <svg
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="pixel-art-svg h-full w-full"
    >
      <rect x="-24" y="-12" width="368" height="204" fill="#f6ead0" />
      <g className="pixel-layer-far">
        <rect x="-20" y="-10" width="360" height="200" fill="#f6ead0" />
        <rect x="-20" y="102" width="360" height="88" fill="#efe0be" />
        {/* Warm afternoon sun & cream clouds */}
        <rect x="248" y="24" width="22" height="22" fill="#f7cf78" />
        <rect x="252" y="28" width="14" height="14" fill="#ffe8a6" />
        <rect x="34" y="28" width="48" height="10" fill="#fffaf0" />
        <rect x="44" y="22" width="26" height="6" fill="#fffaf0" />
        <rect x="136" y="38" width="42" height="8" fill="#fffaf0" />
      </g>
      <g className="pixel-layer-mid">
        <polygon points="-16,130 64,108 136,122 214,104 286,118 336,110 336,188 -16,188" fill="#e2cda2" />
        <polygon points="-16,144 82,126 168,138 252,124 336,134 336,188 -16,188" fill="#d3b888" />
      </g>
      <g className="pixel-layer-near">
        <rect x="-12" y="154" width="344" height="32" fill="#c2a170" />
        <rect x="24" y="148" width="14" height="10" fill="#9c794c" />
        <rect x="278" y="146" width="18" height="12" fill="#9c794c" />
      </g>
      <g className="pixel-particles">
        <rect x="74" y="64" width="3" height="3" fill="#e9a825" />
        <rect x="184" y="54" width="3" height="3" fill="#d97724" />
        <rect x="226" y="92" width="3" height="3" fill="#e9a825" />
      </g>
      <g className="pixel-particles pixel-particles-delayed">
        <rect x="48" y="96" width="3" height="3" fill="#f59e0b" />
        <rect x="132" y="78" width="4" height="3" fill="#fffaf0" />
        <rect x="268" y="68" width="3" height="3" fill="#d97724" />
      </g>
    </svg>
  );
});

const LangitPagiScene = React.memo(function LangitPagiScene() {
  return (
    <svg
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="pixel-art-svg h-full w-full"
    >
      <rect x="-24" y="-12" width="368" height="204" fill="#9ec9f0" />
      <g className="pixel-layer-far">
        <rect x="-20" y="-10" width="360" height="200" fill="#9ec9f0" />
        <rect x="-20" y="64" width="360" height="60" fill="#c3e1fa" />
        <rect x="-20" y="114" width="360" height="76" fill="#e2f1fd" />
        {/* Crisp pixel clouds */}
        <rect x="28" y="24" width="56" height="14" fill="#ffffff" />
        <rect x="40" y="16" width="32" height="8" fill="#ffffff" />
        <rect x="156" y="34" width="70" height="16" fill="#ffffff" />
        <rect x="172" y="24" width="38" height="10" fill="#ffffff" />
        <rect x="258" y="18" width="44" height="12" fill="#ffffff" />
      </g>
      <g className="pixel-layer-mid">
        <polygon points="-16,132 58,112 126,124 198,108 268,120 336,112 336,188 -16,188" fill="#9cc2e3" />
        <polygon points="-16,146 74,130 156,142 238,128 336,138 336,188 -16,188" fill="#78a6cf" />
      </g>
      <g className="pixel-layer-near">
        <rect x="-12" y="156" width="344" height="30" fill="#5e8db8" />
        <rect x="38" y="152" width="36" height="8" fill="#7cb0dc" />
        <rect x="218" y="150" width="44" height="10" fill="#7cb0dc" />
      </g>
      <g className="pixel-particles">
        <rect x="116" y="58" width="4" height="2" fill="#3a648a" />
        <rect x="120" y="60" width="4" height="2" fill="#3a648a" />
        <rect x="234" y="68" width="4" height="2" fill="#3a648a" />
      </g>
      <g className="pixel-particles pixel-particles-delayed">
        <rect x="64" y="82" width="4" height="2" fill="#ffffff" />
        <rect x="184" y="76" width="5" height="2" fill="#ffffff" />
        <rect x="276" y="56" width="4" height="2" fill="#3a648a" />
      </g>
    </svg>
  );
});

const MalamBurrowScene = React.memo(function MalamBurrowScene() {
  return (
    <svg
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="pixel-art-svg h-full w-full"
    >
      <rect x="-24" y="-12" width="368" height="204" fill="#14101c" />
      <g className="pixel-layer-far">
        <rect x="-20" y="-10" width="360" height="200" fill="#14101c" />
        <rect x="-20" y="74" width="360" height="58" fill="#1f1729" />
        {/* Crescent pixel moon */}
        <rect x="254" y="22" width="18" height="18" fill="#fde68a" />
        <rect x="260" y="20" width="14" height="14" fill="#14101c" />
        {/* Stars */}
        <rect x="28" y="22" width="2" height="2" fill="#fde68a" />
        <rect x="74" y="38" width="3" height="3" fill="#fffdf9" />
        <rect x="132" y="18" width="2" height="2" fill="#fffdf9" />
        <rect x="184" y="34" width="3" height="3" fill="#fde68a" />
        <rect x="218" y="54" width="2" height="2" fill="#cbd5e1" />
        <rect x="46" y="62" width="2" height="2" fill="#fde68a" />
      </g>
      <g className="pixel-layer-mid">
        <polygon points="-16,126 52,102 118,118 188,96 258,114 336,104 336,188 -16,188" fill="#251d30" />
        <polygon points="-16,140 68,124 146,136 226,120 336,132 336,188 -16,188" fill="#1c1421" />
      </g>
      <g className="pixel-layer-near">
        <rect x="-12" y="150" width="344" height="36" fill="#150e14" />
        {/* Cozy campfire glow at bottom-left */}
        <rect x="34" y="142" width="36" height="18" fill="#592817" opacity="0.55" />
        <rect x="44" y="146" width="16" height="12" fill="#d97724" opacity="0.7" />
        <rect x="48" y="148" width="8" height="8" fill="#ffd166" />
        <rect x="42" y="156" width="20" height="4" fill="#4a2b1a" />
      </g>
      <g className="pixel-particles">
        <rect x="50" y="132" width="3" height="3" fill="#ff8c42" />
        <rect x="56" y="120" width="2" height="2" fill="#ffd166" />
        <rect x="46" y="112" width="2" height="2" fill="#ff8c42" />
      </g>
      <g className="pixel-particles pixel-particles-delayed">
        <rect x="53" y="102" width="2" height="2" fill="#fde68a" />
        <rect x="112" y="48" width="2" height="2" fill="#fde68a" />
        <rect x="164" y="64" width="3" height="3" fill="#a78bfa" />
        <rect x="242" y="72" width="2" height="2" fill="#fde68a" />
      </g>
    </svg>
  );
});

const SCENE_BY_WALLPAPER: Record<WallpaperId, React.ComponentType> = {
  krem: JurnalKremScene,
  moss: MossForestScene,
  langit: LangitPagiScene,
  lavender: LavenderMeadowScene,
  malam: MalamBurrowScene,
};

export function PixelThemeBackdrop() {
  const { wallpaper } = useThemeMode();
  const Scene = SCENE_BY_WALLPAPER[wallpaper] ?? JurnalKremScene;

  return (
    <div
      aria-hidden="true"
      className="pixel-theme-backdrop pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <Scene />
      {/* Subtle theme-tinted readability veil so cards & headings stay crisp */}
      <div className="pixel-theme-veil absolute inset-0" />
    </div>
  );
}
