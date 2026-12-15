// Pure module (no React) so layout, hooks and tests share one source of truth.
export const WALLPAPER_KEY = "capytracker_wallpaper_v1";
export const LEGACY_THEME_KEY = "capytracker_theme_v1";
export const COMFORT_KEY = "capytracker_comfort_v1";

export type WallpaperId = "krem" | "moss" | "langit" | "lavender" | "malam";

export interface WallpaperTheme {
  id: WallpaperId;
  label: string;
  swatch: string;
  dotSwatch: string;
  isDark: boolean;
}

export const WALLPAPER_THEMES: readonly WallpaperTheme[] = [
  { id: "krem", label: "Jurnal Krem", swatch: "#F6EAD0", dotSwatch: "#DDC79B", isDark: false },
  { id: "moss", label: "Hutan Moss", swatch: "#D3E6D0", dotSwatch: "#9CC49A", isDark: false },
  { id: "langit", label: "Langit Pagi", swatch: "#D2E4F5", dotSwatch: "#9FC3E6", isDark: false },
  { id: "lavender", label: "Senja Lavender", swatch: "#E2D8F3", dotSwatch: "#BBA7E0", isDark: false },
  { id: "malam", label: "Malam Burrow", swatch: "#1B1512", dotSwatch: "#3A2B22", isDark: true },
] as const;

export function isWallpaperId(value: unknown): value is WallpaperId {
  return WALLPAPER_THEMES.some((w) => w.id === value);
}

export interface ComfortPrefs {
  focusMode: boolean;
  reducedMotion: boolean;
  sfxEnabled: boolean;
}

export const DEFAULT_COMFORT_PREFS: ComfortPrefs = {
  focusMode: false,
  reducedMotion: false,
  sfxEnabled: true,
};

export function applyWallpaperToDom(id: WallpaperId) {
  const root = document.documentElement;
  root.dataset.wallpaper = id;
  root.dataset.theme = id === "malam" ? "dark" : "light";
}

export function applyComfortToDom(prefs: ComfortPrefs) {
  const root = document.documentElement;
  root.dataset.focusMode = prefs.focusMode ? "true" : "false";
  root.dataset.reducedMotion = prefs.reducedMotion ? "true" : "false";
  root.dataset.sfx = prefs.sfxEnabled === false ? "false" : "true";
}

// Runs blocking in <head> before first paint, so there is no cream flash on
// reload/navigation and /login etc. (which have no AppShell) get the wallpaper too.
// Keep the keys/ids in sync with the constants above (tests/self-check.ts checks it).
export const THEME_INIT_SCRIPT = `(function(){try{var d=document.documentElement,s=localStorage,w=s.getItem("${WALLPAPER_KEY}");if(["krem","moss","langit","lavender","malam"].indexOf(w)<0){w=s.getItem("${LEGACY_THEME_KEY}")==="dark"?"malam":"krem"}d.dataset.wallpaper=w;d.dataset.theme=w==="malam"?"dark":"light";var c=JSON.parse(s.getItem("${COMFORT_KEY}")||"{}")||{};d.dataset.focusMode=c.focusMode===true?"true":"false";d.dataset.reducedMotion=c.reducedMotion===true?"true":"false";d.dataset.sfx=c.sfxEnabled===false?"false":"true"}catch(e){}})();`;
