import type { PixelIconName } from "@/components/ui/PixelIcons";

export interface Profile {
  id: string;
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
  "Literasi Bahasa Indonesia (LBI)",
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
    label: "The Burrow",
    shortLabel: "Burrow",
    badge: "ACTIVE",
    phaseNote: "Phase 1 — Home Hub",
    icon: "burrow",
    description: "Your cozy rainy-night cabin, stats HUD, and interactive shortcuts.",
  },
  {
    href: "/study-map",
    label: "Study Map",
    shortLabel: "Map",
    badge: "READY",
    phaseNote: "Phase 2 — Active",
    icon: "map",
    description: "Explore UTBK/SNBT regions, quest nodes, and chapter milestones.",
  },
  {
    href: "/bank-materi",
    label: "Bank Materi",
    shortLabel: "Materi",
    badge: "READY",
    phaseNote: "Phase 2 — Active",
    icon: "books",
    description: "Structured study notes, concept scrolls, and friend material gifting.",
  },
  {
    href: "/question-bank",
    label: "Question Bank & Exam",
    shortLabel: "Exams",
    badge: "READY",
    phaseNote: "Phase 2 — Active",
    icon: "sword",
    description: "Upload study sources, generate AI questions, and run CBT exams.",
  },
  {
    href: "/study-planner",
    label: "Study Planner",
    shortLabel: "Planner",
    badge: "READY",
    phaseNote: "Phase 2 — Active",
    icon: "calendar",
    description: "Auto 7-day UTBK schedule, light mode, and natural-language adjustments.",
  },
  {
    href: "/analitik",
    label: "Analitik Tryout",
    shortLabel: "Analitik",
    badge: "READY",
    phaseNote: "Phase 2 — Active",
    icon: "chart",
    description: "Track 7-subtest UTBK tryout scores, trends, and playlist mastery.",
  },
  {
    href: "/habits",
    label: "Daily Study Habits",
    shortLabel: "Habits",
    badge: "SOON",
    phaseNote: "Unlocks in Phase 2",
    icon: "leaf",
    description: "Pomodoro hearth timer, daily checklists, and streak logs.",
  },
  {
    href: "/feynman-tutor",
    label: "Feynman AI Tutor — Text & Voice",
    shortLabel: "AI Tutor",
    badge: "SOON",
    phaseNote: "Unlocks in Phase 4",
    icon: "mic",
    description: "Explain concepts out loud or in text to your curious Capybara study buddy.",
  },
  {
    href: "/capybara-shop",
    label: "My Capybara & Shop",
    shortLabel: "Capy & Shop",
    badge: "SOON",
    phaseNote: "Unlocks in Phase 5",
    icon: "gift",
    description: "Customize your Capybara companion, furniture, and cozy Blind Box items.",
  },
  {
    href: "/settings",
    label: "Profile & Settings",
    shortLabel: "Settings",
    badge: "READY",
    phaseNote: "Phase 1 — Active",
    icon: "gear",
    description: "Update your display name, study targets, preferred subjects, or sign out.",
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
