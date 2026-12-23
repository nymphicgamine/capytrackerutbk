import { GUEST_COOKIE_NAME } from "./supabase/env.ts";
import { buildFallbackMapuGrading } from "./mapu-grading.ts";
import {
  getTodayIsoLocal,
  type DailyHabitLogRow,
  type FeynmanSessionRow,
  type UserVocabularyRow,
} from "./phase3-data.ts";
import type {
  BurrowData,
  ChatMessageRow,
  GeneratedQuestionRow,
  OnlineFriendPresence,
  QuestionSourceRow,
  SharedMaterialRow,
} from "./types.ts";

export { GUEST_COOKIE_NAME };

export const GUEST_USER_ID = "guest";

export const GUEST_READONLY_MESSAGE =
  "Mode Tamu bersifat Read-Only. Masuk atau buat akun gratis untuk menyimpan progres dan berinteraksi!";

export function isGuestUserId(userId?: string | null): boolean {
  return !userId || userId === GUEST_USER_ID;
}

export function enterGuestModeClient() {
  if (typeof document === "undefined") return;
  document.cookie = `${GUEST_COOKIE_NAME}=1; path=/; max-age=86400; samesite=lax`;
}

export function exitGuestModeClient() {
  if (typeof document === "undefined") return;
  document.cookie = `${GUEST_COOKIE_NAME}=; path=/; max-age=0; samesite=lax`;
}

export const GUEST_ONLINE_FRIENDS: OnlineFriendPresence[] = [
  {
    userId: "guest-friend-nadia",
    displayName: "nadia_capy27",
    capybaraName: "Matcha",
    equippedAccessory: "wizard_hat",
    mood: "focused",
    statusText: "Ngebut LBE & PBM!",
    x: 33,
    y: 73,
    facing: "right",
  },
  {
    userId: "guest-friend-raka",
    displayName: "raka_snbt",
    capybaraName: "Yuzu",
    equippedAccessory: "crown",
    mood: "cozy",
    statusText: "Latihan PK 20 soal",
    x: 59,
    y: 77,
    facing: "left",
  },
];

