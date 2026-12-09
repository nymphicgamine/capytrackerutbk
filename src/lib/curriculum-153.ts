import type { UnderstandingLevel } from "./types.ts";

export type PlaylistId =
  | "matematika-dasar"
  | "logika-dasar"
  | "bahasa-inggris"
  | "bhs-indonesia-dasar";

export interface CurriculumChapter {
  id: string;
  playlistId: PlaylistId;
  title: string;
  items: string[];
}

export interface CurriculumPlaylist {
  id: PlaylistId;
  name: string;
  districtName: string;
  subtestTags: string[];
  tagline: string;
  accentHex: string;
  chapters: CurriculumChapter[];
}

export interface SubmateriItem {
  id: string;
  playlistId: PlaylistId;
  playlistName: string;
  chapterId: string;
  chapterTitle: string;
  title: string;
  youtubeSearchUrl: string;
}

export const UNDERSTANDING_META: Record<
  UnderstandingLevel,
  { label: string; shortLabel: string; tone: "wood" | "berry" | "amber" | "moss" }
> = {
  belum: {
    label: "Belum Dipelajari",
    shortLabel: "Belum",
    tone: "wood",
  },
  bingung: {
    label: "Masih Bingung",
    shortLabel: "Bingung",
    tone: "berry",
  },
  cukup: {
    label: "Cukup Paham",
    shortLabel: "Cukup",
    tone: "amber",
  },
  paham: {
    label: "Paham Banget",
    shortLabel: "Paham",
    tone: "moss",
  },
};

export const UNDERSTANDING_ORDER: UnderstandingLevel[] = [
  "belum",
  "bingung",
  "cukup",
  "paham",
];

