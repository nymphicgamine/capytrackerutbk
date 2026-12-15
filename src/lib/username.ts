export const USERNAME_COOLDOWN_DAYS = 7;
export const USERNAME_COOLDOWN_MS = USERNAME_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
export const USERNAME_REGEX = /^[a-z0-9_]{3,24}$/;

const RESERVED_USERNAMES = new Set([
  "admin",
  "administrator",
  "root",
  "system",
  "capytracker",
  "support",
  "moderator",
  "null",
  "undefined",
]);

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}

export function deriveFallbackUsername(seed: string, userId?: string): string {
  const base = seed
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 18);
  const suffix = (userId ?? "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase().slice(0, 4);
  const candidate = base.length >= 3 ? base : `capy_${suffix || "user"}`;
  if (RESERVED_USERNAMES.has(candidate)) {
    return `${candidate}_${suffix || "01"}`.slice(0, 24);
  }
  return candidate.slice(0, 24);
}

export function validateUsername(
  raw: string
): { ok: true; username: string } | { ok: false; error: string } {
  const username = normalizeUsername(raw);
  if (username.length < 3 || username.length > 24) {
    return {
      ok: false,
      error: "Username wajib 3–24 karakter (huruf kecil a-z, angka 0-9, atau underscore _).",
    };
  }
  if (!USERNAME_REGEX.test(username)) {
    return {
      ok: false,
      error: "Username hanya boleh memakai huruf kecil (a-z), angka (0-9), dan underscore (_), tanpa spasi.",
    };
  }
  if (RESERVED_USERNAMES.has(username)) {
    return {
      ok: false,
      error: "Username tersebut dicadangkan sistem. Pilih username lain.",
    };
  }
  return { ok: true, username };
}

export interface UsernameCooldownInfo {
  locked: boolean;
  remainingMs: number;
  remainingDays: number;
  remainingHours: number;
  nextAvailableIso: string | null;
  statusText: string;
}

export function getUsernameCooldownStatus(
  usernameUpdatedAt: string | null | undefined,
  nowMs: number = Date.now()
): UsernameCooldownInfo {
  if (!usernameUpdatedAt) {
    return {
      locked: false,
      remainingMs: 0,
      remainingDays: 0,
      remainingHours: 0,
      nextAvailableIso: null,
      statusText: "Bisa diubah sekarang (batas ubah 1x setiap 7 hari).",
    };
  }

  const updatedMs = Date.parse(usernameUpdatedAt);
  if (Number.isNaN(updatedMs)) {
    return {
      locked: false,
      remainingMs: 0,
      remainingDays: 0,
      remainingHours: 0,
      nextAvailableIso: null,
      statusText: "Bisa diubah sekarang (batas ubah 1x setiap 7 hari).",
    };
  }

  const unlockMs = updatedMs + USERNAME_COOLDOWN_MS;
  const remainingMs = unlockMs - nowMs;

  if (remainingMs <= 0) {
    return {
      locked: false,
      remainingMs: 0,
      remainingDays: 0,
      remainingHours: 0,
      nextAvailableIso: null,
      statusText: "Cooldown selesai — username dapat diubah sekarang (1x setiap 7 hari).",
    };
  }

  const hourMs = 60 * 60 * 1000;
  const dayMs = 24 * hourMs;
  const remainingDays = Math.floor(remainingMs / dayMs);
  const remainingHours = Math.max(0, Math.ceil((remainingMs % dayMs) / hourMs));
  const nextAvailableIso = new Date(unlockMs).toISOString();

  const waitLabel =
    remainingDays > 0
      ? `${remainingDays} hari ${remainingHours} jam`
      : `${Math.max(1, Math.ceil(remainingMs / hourMs))} jam`;

  return {
    locked: true,
    remainingMs,
    remainingDays,
    remainingHours,
    nextAvailableIso,
    statusText: `Cooldown aktif: bisa ganti username lagi dalam ${waitLabel}.`,
  };
}

export function resolveProfileUsername(profile: {
  username?: string | null;
  display_name: string;
  preferred_study_name?: string | null;
}): string {
  const u = profile.username?.trim();
  if (u) return u;
  const p = profile.preferred_study_name?.trim();
  if (p) return p;
  return profile.display_name?.trim() || "capy_explorer";
}
