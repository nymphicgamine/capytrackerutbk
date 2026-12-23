import type { PixelIconName } from "@/components/ui/PixelIcons";

export interface Profile {
  id: string;
  username?: string | null;
  username_updated_at?: string | null;
  display_name: string;
  preferred_study_name: string | null;
  target_exam: string;
  target_date: string | null;
  daily_study_target_mins: number;
  preferred_subjects: string[];
  onboarding_completed: boolean;
  friend_code: string | null;
  is_invisible: boolean;
  created_at: string;
  updated_at: string;
}

export interface AcceptedFriend {
  friend_id: string;
  display_name: string;
  capybara_name: string;
  equipped_accessory: string | null;
}

export type FacingDirection = "left" | "right";

export interface OnlineFriendPresence {
  userId: string;
  displayName: string;
  capybaraName: string;
  equippedAccessory: string | null;
  mood: string;
  statusText: string;
  x?: number;
  y?: number;
  facing?: FacingDirection;
}

export interface UserProgression {
  user_id: string;
  level: number;
  xp: number;
  coins: number;
  streak: number;
  last_study_date: string | null;
  updated_at: string;
}

export interface CapybaraState {
  user_id: string;
  capybara_name: string;
  mood: string;
  energy: number;
  equipped_accessory: string | null;
  equipped_fur?: string | null;
  equipped_outfit?: string | null;
  unlocked_items?: string[] | null;
  garden_plants?: unknown;
  room_theme: string;
  updated_at: string;
}