export function buildGuestBurrowData(): BurrowData {
  const nowIso = new Date().toISOString();
  const todayIso = getTodayIsoLocal();

  return {
    email: "",
    isAdmin: false,
    isGuest: true,
    profile: {
      id: GUEST_USER_ID,
      username: "tamu_burrow",
      username_updated_at: null,
      display_name: "Tamu Burrow",
      preferred_study_name: "Tamu",
      target_exam: "UTBK/SNBT",
      target_date: "2027-04-20",
      daily_study_target_mins: 60,
      preferred_subjects: [
        "Penalaran Umum (PU)",
        "Pengetahuan Kuantitatif (PK)",
        "Literasi Bahasa Inggris (LBE)",
      ],
      onboarding_completed: true,
      friend_code: "CAPY-PREVIEW",
      is_invisible: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    progression: {
      user_id: GUEST_USER_ID,
      level: 4,
      xp: 210,
      coins: 185,
      streak: 6,
      last_study_date: todayIso,
      updated_at: nowIso,
    },
    capybara: {
      user_id: GUEST_USER_ID,
      capybara_name: "Mochi",
      mood: "cozy",
      energy: 100,
      equipped_accessory: "yuzu",
      equipped_fur: "classic_chestnut",
      equipped_outfit: "scarf",
      unlocked_items: ["fur:classic_chestnut", "acc:yuzu", "outfit:scarf"],
      room_theme: "warm_burrow",
      updated_at: nowIso,
    },
    friends: [
      {
        friend_id: "guest-friend-nadia",
        display_name: "nadia_capy27",
        capybara_name: "Matcha",
        equipped_accessory: "wizard_hat",
      },
      {
        friend_id: "guest-friend-raka",
        display_name: "raka_snbt",
        capybara_name: "Yuzu",
        equipped_accessory: "crown",
      },
    ],
    friendsSchemaReady: true,
    unreadSharedCount: 1,
  };
}

export function buildGuestCabinMessages(): ChatMessageRow[] {
  const now = Date.now();
  return [
    {
      id: "guest-msg-1",
      sender_id: "guest-friend-nadia",
      sender_name: "nadia_capy27",
      text: "Selamat datang di The Burrow! Kalau online bareng teman, Capybara kita nongkrong satu kabin.",
      attachment: null,
      reactions: { suka: ["guest-friend-raka"], keren: ["guest-friend-nadia", "guest-friend-raka"] },
      created_at: new Date(now - 25 * 60 * 1000).toISOString(),
    },
    {
      id: "guest-msg-2",
      sender_id: "guest-friend-raka",
      sender_name: "raka_snbt",
      text: "Aku barusan kirim rangkuman Modus Tollens & Silogisme, cek kartu lampiran ini ya!",
      attachment: {
        kind: "submateri",
        refId: "C-01",
        title: "Penalaran Deduktif: Silogisme & Modus Tollens",
        subtestOrPlaylist: "Penalaran Umum (PU) • Bagian C",
        summary: "Jika P maka Q, dan tidak Q, maka kesimpulan sah adalah tidak P.",
      },
      reactions: { gas: ["guest-friend-nadia"], api: ["guest-friend-nadia", "guest-friend-raka"] },
      created_at: new Date(now - 10 * 60 * 1000).toISOString(),
    },
  ];
}

export function buildGuestSharedMaterials(): SharedMaterialRow[] {
  return [
    {
      id: "guest-shared-1",
      sender_id: "guest-friend-nadia",
      recipient_id: GUEST_USER_ID,
      sender_name: "nadia_capy27",
      subtest: "PU, PK",
      title: "Logika Deduktif: Modus Ponens & Modus Tollens",
      summary: "Bagian C: Penalaran Umum & Logika (P1)",
      youtube_url: "https://www.youtube.com/@AlternatifaProject",
      sender_note: "Topik langganan keluar di soal pembuka PU SNBT, wajib bintang 5!",
      is_read: true,
      created_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    },
  ];
}

export function buildGuestQuestionSources(): {
  sources: QuestionSourceRow[];
  questionsBySourceId: Record<string, GeneratedQuestionRow[]>;
} {
  const nowIso = new Date().toISOString();
  const srcId = "guest-source-pu";
  return {
    sources: [
      {
        id: srcId,
        user_id: GUEST_USER_ID,
        title: "Contoh Catatan: Penalaran Deduktif & Kuantor (Preview Tamu)",
        subtest: "PU",
        source_type: "text",
        file_name: null,
        raw_text:
          "Aturan Modus Tollens: Premis 1 (P -> Q), Premis 2 (~Q), Kesimpulan (~P). Negasi kuantor semua P adalah Q menjadi ada P yang bukan Q.",
        question_count: 2,
        best_score: 760,
        created_at: nowIso,
        updated_at: nowIso,
      },
    ],
    questionsBySourceId: {
      [srcId]: [
        {
          id: "guest-q-1",
          source_id: srcId,
          user_id: GUEST_USER_ID,
          subtest: "PU",
          prompt:
            "Semua peserta UTBK yang rajin latihan memahami pola soal. Budi tidak memahami pola soal. Simpulan yang paling tepat adalah...",
          options: [
            "Budi rajin latihan tetapi lupa materi.",
            "Budi bukan peserta UTBK yang rajin latihan.",
            "Sebagian teman Budi tidak rajin latihan.",
            "Semua peserta UTBK memahami pola soal.",
            "Tidak dapat ditarik kesimpulan.",
          ],
          correct_index: 1,
          explanation:
            "Menggunakan Modus Tollens: P -> Q dan ~Q menghasilkan ~P (Budi bukan peserta UTBK yang rajin latihan).",
          created_at: nowIso,
        },
        {
          id: "guest-q-2",
          source_id: srcId,
          user_id: GUEST_USER_ID,
          subtest: "PU",
          prompt:
            "Ingkaran yang tepat dari pernyataan 'Semua soal Literasi memiliki bacaan panjang' adalah...",
          options: [
            "Tidak ada soal Literasi yang memiliki bacaan panjang.",
            "Semua soal Literasi memiliki bacaan pendek.",
            "Ada soal Literasi yang tidak memiliki bacaan panjang.",
            "Hanya soal TPS yang tidak memiliki bacaan panjang.",
            "Semua bacaan panjang adalah soal Literasi.",
          ],
          correct_index: 2,
          explanation:
            "Negasi dari kuantor universal 'Semua A adalah B' adalah kuantor eksistensial 'Ada/Beberapa A yang bukan B'.",
          created_at: nowIso,
        },
      ],
    },
  };
}

export function buildGuestHabitData(): {
  logs: DailyHabitLogRow[];
  vocab: UserVocabularyRow[];
} {
  const now = new Date();
  const logs: DailyHabitLogRow[] = [0, 1, 2, 4, 5].map((daysAgo, idx) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo);
    return {
      id: `guest-habit-${idx}`,
      user_id: GUEST_USER_ID,
      log_date: getTodayIsoLocal(d),
      study_minutes: idx === 0 ? 35 : 50,
      obat_fokus_done: true,
      english_breakfast_done: idx % 2 === 0,
      balon_helium_done: true,
      anak_tangga_stage: idx === 0 ? 2 : 3,
      anak_tangga_done: idx !== 0,
    };
  });

  const vocab: UserVocabularyRow[] = [
    {
      id: "guest-vocab-1",
      user_id: GUEST_USER_ID,
      word: "mitigate",
      meaning: "meredakan / mengurangi dampak buruk",
      example_note: "Urban foliage helps mitigate summer heat.",
      mastered: true,
      created_at: now.toISOString(),
    },
    {
      id: "guest-vocab-2",
      user_id: GUEST_USER_ID,
      word: "diminishing returns",
      meaning: "hasil tambahan yang makin menurun",
      example_note: "Overnight cramming yields diminishing returns.",
      mastered: false,
      created_at: now.toISOString(),
    },
  ];

  return { logs, vocab };
}

export function buildGuestFeynmanSessions(): FeynmanSessionRow[] {
  const nowIso = new Date().toISOString();
  const explanation =
    "Modus tollens adalah aturan penarikan kesimpulan logika jika P maka Q, lalu diketahui Q tidak terjadi, sehingga kesimpulannya P pasti tidak terjadi. Contohnya jika hujan maka jalanan basah; ternyata jalanan kering, berarti tidak hujan.";
  const graded = buildFallbackMapuGrading("PU", "Modus Tollens", explanation);

  return [
    {
      id: "guest-mapu-session-1",
      user_id: GUEST_USER_ID,
      subtest: "PU",
      topic: "Modus Tollens",
      stars: graded.stars,
      summary_feedback: graded.summaryFeedback,
      created_at: nowIso,
      updated_at: nowIso,
      messages: [
        {
          role: "user",
          content: explanation,
          createdAt: nowIso,
        },
        {
          role: "assistant",
          content: graded.reply,
          stars: graded.stars,
          evaluation: graded.evaluation,
          createdAt: nowIso,
        },
      ],
    },
  ];
}