export const CURRICULUM_PLAYLISTS: CurriculumPlaylist[] = [
  {
    id: "matematika-dasar",
    name: "Matematika Dasar",
    districtName: "Copper Abacus Mill",
    subtestTags: ["PK", "PM"],
    tagline:
      "Fondasi bilangan, pecahan, eksponen, aljabar, persamaan, fungsi, hingga geometri & bangun ruang.",
    accentHex: "#c84b31",
    chapters: [
      {
        id: "mat-sistem-bilangan",
        playlistId: "matematika-dasar",
        title: "Sistem Bilangan & Aritmetika Dasar",
        items: [
          "Angka dan Bilangan",
          "Jenis Bilangan",
          "Bilangan Asli",
          "Bilangan Cacah",
          "Bilangan Bulat",
          "Bilangan Rasional dan Irasional",
          "Bilangan Kompleks",
          "Penjumlahan",
          "Pengurangan",
          "Perkalian",
          "Pembagian",
          "Urutan Operasi Bilangan",
          "Properti Operasi Bilangan Real",
        ],
      },
      {
        id: "mat-faktor-pecahan",
        playlistId: "matematika-dasar",
        title: "Faktor, Pecahan & Desimal",
        items: [
          "Kelipatan Bilangan Bulat",
          "Faktor dan Faktorisasi",
          "Faktor Persekutuan Terbesar (FPB)",
          "Kelipatan Persekutuan Terkecil (KPK)",
          "Mengubah Pecahan ke Desimal",
          "Pecahan Senilai",
          "Mengubah Desimal Menjadi Pecahan",
          "Penjumlahan dan Pengurangan Pecahan",
          "Perkalian dan Pembagian Pecahan",
          "Penjumlahan dan Pengurangan Desimal",
          "Perkalian dan Pembagian Desimal",
        ],
      },
      {
        id: "mat-eksponen-akar",
        playlistId: "matematika-dasar",
        title: "Eksponen & Bentuk Akar",
        items: [
          "Sifat Eksponen",
          "Sifat Bentuk Akar",
          "Merasionalkan Penyebut Akar",
        ],
      },
      {
        id: "mat-aljabar-fundamental",
        playlistId: "matematika-dasar",
        title: "Aljabar Fundamental",
        items: [
          "Pengantar Aljabar",
          "Mengelompokkan Suku Sejenis",
          "Perkalian dan Pembagian Aljabar",
          "FPB Pada Aljabar",
          "Faktorisasi Bentuk Aljabar",
          "KPK Pada Aljabar",
          "Operasi Pecahan Aljabar",
        ],
      },
      {
        id: "mat-persamaan",
        playlistId: "matematika-dasar",
        title: "Persamaan & Sistem Persamaan",
        items: [
          "Persamaan Linear Satu Variabel",
          "Solusi Persamaan Bentuk Rasional",
          "Mengubah Subjek Pada Sebuah Formula",
          "Memfaktorkan Ekspresi Kuadrat",
          "Solusi Persamaan Kuadrat",
          "Persamaan Dengan Salah Satu Suku Bentuk Akar",
          "SPLDV",
        ],
      },
      {
        id: "mat-fungsi-garis",
        playlistId: "matematika-dasar",
        title: "Fungsi, Garis, & Kurva",
        items: [
          "Fungsi dan Relasi",
          "Membuat Garis dan Menentukan Gradien",
          "Menentukan Range Fungsi",
          "Menggambar Kurva",
        ],
      },
      {
        id: "mat-geometri",
        playlistId: "matematika-dasar",
        title: "Geometri & Bangun Ruang",
        items: [
          "Konsep Luas dan Keliling",
          "Pythagoras",
          "Pi (\u03c0) Dan keliling lingkaran",
          "Luas Lingkaran, Juring, dan Panjang busur",
          "Bangun Ruang Sisi Tegak",
          "Bangun Ruang Sisi Lengkung",
        ],
      },
    ],
  },
  {
    id: "logika-dasar",
    name: "Logika Dasar",
    districtName: "Lantern Logic Ridge",
    subtestTags: ["PU", "PM"],
    tagline:
      "Perbandingan, persentase, statistika, interpretasi grafik/tabel, peluang, himpunan, dan deret.",
    accentHex: "#d97724",
    chapters: [
      {
        id: "log-perbandingan",
        playlistId: "logika-dasar",
        title: "Perbandingan & Dasar Kuantitatif",
        items: [
          "Perkenalan Perbandingan",
          "Perbandingan Senilai",
          "Perbandingan Berbalik Nilai",
          "Aplikasi Perbandingan dalam Soal PU",
          "Skala",
          "Besaran dan Satuan",
          "Kenaikan, Penurunan, dan Selisih",
        ],
      },
      {
        id: "log-persentase",
        playlistId: "logika-dasar",
        title: "Persentase",
        items: [
          "Pengenalan Persentase",
          "Menentukan Persentase dari Sebuah Nilai",
          "Menentukan Nilai dari Sebuah Persentase",
          "Persentase untuk Fraction",
          "Persentase untuk Perubahan",
          "Persentase untuk Perbandingan",
          "Persentase pada Penalaran Umum",
        ],
      },
      {
        id: "log-statistika",
        playlistId: "logika-dasar",
        title: "Statistika & Data",
        items: [
          "Pengenalan Ukuran Pemusatan Data",
          "Mean",
          "Median",
          "Modus",
          "Ukuran Pemusatan Data dalam Interpretasi Data",
        ],
      },
      {
        id: "log-interpretasi-data",
        playlistId: "logika-dasar",
        title: "Interpretasi Data & Visualisasi",
        items: [
          "Geometri dalam Penalaran Umum",
          "Grafik",
          "Tabel",
          "Grafik Batang",
          "Grafik Garis",
          "Grafik Lingkaran",
          "Interpretasi Data",
          "Penerapan Perbandingan dan Persentase Pada Tabel",
          "Penerapan Perbandingan dan Persentase Pada Grafik Batang",
          "Penerapan Perbandingan dan Persentase Pada Grafik Garis",
          "Penerapan Perbandingan dan Persentase Pada Grafik Lingkaran",
        ],
      },
      {
        id: "log-peluang-himpunan",
        playlistId: "logika-dasar",
        title: "Peluang, Jarak & Himpunan",
        items: [
          "Dasar Peluang",
          "Peluang dalam Interpretasi Data",
          "Jarak, Kecepatan, dan Waktu",
          "Rumus dan Penerapan Jarak, Kecepatan, dan Waktu",
          "Himpunan",
          "Operasi dasar himpunan",
          "Diagram Venn",
        ],
      },
      {
        id: "log-geometri-pola",
        playlistId: "logika-dasar",
        title: "Geometri & Pola",
        items: [
          "Bangun Datar",
          "Bangun Ruang",
          "Pola",
          "Pola Barisan Angka",
          "Pola Barisan Huruf",
        ],
      },
      {
        id: "log-barisan-deret",
        playlistId: "logika-dasar",
        title: "Barisan & Deret",
        items: [
          "Barisan Aritmatika",
          "Barisan dan Deret Aritmatika",
          "Barisan Geometri",
          "Pola Angka dalam Bentuk",
          "Pola dalam Penalaran Umum",
          "Deret Aritmatika",
          "Deret Geometri",
        ],
      },
    ],
  },
  {
    id: "bahasa-inggris",
    name: "Bahasa Inggris",
    districtName: "Rainy Harbor Study",
    subtestTags: ["LBE"],
    tagline:
      "Parts of Speech, penguasaan Tenses inti, serta strategi cepat Literasi & Reading comprehension.",
    accentHex: "#4a7c9b",
    chapters: [
      {
        id: "eng-parts-of-speech",
        playlistId: "bahasa-inggris",
        title: "Fondasi Grammar & Jenis Kata (Parts of Speech)",
        items: [
          "Introduction to Grammar",
          "Part of Speech: Nouns",
          "Parts of Speech: Adjectives",
          "Parts of Speech: Comparative and Superlative",
          "Parts of Speech: Transitive and Intransitive Verb",
          "Parts of Speech: Gerund",
        ],
      },
      {
        id: "eng-tenses",
        playlistId: "bahasa-inggris",
        title: "Penguasaan Tenses",
        items: [
          "Grammar: Introductory to Tenses",
          "Grammar: Simple Present Tense",
          "Present Simple Tense | Materi Bahasa Inggris SMA",
          "Present Continuous Tense",
          "Past Simple Tense",
          "Simple Future Tense",
        ],
      },
      {
        id: "eng-reading",
        playlistId: "bahasa-inggris",
        title: "Strategi Literasi & Reading",
        items: [
          "Understanding Topic, Main Idea, and Supporting Ideas in English",
          "Finding Specific Information From Text",
          "Restating Sentence",
        ],
      },
    ],
  },
  {
    id: "bhs-indonesia-dasar",
    name: "Bhs Indonesia Dasar",
    districtName: "Cedar Scroll Library",
    subtestTags: ["PPU", "PBM", "LBI"],
    tagline:
      "Penulisan huruf EYD V, morfologi kata, 16 aturan tanda baca PUEBI, hingga sintaksis & gagasan pokok.",
    accentHex: "#4e8b57",
    chapters: [
      {
        id: "ind-penulisan-huruf",
        playlistId: "bhs-indonesia-dasar",
        title: "Penulisan Huruf",
        items: ["Huruf", "Huruf Kapital", "Huruf Miring", "Huruf Tebal"],
      },
      {
        id: "ind-morfologi",
        playlistId: "bhs-indonesia-dasar",
        title: "Morfologi: Pembentukan Kata",
        items: [
          "Kata Dasar",
          "Kata Berimbuhan",
          "Hukum KTSP pada Kata Berimbuhan Me- dan Pe-",
          "Kata Depan",
          "Konjungsi",
          "Kata Sifat",
          "Kata Kerja",
          "Kata Ulang",
          "Kata Majemuk",
        ],
      },
      {
        id: "ind-tanda-baca",
        playlistId: "bhs-indonesia-dasar",
        title: "PUEBI: Tanda Baca",
        items: [
          "Penggunaan Tanda Baca",
          "Tanda Titik",
          "Tanda Koma",
          "Tanda Titik Koma",
          "Tanda Titik Dua",
          "Tanda Hubung",
          "Tanda Pisah",
          "Tanda Tanya",
          "Tanda Seru",
          "Tanda Elipsis",
          "Tanda Petik",
          "Tanda Petik Tunggal",
          "Tanda Kurung",
          "Tanda Kurung Siku",
          "Tanda Garis Miring",
          "Tanda Apostrof",
        ],
      },
      {
        id: "ind-sintaksis",
        playlistId: "bhs-indonesia-dasar",
        title: "Sintaksis & Struktur Teks",
        items: [
          "Frasa",
          "Klausa",
          "Kalimat",
          "Pola Penyusun Kalimat",
          "Inti Kalimat",
          "Gagasan Pokok",
          "Tema",
          "Topik",
          "Judul",
        ],
      },
    ],
  },
];

function slugifyId(prefix: string, idx: number, title: string): string {
  const clean = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);
  return `${prefix}-${idx + 1}-${clean}`;
}

export const ALL_SUBMATERI: SubmateriItem[] = CURRICULUM_PLAYLISTS.flatMap(
  (playlist) =>
    playlist.chapters.flatMap((chapter) =>
      chapter.items.map((title, idx) => ({
        id: slugifyId(chapter.id, idx, title),
        playlistId: playlist.id,
        playlistName: playlist.name,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
        title,
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(
          `UTBK SNBT ${playlist.name} ${title}`
        )}`,
      }))
    )
);

export function getSubmateriByPlaylist(playlistId: PlaylistId): SubmateriItem[] {
  return ALL_SUBMATERI.filter((item) => item.playlistId === playlistId);
}