export interface UserMaterialRow {
  id: string;
  user_id: string;
  topic_key: string;
  subtest: string;
  title: string;
  summary: string;
  youtube_url: string | null;
  personal_note: string;
  bookmarked: boolean;
  completed: boolean;
  completed_at: string | null;
  source_friend_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface SharedMaterialRow {
  id: string;
  sender_id: string;
  recipient_id: string;
  sender_name: string;
  subtest: string;
  title: string;
  summary: string;
  youtube_url: string | null;
  sender_note: string;
  is_read: boolean;
  created_at: string;
}

export type SourceType = "pdf" | "image" | "text" | "csv_json";

export interface QuestionSourceRow {
  id: string;
  user_id: string;
  title: string;
  subtest: string;
  source_type: SourceType;
  file_name: string | null;
  raw_text: string;
  question_count: number;
  best_score: number | null;
  created_at: string;
  updated_at: string;
}

export interface GeneratedQuestionRow {
  id: string;
  source_id: string;
  user_id: string;
  subtest: string;
  prompt: string;
  options: [string, string, string, string, string];
  correct_index: number;
  explanation: string;
  created_at: string;
}

export type UnderstandingLevel = "belum" | "bingung" | "cukup" | "paham";

export interface UserSubmateriProgressRow {
  id: string;
  user_id: string;
  submateri_id: string;
  playlist_id: string;
  status: UnderstandingLevel;
  custom_youtube_url: string | null;
  practice_correct: number;
  practice_total: number;
  next_review_date: string | null;
  personal_note: string;
  updated_at: string;
}

export interface TryoutLogRow {
  id: string;
  user_id: string;
  title: string;
  taken_date: string;
  pu: number;
  ppu: number;
  pbm: number;
  pk: number;
  lbi: number;
  lbe: number;
  pm: number;
  target_score: number;
  average_score: number;
  created_at: string;
}

export interface ChatMaterialAttachment {
  kind: "submateri" | "source";
  refId: string;
  title: string;
  subtestOrPlaylist: string;
  summary: string;
  youtubeUrl?: string | null;
  note?: string;
}

export interface ChatMessageRow {
  id: string;
  sender_id: string;
  recipient_id?: string;
  sender_name: string;
  text: string;
  attachment: ChatMaterialAttachment | null;
  reactions?: Record<string, string[]> | null;
  is_read?: boolean;
  created_at: string;
}

export interface ExamAttemptRow {
  id: string;
  user_id: string;
  mode: "practice" | "cbt";
  subtest: string;
  total_questions: number;
  correct_count: number;
  score: number;
  duration_secs: number;
  xp_earned: number;
  coins_earned: number;
  created_at: string;
}

export interface BurrowData {
  email: string;
  isAdmin?: boolean;
  isGuest?: boolean;
  profile: Profile;
  progression: UserProgression;
  capybara: CapybaraState;
  friends: AcceptedFriend[];
  friendsSchemaReady: boolean;
  unreadSharedCount: number;
}

export const UTBK_SUBJECTS = [
  "Penalaran Umum (PU)",
  "Pengetahuan & Pemahaman Umum (PPU)",
  "Pemahaman Bacaan & Menulis (PBM)",
  "Pengetahuan Kuantitatif (PK)",
  "Literasi Ilmu Pengetahuan (eks LBI)",
  "Literasi Bahasa Inggris (LBE)",
  "Penalaran Matematika (PM)",
] as const;

export interface NavDestination {
  href: string;
  label: string;
  shortLabel: string;
  badge: "ACTIVE" | "SOON" | "READY";
  phaseNote: string;
  icon: PixelIconName;
  description: string;
}

export const NAV_DESTINATIONS: NavDestination[] = [
  {
    href: "/",
    label: "The Burrow (Beranda)",
    shortLabel: "Burrow",
    badge: "ACTIVE",
    phaseNote: "Fase 1 — Beranda Utama",
    icon: "burrow",
    description: "Dashboard progres UTBK 2027, kabin hangat malam hujan, dan pintasan belajar.",
  },
  {
    href: "/study-map",
    label: "Peta Belajar",
    shortLabel: "Peta",
    badge: "READY",
    phaseNote: "Fase 2 — Aktif",
    icon: "map",
    description: "Dashboard progres UTBK 2027, jadwal & struktur resmi 160 soal, TPS vs Literasi, dan peta Bagian A–H.",
  },
  {
    href: "/materials",
    label: "Bank Materi",
    shortLabel: "Materi",
    badge: "READY",
    phaseNote: "Fase 2 — Aktif",
    icon: "books",
    description: "Checklist submateri A–H, playlist Alternatifa.Project, rating 1–5 bintang & jadwal review.",
  },
  {
    href: "/question-bank",
    label: "Bank Soal & Ujian",
    shortLabel: "Soal",
    badge: "READY",
    phaseNote: "Fase 2 — Aktif",
    icon: "sword",
    description: "Unggah sumber belajar, buat latihan soal AI, dan simulasi ujian CBT.",
  },
  {
    href: "/study-planner",
    label: "Jadwal Belajar",
    shortLabel: "Jadwal",
    badge: "READY",
    phaseNote: "Fase 2 — Aktif",
    icon: "calendar",
    description: "Jadwal belajar harian & mingguan Senin–Minggu yang fleksibel.",
  },
  {
    href: "/analitik",
    label: "7 Subtes & Tryout",
    shortLabel: "Tryout",
    badge: "READY",
    phaseNote: "Fase 2 — Aktif",
    icon: "chart",
    description: "Pemetaan 7 subtes (TPS vs LBM), pencatat skor tryout, evaluasi salah & grafik Recharts.",
  },
  {
    href: "/habits",
    label: "Kebiasaan Belajar",
    shortLabel: "Kebiasaan",
    badge: "READY",
    phaseNote: "Fase 3 — Aktif",
    icon: "leaf",
    description: "Sesi Fokus Capy, Sarapan Literasi & KBBI, Pemanasan Logika, Target Soal Harian & Peta 30 Hari.",
  },
  {
    href: "/feynman-tutor",
    label: "Learn with Mapu",
    shortLabel: "Mapu",
    badge: "READY",
    phaseNote: "Fase 5 — Aktif",
    icon: "mic",
    description: "Jelaskan konsep UTBK ke Mapu lewat teks atau suara realtime dengan evaluasi rubrik akurat.",
  },
  {
    href: "/capybara-shop",
    label: "Capybara & Toko",
    shortLabel: "Toko",
    badge: "READY",
    phaseNote: "Fase 3 — Aktif",
    icon: "gift",
    description: "Ruang Ganti Capybara, Toko Blind Box 3 tingkat, dan Kebun Tumbuh.",
  },
  {
    href: "/settings",
    label: "Profil & Pengaturan",
    shortLabel: "Pengaturan",
    badge: "READY",
    phaseNote: "Fase 1 — Aktif",
    icon: "gear",
    description: "Atur username unik (cooldown 7 hari), tanggal target UTBK 2027, target menit harian, atau keluar akun.",
  },
];

export function xpForNextLevel(level: number): number {
  return Math.max(1, level) * 100;
}

export interface UtbkCountdownInfo {
  daysRemaining: number | null;
  badgeText: string;
  reminderText: string;
  isUnset: boolean;
}

export function formatUtbkCountdown(
  targetDate: string | null,
  dailyStudyMins: number,
  now: Date = new Date()
): UtbkCountdownInfo {
  const safeMins = Math.max(5, dailyStudyMins || 60);

  if (!targetDate) {
    return {
      daysRemaining: null,
      badgeText: "Tanggal UTBK belum diatur",
      reminderText: `Atur Target Date di Settings • Target ${safeMins}m hari ini!`,
      isUnset: true,
    };
  }

  const parsed = new Date(`${targetDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return {
      daysRemaining: null,
      badgeText: "Tanggal UTBK belum valid",
      reminderText: `Perbarui Target Date di Settings • Target ${safeMins}m hari ini!`,
      isUnset: true,
    };
  }

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round(
    (parsed.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (days > 0) {
    return {
      daysRemaining: days,
      badgeText: `H-${days} menuju UTBK`,
      reminderText: `H-${days} menuju UTBK • Jangan lupa target ${safeMins}m hari ini!`,
      isUnset: false,
    };
  }

  if (days === 0) {
    return {
      daysRemaining: 0,
      badgeText: "Hari H UTBK",
      reminderText: `Hari H UTBK • Tetap tenang & percaya diri!`,
      isUnset: false,
    };
  }

  return {
    daysRemaining: days,
    badgeText: `UTBK terlewati (H+${Math.abs(days)})`,
    reminderText: `Target tanggal lewat • Perbarui Target Date jika ada jadwal baru`,
    isUnset: false,
  };
}
