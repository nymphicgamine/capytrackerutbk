import React from "react";

export type PixelIconName =
  | "burrow"
  | "map"
  | "books"
  | "sword"
  | "leaf"
  | "mic"
  | "gift"
  | "gear"
  | "coin"
  | "flame"
  | "target"
  | "speech"
  | "friends"
  | "tea"
  | "calendar"
  | "tag"
  | "instagram"
  | "eyeOff"
  | "send"
  | "bookmark"
  | "check"
  | "clock"
  | "flag"
  | "play"
  | "inbox"
  | "chart"
  | "paperclip"
  | "trash"
  | "plus"
  | "upload"
  | "pin"
  | "star"
  | "download"
  | "info";

export const PixelIcon = React.memo(function PixelIcon({
  name,
  className = "w-4 h-4",
}: {
  name: PixelIconName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={`pixel-art-svg shrink-0 ${className}`}
    >
      {renderIconPixels(name)}
    </svg>
  );
});

function renderIconPixels(name: PixelIconName): React.ReactNode {
  switch (name) {
    case "burrow":
      return (
        <>
          <rect x="7" y="1" width="2" height="1" fill="#8c583a" />
          <rect x="5" y="2" width="6" height="1" fill="#c84b31" />
          <rect x="3" y="3" width="10" height="2" fill="#c84b31" />
          <rect x="2" y="5" width="12" height="2" fill="#9e341e" />
          <rect x="3" y="7" width="10" height="7" fill="#faf3e6" />
          <rect x="3" y="7" width="1" height="7" fill="#3b261c" />
          <rect x="12" y="7" width="1" height="7" fill="#3b261c" />
          <rect x="3" y="14" width="10" height="1" fill="#3b261c" />
          <rect x="6" y="9" width="4" height="5" fill="#8c583a" />
          <rect x="9" y="11" width="1" height="1" fill="#ffd166" />
        </>
      );

    case "map":
      return (
        <>
          <rect x="2" y="2" width="12" height="12" fill="#3b261c" />
          <rect x="3" y="3" width="3" height="10" fill="#faf3e6" />
          <rect x="6" y="3" width="4" height="10" fill="#efe2c4" />
          <rect x="10" y="3" width="3" height="10" fill="#faf3e6" />
          <rect x="4" y="5" width="2" height="2" fill="#4e8b57" />
          <rect x="6" y="7" width="3" height="2" fill="#4e8b57" />
          <rect x="10" y="5" width="2" height="2" fill="#c84b31" />
          <rect x="10" y="9" width="2" height="2" fill="#4a7c9b" />
        </>
      );

    case "books":
      return (
        <>
          <rect x="2" y="3" width="4" height="11" fill="#c84b31" />
          <rect x="3" y="4" width="2" height="1" fill="#ffd166" />
          <rect x="6" y="2" width="4" height="12" fill="#4e8b57" />
          <rect x="7" y="4" width="2" height="1" fill="#faf3e6" />
          <rect x="10" y="4" width="4" height="10" fill="#4a7c9b" />
          <rect x="11" y="6" width="2" height="1" fill="#ffd166" />
          <rect x="1" y="14" width="14" height="1" fill="#3b261c" />
        </>
      );

    case "sword":
      return (
        <>
          <rect x="11" y="2" width="3" height="3" fill="#cbd5e1" />
          <rect x="9" y="4" width="3" height="3" fill="#e2e8f0" />
          <rect x="7" y="6" width="3" height="3" fill="#cbd5e1" />
          <rect x="5" y="8" width="3" height="3" fill="#94a3b8" />
          <rect x="3" y="7" width="2" height="2" fill="#ffd166" />
          <rect x="7" y="11" width="2" height="2" fill="#ffd166" />
          <rect x="4" y="9" width="3" height="3" fill="#d97724" />
          <rect x="2" y="12" width="3" height="2" fill="#5c3a21" />
        </>
      );

    case "leaf":
      return (
        <>
          <rect x="8" y="2" width="5" height="2" fill="#4e8b57" />
          <rect x="6" y="4" width="7" height="3" fill="#6eb378" />
          <rect x="5" y="7" width="6" height="3" fill="#4e8b57" />
          <rect x="4" y="10" width="4" height="2" fill="#396a40" />
          <rect x="7" y="6" width="3" height="1" fill="#c7e6cb" />
          <rect x="3" y="12" width="2" height="2" fill="#5c3a21" />
        </>
      );

    case "mic":
      return (
        <>
          <rect x="6" y="2" width="4" height="6" fill="#3b261c" />
          <rect x="7" y="3" width="2" height="4" fill="#ffd166" />
          <rect x="4" y="6" width="1" height="3" fill="#8c583a" />
          <rect x="11" y="6" width="1" height="3" fill="#8c583a" />
          <rect x="5" y="9" width="6" height="1" fill="#8c583a" />
          <rect x="7" y="10" width="2" height="3" fill="#5c3a21" />
          <rect x="5" y="13" width="6" height="2" fill="#3b261c" />
        </>
      );

    case "gift":
      return (
        <>
          <rect x="5" y="2" width="2" height="2" fill="#ffd166" />
          <rect x="9" y="2" width="2" height="2" fill="#ffd166" />
          <rect x="2" y="4" width="12" height="3" fill="#c84b31" />
          <rect x="3" y="7" width="10" height="7" fill="#d97724" />
          <rect x="7" y="4" width="2" height="10" fill="#ffd166" />
          <rect x="2" y="14" width="12" height="1" fill="#3b261c" />
        </>
      );

    case "gear":
      return (
        <>
          <rect x="7" y="1" width="2" height="2" fill="#5c3a21" />
          <rect x="7" y="13" width="2" height="2" fill="#5c3a21" />
          <rect x="1" y="7" width="2" height="2" fill="#5c3a21" />
          <rect x="13" y="7" width="2" height="2" fill="#5c3a21" />
          <rect x="3" y="3" width="2" height="2" fill="#8c583a" />
          <rect x="11" y="3" width="2" height="2" fill="#8c583a" />
          <rect x="3" y="11" width="2" height="2" fill="#8c583a" />
          <rect x="11" y="11" width="2" height="2" fill="#8c583a" />
          <rect x="4" y="4" width="8" height="8" fill="#8c583a" />
          <rect x="6" y="6" width="4" height="4" fill="#faf3e6" />
        </>
      );

    case "coin":
      return (
        <>
          <rect x="5" y="2" width="6" height="1" fill="#8c583a" />
          <rect x="4" y="3" width="8" height="10" fill="#d97724" />
          <rect x="5" y="3" width="6" height="10" fill="#ffd166" />
          <rect x="7" y="5" width="2" height="6" fill="#d97724" />
          <rect x="5" y="13" width="6" height="1" fill="#8c583a" />
        </>
      );

    case "flame":
      return (
        <>
          <rect x="7" y="1" width="2" height="2" fill="#ff8c42" />
          <rect x="6" y="3" width="4" height="3" fill="#ff8c42" />
          <rect x="4" y="6" width="8" height="5" fill="#d97724" />
          <rect x="5" y="7" width="6" height="6" fill="#ff8c42" />
          <rect x="6" y="8" width="4" height="5" fill="#ffd166" />
          <rect x="7" y="10" width="2" height="3" fill="#fff3b0" />
          <rect x="5" y="13" width="6" height="1" fill="#9e341e" />
        </>
      );

    case "target":
      return (
        <>
          <rect x="5" y="2" width="6" height="12" fill="#c84b31" />
          <rect x="2" y="5" width="12" height="6" fill="#c84b31" />
          <rect x="4" y="4" width="8" height="8" fill="#faf3e6" />
          <rect x="6" y="6" width="4" height="4" fill="#c84b31" />
          <rect x="7" y="7" width="2" height="2" fill="#ffd166" />
        </>
      );

    case "speech":
      return (
        <>
          <rect x="2" y="3" width="12" height="8" fill="#3b261c" />
          <rect x="3" y="4" width="10" height="6" fill="#faf3e6" />
          <rect x="5" y="6" width="2" height="2" fill="#8c583a" />
          <rect x="9" y="6" width="2" height="2" fill="#8c583a" />
          <rect x="4" y="11" width="3" height="2" fill="#3b261c" />
          <rect x="5" y="11" width="1" height="1" fill="#faf3e6" />
        </>
      );

    case "friends":
      return (
        <>
          <rect x="3" y="3" width="4" height="4" fill="#8c583a" />
          <rect x="2" y="8" width="6" height="5" fill="#4e8b57" />
          <rect x="9" y="4" width="4" height="4" fill="#a87148" />
          <rect x="8" y="9" width="6" height="4" fill="#d97724" />
        </>
      );

    case "tea":
      return (
        <>
          <rect x="5" y="2" width="1" height="2" fill="#cbd5e1" />
          <rect x="8" y="1" width="1" height="3" fill="#cbd5e1" />
          <rect x="3" y="5" width="8" height="8" fill="#faf3e6" />
          <rect x="3" y="5" width="8" height="2" fill="#8c583a" />
          <rect x="11" y="6" width="2" height="4" fill="#3b261c" />
          <rect x="11" y="7" width="1" height="2" fill="#faf3e6" />
          <rect x="2" y="13" width="10" height="1" fill="#3b261c" />
        </>
      );

    case "calendar":
      return (
        <>
          <rect x="2" y="3" width="12" height="11" fill="#3b261c" />
          <rect x="4" y="1" width="2" height="3" fill="#ffd166" />
          <rect x="10" y="1" width="2" height="3" fill="#ffd166" />
          <rect x="3" y="4" width="10" height="2" fill="#c84b31" />
          <rect x="3" y="6" width="10" height="7" fill="#faf3e6" />
          <rect x="5" y="8" width="2" height="2" fill="#4e8b57" />
          <rect x="9" y="8" width="2" height="2" fill="#8c583a" />
          <rect x="5" y="11" width="2" height="1" fill="#8c583a" />
        </>
      );

    case "tag":
      return (
        <>
          <rect x="2" y="4" width="9" height="8" fill="#ffd166" />
          <rect x="11" y="5" width="2" height="6" fill="#d97724" />
          <rect x="13" y="7" width="1" height="2" fill="#3b261c" />
          <rect x="4" y="6" width="2" height="2" fill="#3b261c" />
          <rect x="7" y="7" width="3" height="2" fill="#8c583a" />
        </>
      );

    case "instagram":
      return (
        <>
          <rect x="3" y="2" width="10" height="1" fill="#8c583a" />
          <rect x="2" y="3" width="12" height="10" fill="#8c583a" />
          <rect x="3" y="13" width="10" height="1" fill="#8c583a" />
          <rect x="4" y="4" width="8" height="8" fill="#faf3e6" />
          <rect x="6" y="6" width="4" height="4" fill="#c84b31" />
          <rect x="7" y="7" width="2" height="2" fill="#faf3e6" />
          <rect x="10" y="5" width="1" height="1" fill="#d97724" />
        </>
      );

    case "eyeOff":
      return (
        <>
          <rect x="4" y="5" width="8" height="1" fill="#5c3a21" />
          <rect x="2" y="6" width="12" height="4" fill="#8c583a" />
          <rect x="4" y="10" width="8" height="1" fill="#5c3a21" />
          <rect x="5" y="7" width="6" height="2" fill="#faf3e6" />
          <rect x="7" y="7" width="2" height="2" fill="#3b261c" />
          <rect x="2" y="2" width="2" height="2" fill="#c84b31" />
          <rect x="4" y="4" width="2" height="2" fill="#c84b31" />
          <rect x="6" y="6" width="2" height="2" fill="#c84b31" />
          <rect x="8" y="8" width="2" height="2" fill="#c84b31" />
          <rect x="10" y="10" width="2" height="2" fill="#c84b31" />
          <rect x="12" y="12" width="2" height="2" fill="#c84b31" />
        </>
      );

    case "send":
      return (
        <>
          <rect x="2" y="3" width="12" height="2" fill="#d97724" />
          <rect x="4" y="5" width="10" height="2" fill="#ff8c42" />
          <rect x="6" y="7" width="8" height="2" fill="#ffd166" />
          <rect x="4" y="9" width="8" height="2" fill="#d97724" />
          <rect x="2" y="11" width="6" height="2" fill="#8c583a" />
        </>
      );

    case "bookmark":
      return (
        <>
          <rect x="4" y="2" width="8" height="12" fill="#c84b31" />
          <rect x="5" y="3" width="6" height="9" fill="#d97724" />
          <rect x="7" y="12" width="2" height="2" fill="#faf3e6" />
          <rect x="6" y="11" width="4" height="1" fill="#faf3e6" />
        </>
      );

    case "check":
      return (
        <>
          <rect x="12" y="3" width="2" height="2" fill="#2d6336" />
          <rect x="10" y="5" width="2" height="2" fill="#4e8b57" />
          <rect x="8" y="7" width="2" height="2" fill="#4e8b57" />
          <rect x="6" y="9" width="2" height="2" fill="#2d6336" />
          <rect x="4" y="8" width="2" height="2" fill="#4e8b57" />
          <rect x="2" y="6" width="2" height="2" fill="#2d6336" />
        </>
      );

    case "clock":
      return (
        <>
          <rect x="4" y="2" width="8" height="12" fill="#3b261c" />
          <rect x="2" y="4" width="12" height="8" fill="#3b261c" />
          <rect x="4" y="4" width="8" height="8" fill="#faf3e6" />
          <rect x="7" y="5" width="2" height="4" fill="#c84b31" />
          <rect x="9" y="8" width="2" height="2" fill="#3b261c" />
        </>
      );

    case "flag":
      return (
        <>
          <rect x="3" y="2" width="2" height="12" fill="#3b261c" />
          <rect x="5" y="2" width="8" height="6" fill="#c84b31" />
          <rect x="6" y="3" width="5" height="4" fill="#ff8c42" />
          <rect x="2" y="13" width="4" height="2" fill="#5c3a21" />
        </>
      );

    case "play":
      return (
        <>
          <rect x="4" y="2" width="2" height="12" fill="#c84b31" />
          <rect x="6" y="3" width="2" height="10" fill="#d97724" />
          <rect x="8" y="5" width="2" height="6" fill="#ff8c42" />
          <rect x="10" y="6" width="2" height="4" fill="#ffd166" />
          <rect x="12" y="7" width="1" height="2" fill="#ffd166" />
        </>
      );

    case "inbox":
      return (
        <>
          <rect x="2" y="3" width="12" height="10" fill="#3b261c" />
          <rect x="3" y="4" width="10" height="8" fill="#faf3e6" />
          <rect x="4" y="5" width="2" height="2" fill="#d97724" />
          <rect x="6" y="7" width="4" height="2" fill="#d97724" />
          <rect x="10" y="5" width="2" height="2" fill="#d97724" />
        </>
      );

    case "chart":
      return (
        <>
          <rect x="2" y="13" width="12" height="1" fill="#3b261c" />
          <rect x="3" y="9" width="2" height="4" fill="#d97724" />
          <rect x="7" y="6" width="2" height="7" fill="#4e8b57" />
          <rect x="11" y="3" width="2" height="10" fill="#c84b31" />
        </>
      );

    case "paperclip":
      return (
        <>
          <rect x="5" y="2" width="6" height="2" fill="#5c3a21" />
          <rect x="4" y="4" width="2" height="8" fill="#8c583a" />
          <rect x="10" y="4" width="2" height="7" fill="#8c583a" />
          <rect x="6" y="12" width="4" height="2" fill="#5c3a21" />
          <rect x="7" y="5" width="2" height="6" fill="#d97724" />
        </>
      );

    case "trash":
      return (
        <>
          <rect x="5" y="2" width="6" height="2" fill="#5c3a21" />
          <rect x="3" y="4" width="10" height="2" fill="#3b261c" />
          <rect x="4" y="6" width="8" height="8" fill="#c84b31" />
          <rect x="6" y="7" width="1" height="5" fill="#faf3e6" />
          <rect x="9" y="7" width="1" height="5" fill="#faf3e6" />
        </>
      );

    case "plus":
      return (
        <>
          <rect x="7" y="3" width="2" height="10" fill="#2d6336" />
          <rect x="3" y="7" width="10" height="2" fill="#2d6336" />
        </>
      );

    case "upload":
      return (
        <>
          <rect x="7" y="2" width="2" height="8" fill="#d97724" />
          <rect x="5" y="4" width="6" height="2" fill="#d97724" />
          <rect x="3" y="6" width="2" height="2" fill="#ff8c42" />
          <rect x="11" y="6" width="2" height="2" fill="#ff8c42" />
          <rect x="2" y="12" width="12" height="2" fill="#3b261c" />
        </>
      );

    case "pin":
      return (
        <>
          <rect x="5" y="2" width="6" height="2" fill="#c84b31" />
          <rect x="6" y="4" width="4" height="3" fill="#e06d53" />
          <rect x="4" y="7" width="8" height="2" fill="#c84b31" />
          <rect x="7" y="9" width="2" height="5" fill="#5c4033" />
        </>
      );

    case "star":
      return (
        <>
          <rect x="7" y="1" width="2" height="3" fill="#e9a825" />
          <rect x="2" y="5" width="12" height="2" fill="#ffd166" />
          <rect x="4" y="7" width="8" height="3" fill="#e9a825" />
          <rect x="3" y="10" width="3" height="3" fill="#d97724" />
          <rect x="10" y="10" width="3" height="3" fill="#d97724" />
        </>
      );

    case "download":
      return (
        <>
          <rect x="7" y="2" width="2" height="7" fill="#4a7c59" />
          <rect x="5" y="7" width="6" height="2" fill="#4a7c59" />
          <rect x="3" y="5" width="2" height="2" fill="#639c73" />
          <rect x="11" y="5" width="2" height="2" fill="#639c73" />
          <rect x="2" y="12" width="12" height="2" fill="#3b261c" />
        </>
      );

    case "info":
      return (
        <>
          <rect x="4" y="2" width="8" height="12" fill="#e9a825" />
          <rect x="3" y="3" width="10" height="10" fill="#ffd166" />
          <rect x="7" y="4" width="2" height="2" fill="#3b261c" />
          <rect x="7" y="7" width="2" height="5" fill="#3b261c" />
        </>
      );
  }
}
