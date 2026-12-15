export type ClusterCode = "TPS" | "LBM";
export type SubtestCode = "PU" | "PPU" | "PBM" | "PK" | "LBI" | "LBE" | "PM";
export type SectionCode = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H";
export type PriorityLevel = "P1" | "P2" | "P3";
export type StudyStatus = "Belum" | "Sedang" | "Selesai";
export type ErrorCategory = "Konsep" | "Hitung" | "Waktu";
export type WeekNumber = 1 | 2 | 3 | 4;

export interface UtbkExamMeta {
  title: string;
  totalQuestions: number;
  totalMinutes: number;
  formats: string[];
}

export interface ClusterSpec {
  code: ClusterCode;
  name: string;
  fullName: string;
  totalQuestions: number;
  totalMinutes: number;
  description: string;
}

export interface SubtestSpec {
  code: SubtestCode;
  cluster: ClusterCode;
  name: string;
  questionCount: number;
  durationMinutes: number;
  breakdown?: string;
  sections: SectionCode[];
  mainPlaylistUrl: string;
  mainPlaylistTitle: string;
  channel: string;
}

export interface VideoResource {
  title: string;
  url: string;
  isAlternatifa: boolean;
}

export interface SubmateriItem {
  id: string;
  section: SectionCode;
  sectionTitle: string;
  topicGroup: string;
  title: string;
  priority: PriorityLevel;
  isNew: boolean;
  defaultStatus: StudyStatus;
  clusters: ClusterCode[];
  subtests: SubtestCode[];
  defaultWeek: WeekNumber;
}

export interface TopicGroupSeed {
  topicGroup: string;
  priority: PriorityLevel;
  isNew: boolean;
  defaultDone?: boolean;
  items: string[];
}

export interface SectionSpec {
  code: SectionCode;
  title: string;
  subtitle: string;
  clusters: ClusterCode[];
  subtests: SubtestCode[];
  allNew?: boolean;
  videos: VideoResource[];
  topics: TopicGroupSeed[];
}

export const UTBK_2026_META: UtbkExamMeta = {
  title: "UTBK-SNBT 2027",
  totalQuestions: 160,
  totalMinutes: 195,
  formats: [
    "Pilihan Ganda 5 Opsi",
    "Pilihan Majemuk Kompleks Tabel",
    "Isian Singkat",
  ],
};

export const UTBK_2027_META = UTBK_2026_META;

export interface UtbkScheduleMilestone {
  id: string;
  stage: string;
  dateLabel: string;
  isoStart: string;
  isoEnd: string;
  highlight?: boolean;
  note?: string;
}

export const UTBK_2027_SCHEDULE: UtbkScheduleMilestone[] = [
  {
    id: "reg-akun",
    stage: "Registrasi Akun SNPMB Siswa",
    dateLabel: "13 Januari – 5 April 2027",
    isoStart: "2027-01-13",
    isoEnd: "2027-04-05",
    note: "Wajib bagi seluruh calon peserta (termasuk gap year buat akun baru di portal.snpmb.id).",
  },
  {
    id: "daftar-utbk",
    stage: "Pendaftaran UTBK-SNBT",
    dateLabel: "29 Maret – 5 April 2027",
    isoStart: "2027-03-29",
    isoEnd: "2027-04-05",
    note: "Pilih program studi dan kota/wilayah ujian (pusat UTBK & sesi ditentukan sistem).",
  },
  {
    id: "bayar-utbk",
    stage: "Pembayaran Biaya UTBK",
    dateLabel: "29 Maret – 6 April 2027",
    isoStart: "2027-03-29",
    isoEnd: "2027-04-06",
    note: "Biaya pendaftaran resmi Rp200.000.",
  },
  {
    id: "pelaksanaan-utbk",
    stage: "Pelaksanaan UTBK 2027",
    dateLabel: "20 – 29 April 2027",
    isoStart: "2027-04-20",
    isoEnd: "2027-04-29",
    highlight: true,
    note: "1 gelombang • 10 hari • 2 sesi per hari (total 160 soal, 195 menit).",
  },
  {
    id: "masa-sanggah",
    stage: "Masa Sanggah Keikutsertaan",
    dateLabel: "7 – 11 Mei 2027",
    isoStart: "2027-05-07",
    isoEnd: "2027-05-11",
  },
  {
    id: "pengumuman-snbt",
    stage: "Pengumuman Hasil SNBT",
    dateLabel: "1 Juni 2027",
    isoStart: "2027-06-01",
    isoEnd: "2027-06-01",
    highlight: true,
  },
  {
    id: "unduh-sertifikat",
    stage: "Unduh Sertifikat UTBK",
    dateLabel: "1 Juni – 23 Juli 2027",
    isoStart: "2027-06-01",
    isoEnd: "2027-07-23",
  },
];

export interface UtbkRuleItem {
  id: string;
  title: string;
  detail: string;
  sourceType: "RESMI SNPMB" | "ESTIMASI BELAJAR";
}

export const UTBK_2027_RULES: UtbkRuleItem[] = [
  {
    id: "biaya-pusat",
    title: "Biaya & Penentuan Jadwal/Pusat UTBK",
    detail:
      "Biaya UTBK Rp200.000. Peserta memilih kota/wilayah ujian; lokasi pusat UTBK dan jadwal sesi ditentukan otomatis oleh sistem.",
    sourceType: "RESMI SNPMB",
  },
  {
    id: "syarat-peserta",
    title: "Syarat Peserta & Akun Gap Year",
    detail:
      "Siswa kelas terakhir 2027, lulusan SMA/SMK/MA 2025 & 2026, atau Paket C (maksimal usia 25 tahun per 1 Juli 2027). WNI wajib punya NIK; lulusan gap year wajib membuat akun SNPMB baru di portal.snpmb.id.",
    sourceType: "RESMI SNPMB",
  },
  {
    id: "aturan-snbp",
    title: " Pembatasan Lulusan SNBP",
    detail:
      "Lulusan SNBP 2025, 2026, atau 2027 tidak dapat mendaftar UTBK-SNBT 2027. Peserta yang lulus SNBP 2027 juga tertutup dari jalur Mandiri di PTN mana pun.",
    sourceType: "RESMI SNPMB",
  },
  {
    id: "kuota-ptn",
    title: "Kuota Daya Tampung SNBT",
    detail:
      "Kuota jalur SNBT minimal 40% untuk PTN BLU & Satker, serta minimal 30% untuk PTN Badan Hukum (PTNBH).",
    sourceType: "RESMI SNPMB",
  },
  {
    id: "subtes-lip",
    title: "Subtes Baru: Literasi Ilmu Pengetahuan (30 Soal)",
    detail:
      "Menggantikan nama 'Literasi dalam Bahasa Indonesia' dengan porsi tetap 30 soal (total ujian tetap 160 soal, 195 menit).",
    sourceType: "RESMI SNPMB",
  },
  {
    id: "estimasi-durasi",
    title: "Durasi per Subtes & Urutan Prioritas P1–P3",
    detail:
      "Total 7 subtes, 160 soal, dan 195 menit adalah ketetapan resmi. Namun rincian menit per subtes serta urutan prioritas belajar P1/P2/P3 di aplikasi ini bersifat estimasi/rekomendasi belajar pihak ketiga, bukan ketetapan resmi SNPMB.",
    sourceType: "ESTIMASI BELAJAR",
  },
];

export const PRIORITY_WEIGHTS: Record<PriorityLevel, number> = {
  P1: 3,
  P2: 2,
  P3: 1,
};

export const UTBK_CLUSTERS: Record<ClusterCode, ClusterSpec> = {
  TPS: {
    code: "TPS",
    name: "Kelompok 1: TPS",
    fullName: "Tes Potensi Skolastik",
    totalQuestions: 90,
    totalMinutes: 90,
    description: "90 Soal • ~90 Menit (PU 30, PPU 20, PBM 20, PK 20)",
  },
  LBM: {
    code: "LBM",
    name: "Kelompok 2: Literasi",
    fullName: "Literasi & Penalaran Matematika",
    totalQuestions: 70,
    totalMinutes: 105,
    description: "70 Soal • ~105 Menit (Literasi Ilmu Pengetahuan 30, LBE 20, PM 20)",
  },
};

export const UTBK_SUBTESTS: SubtestSpec[] = [
  {
    code: "PU",
    cluster: "TPS",
    name: "Penalaran Umum",
    questionCount: 30,
    durationMinutes: 30,
    breakdown: "Induktif 10 • Deduktif 10 • Kuantitatif 10",
    sections: ["B", "C", "D"],
    mainPlaylistUrl:
      "https://www.youtube.com/playlist?list=PLPtbHTXes2LNXEln1sgp7UlJrlIeTDogq",
    mainPlaylistTitle: "[Alternatifa.Project] Penalaran Umum",
    channel: "Alternatifa.Project",
  },
  {
    code: "PPU",
    cluster: "TPS",
    name: "Pengetahuan dan Pemahaman Umum",
    questionCount: 20,
    durationMinutes: 15,
    sections: ["E"],
    mainPlaylistUrl:
      "https://www.youtube.com/playlist?list=PLPtbHTXes2LPrYPjxuqNvKN-HyIMPf3ts",
    mainPlaylistTitle: "[Alternatifa.Project] Bahasa Indonesia Dasar",
    channel: "Alternatifa.Project",
  },
  {
    code: "PBM",
    cluster: "TPS",
    name: "Pemahaman Bacaan dan Menulis",
    questionCount: 20,
    durationMinutes: 25,
    sections: ["E"],
    mainPlaylistUrl:
      "https://www.youtube.com/playlist?list=PLPtbHTXes2LPrYPjxuqNvKN-HyIMPf3ts",
    mainPlaylistTitle: "[Alternatifa.Project] Bahasa Indonesia Dasar",
    channel: "Alternatifa.Project",
  },
  {
    code: "PK",
    cluster: "TPS",
    name: "Pengetahuan Kuantitatif",
    questionCount: 20,
    durationMinutes: 20,
    sections: ["A", "B"],
    mainPlaylistUrl:
      "https://www.youtube.com/playlist?list=PLPtbHTXes2LODiuJ0tHgrIMLeozqQakGM",
    mainPlaylistTitle: "[Alternatifa.Project] Pengetahuan Kuantitatif",
    channel: "Alternatifa.Project",
  },
  {
    code: "LBI",
    cluster: "LBM",
    name: "Literasi Ilmu Pengetahuan",
    questionCount: 30,
    durationMinutes: 42.5,
    breakdown: "Eks Literasi dalam Bahasa Indonesia (30 Soal)",
    sections: ["F"],
    mainPlaylistUrl:
      "https://www.youtube.com/playlist?list=PL8z-Ae17U3FbKpybEY_3oxTEjg-y1GYnL",
    mainPlaylistTitle: "Fondasi Bacaan Ilmiah & Eksplanatif (Eks LBI)",
    channel: "Kata Hari Ini",
  },
  {
    code: "LBE",
    cluster: "LBM",
    name: "Literasi Bahasa Inggris",
    questionCount: 20,
    durationMinutes: 20,
    sections: ["G"],
    mainPlaylistUrl:
      "https://www.youtube.com/playlist?list=PLPtbHTXes2LOLIOQLMhkmiQ3H99DwL1_n",
    mainPlaylistTitle: "[Alternatifa.Project] Bahasa Inggris Fundamental",
    channel: "Alternatifa.Project",
  },
  {
    code: "PM",
    cluster: "LBM",
    name: "Penalaran Matematika",
    questionCount: 20,
    durationMinutes: 42.5,
    sections: ["A", "B", "H"],
    mainPlaylistUrl:
      "https://www.youtube.com/playlist?list=PLPtbHTXes2LPJDunxjBOU0knXcBhbvJ1G",
    mainPlaylistTitle: "+50 Video Fundamental Matematika — Alternatifa.Project",
    channel: "Alternatifa.Project",
  },
];

const VIDEOS_C_AND_D: VideoResource[] = [
  {
    title: "[Alternatifa.Project] Penalaran Umum",
    url: "https://www.youtube.com/playlist?list=PLPtbHTXes2LNXEln1sgp7UlJrlIeTDogq",
    isAlternatifa: true,
  },
  {
    title: "[Alternatifa.Project] +50 Video Belajar Fundamental Logika SNBT",
    url: "https://www.youtube.com/playlist?list=PLPtbHTXes2LPnITvrZvQ_yR5FnY6TTFiU",
    isAlternatifa: true,
  },
  {
    title: "Kata Hari Ini PU",
    url: "https://www.youtube.com/playlist?list=PL8z-Ae17U3FaAIeO_DfalBG2HJvcvB_a-",
    isAlternatifa: false,
  },
  {
    title: "Pak Franzz negasi majemuk",
    url: "https://www.youtube.com/watch?v=mXPVJPETU94",
    isAlternatifa: false,
  },
  {
    title: "Prosus Inten PU induktif dan deduktif",
    url: "https://www.youtube.com/watch?v=k0XuCy3uUl4",
    isAlternatifa: false,
  },
  {
    title: "Pak Franzz pembahasan PU",
    url: "https://www.youtube.com/watch?v=bZNiXALDFDw",
    isAlternatifa: false,
  },
];

export const UTBK_SECTIONS: SectionSpec[] = [
  {
    code: "A",
    title: "Bagian A: Matematika Dasar",
    subtitle: "Fondasi aljabar, aritmetika & geometri untuk PK dan PM",
    clusters: ["TPS", "LBM"],
    subtests: ["PK", "PM"],
    videos: [
      {
        title: "[Alternatifa.Project] +50 Video Belajar Fundamental Matematika SNBT",
        url: "https://www.youtube.com/playlist?list=PLPtbHTXes2LPJDunxjBOU0knXcBhbvJ1G",
        isAlternatifa: true,
      },
      {
        title: "[Alternatifa.Project] Matematika Dasar",
        url: "https://www.youtube.com/playlist?list=PLPtbHTXes2LNZQ7pqQ5p5TTh1dh46b471",
        isAlternatifa: true,
      },
      {
        title: "[Alternatifa.Project] Pengetahuan Kuantitatif",
        url: "https://www.youtube.com/playlist?list=PLPtbHTXes2LODiuJ0tHgrIMLeozqQakGM",
        isAlternatifa: true,
      },
      {
        title: "Privat Al Faiz PK UTBK SNBT",
        url: "https://www.youtube.com/playlist?list=PL3_jBeULKPLCrSownIoYakZcqUz_1mPBx",
        isAlternatifa: false,
      },
      {
        title: "Privat Al Faiz PK UTBK 2026",
        url: "https://www.youtube.com/playlist?list=PL3_jBeULKPLA1mbequcqp0nR5bh9slT8c",
        isAlternatifa: false,
      },
    ],
    topics: [
      {
        topicGroup: "Sistem Bilangan & Aritmetika Dasar",
        priority: "P1",
        isNew: false,
        defaultDone: true,
        items: [
          "jenis bilangan",
          "empat operasi",
          "urutan operasi",
          "properti bilangan real",
        ],
      },
      {
        topicGroup: "Faktor, Pecahan & Desimal",
        priority: "P1",
        isNew: false,
        items: [
          "kelipatan",
          "faktorisasi",
          "FPB",
          "KPK",
          "pecahan senilai",
          "operasi pecahan dan desimal",
        ],
      },
      {
        topicGroup: "Aritmetika Sosial",
        priority: "P1",
        isNew: true,
        items: ["untung-rugi", "diskon", "bunga", "pajak", "harga satuan"],
      },
      {
        topicGroup: "Aljabar Fundamental",
        priority: "P1",
        isNew: false,
        items: [
          "suku sejenis",
          "perkalian dan pembagian aljabar",
          "faktorisasi",
          "pecahan aljabar",
        ],
      },
      {
        topicGroup: "Persamaan & Sistem Persamaan",
        priority: "P1",
        isNew: false,
        items: [
          "PLSV",
          "persamaan rasional",
          "ubah subjek rumus",
          "persamaan kuadrat",
          "SPLDV",
        ],
      },
      {
        topicGroup: "Pertidaksamaan",
        priority: "P1",
        isNew: true,
        items: ["linear dan kuadrat", "interval penyelesaian"],
      },
      {
        topicGroup: "Soal cerita kontekstual",
        priority: "P1",
        isNew: true,
        items: ["merumuskan", "menghitung", "menafsirkan hasil"],
      },
      {
        topicGroup: "Eksponen & Bentuk Akar",
        priority: "P2",
        isNew: false,
        items: ["sifat eksponen", "sifat akar", "merasionalkan penyebut"],
      },
      {
        topicGroup: "Fungsi, Garis & Kurva",
        priority: "P2",
        isNew: false,
        items: [
          "fungsi dan relasi",
          "gradien",
          "persamaan garis",
          "range",
          "sketsa kurva",
        ],
      },
      {
        topicGroup: "Fungsi invers & komposisi",
        priority: "P2",
        isNew: true,
        items: ["invers", "komposisi"],
      },
      {
        topicGroup: "Garis dan Sudut",
        priority: "P2",
        isNew: true,
        items: ["sudut berpelurus", "berpenyiku", "garis sejajar"],
      },
      {
        topicGroup: "Geometri & Bangun Ruang",
        priority: "P2",
        isNew: false,
        items: [
          "luas",
          "keliling",
          "Pythagoras",
          "lingkaran",
          "juring",
          "busur",
          "bangun ruang sisi tegak dan lengkung",
        ],
      },
    ],
  },
  {
    code: "B",
    title: "Bagian B: Kuantitatif, Data & Pola",
    subtitle: "PU Kuantitatif, PK, dan PM — perbandingan, statistika, peluang & kecukupan data",
    clusters: ["TPS", "LBM"],
    subtests: ["PU", "PK", "PM"],
    videos: [
      {
        title: "[Alternatifa.Project] +50 Video Belajar Fundamental Logika SNBT",
        url: "https://www.youtube.com/playlist?list=PLPtbHTXes2LPnITvrZvQ_yR5FnY6TTFiU",
        isAlternatifa: true,
      },
      {
        title: "[Alternatifa.Project] 36 Logika Dasar Matematika",
        url: "https://www.youtube.com/playlist?list=PLPtbHTXes2LN4lRtov-b4xeFbXesJzTsG",
        isAlternatifa: true,
      },
      {
        title: "[Alternatifa.Project] Pengetahuan Kuantitatif",
        url: "https://www.youtube.com/playlist?list=PLPtbHTXes2LODiuJ0tHgrIMLeozqQakGM",
        isAlternatifa: true,
      },
      {
        title: "PK hubungan P dan Q",
        url: "https://www.youtube.com/watch?v=8hkEWGe8fjg",
        isAlternatifa: false,
      },
      {
        title: "PK kecukupan data",
        url: "https://www.youtube.com/watch?v=i2aGgMG2Cbs",
        isAlternatifa: false,
      },
    ],
    topics: [
      {
        topicGroup: "Perbandingan & Dasar Kuantitatif",
        priority: "P1",
        isNew: false,
        items: [
          "senilai",
          "berbalik nilai",
          "skala",
          "besaran dan satuan",
          "kenaikan/penurunan/selisih",
        ],
      },
      {
        topicGroup: "Persentase",
        priority: "P1",
        isNew: false,
        items: [
          "dari nilai",
          "perubahan",
          "perbandingan",
          "aplikasi di Penalaran Umum",
        ],
      },
      {
        topicGroup: "Statistika & Data",
        priority: "P1",
        isNew: false,
        items: ["mean", "median", "modus", "interpretasi"],
      },
      {
        topicGroup: "Interpretasi Data & Visualisasi",
        priority: "P1",
        isNew: false,
        items: [
          "tabel",
          "grafik batang",
          "garis",
          "lingkaran",
          "perbandingan dan persentase pada data",
        ],
      },
      {
        topicGroup: "Statistika lanjutan",
        priority: "P2",
        isNew: true,
        items: ["jangkauan", "kuartil", "simpangan dasar"],
      },
      {
        topicGroup: "Barisan & Deret",
        priority: "P2",
        isNew: false,
        items: ["aritmetika", "geometri", "pola angka dan bentuk"],
      },
      {
        topicGroup: "Pola & Geometri dalam Penalaran",
        priority: "P2",
        isNew: false,
        items: ["pola angka dan huruf", "bangun datar dan ruang"],
      },
      {
        topicGroup: "Peluang, Jarak & Himpunan",
        priority: "P2",
        isNew: false,
        items: [
          "dasar peluang",
          "jarak-kecepatan-waktu",
          "himpunan",
          "diagram Venn",
        ],
      },
      {
        topicGroup: "Aturan Pencacahan",
        priority: "P2",
        isNew: true,
        items: ["aturan perkalian", "permutasi", "kombinasi dasar"],
      },
      {
        topicGroup: "Hubungan P dan Q & kecukupan data",
        priority: "P2",
        isNew: true,
        items: ["membandingkan dua besaran", "menilai data cukup atau tidak"],
      },
    ],
  },
  {
    code: "C",
    title: "Bagian C: Penalaran Induktif",
    subtitle: "Penalaran Umum (PU) — kesesuaian fakta, kausalitas & generalisasi pola",
    clusters: ["TPS"],
    subtests: ["PU"],
    allNew: true,
    videos: VIDEOS_C_AND_D,
    topics: [
      {
        topicGroup: "Kesesuaian pernyataan",
        priority: "P1",
        isNew: true,
        items: ["menilai pernyataan sesuai atau tidak dengan fakta dan teks"],
      },
      {
        topicGroup: "Sebab-akibat",
        priority: "P1",
        isNew: true,
        items: ["hubungan kausal", "bukan sekadar korelasi"],
      },
      {
        topicGroup: "Pola dan aturan umum",
        priority: "P2",
        isNew: true,
        items: ["menemukan prinsip dari fakta atau contoh"],
      },
    ],
  },
  {
    code: "D",
    title: "Bagian D: Penalaran Deduktif",
    subtitle: "Penalaran Umum (PU) — silogisme, logika formal & analitik syarat",
    clusters: ["TPS"],
    subtests: ["PU"],
    allNew: true,
    videos: VIDEOS_C_AND_D,
    topics: [
      {
        topicGroup: "Simpulan logis",
        priority: "P1",
        isNew: true,
        items: [
          "silogisme",
          "jika-maka",
          "negasi",
          "negasi majemuk",
          "semua/sebagian/tidak ada",
        ],
      },
      {
        topicGroup: "Penalaran analitik",
        priority: "P1",
        isNew: true,
        items: [
          "penjadwalan",
          "pengurutan",
          "penempatan",
          "pengelompokan berdasar syarat",
        ],
      },
    ],
  },
  {
    code: "E",
    title: "Bagian E: Bahasa Indonesia untuk PBM dan PPU",
    subtitle: "Sintaksis, PUEBI/EYD V, kalimat efektif, kepaduan paragraf & diksi",
    clusters: ["TPS"],
    subtests: ["PPU", "PBM"],
    videos: [
      {
        title: "[Alternatifa.Project] Bahasa Indonesia Dasar",
        url: "https://www.youtube.com/playlist?list=PLPtbHTXes2LPrYPjxuqNvKN-HyIMPf3ts",
        isAlternatifa: true,
      },
      {
        title: "Kata Hari Ini PBM",
        url: "https://www.youtube.com/playlist?list=PL8z-Ae17U3FaLokpS8JwerNB5OP-HOY2t",
        isAlternatifa: false,
      },
      {
        title: "Kata Hari Ini PPU",
        url: "https://www.youtube.com/playlist?list=PL8z-Ae17U3FZc7a-OxftjRVswNs51Pgql",
        isAlternatifa: false,
      },
      {
        title: "Kata Hari Ini EYD V",
        url: "https://www.youtube.com/playlist?list=PL8z-Ae17U3FY7d_ot5Kp7WmBnIp7p9dYP",
        isAlternatifa: false,
      },
    ],
    topics: [
      {
        topicGroup: "Sintaksis & Struktur Teks",
        priority: "P1",
        isNew: false,
        items: [
          "frasa",
          "klausa",
          "pola kalimat",
          "inti kalimat",
          "gagasan pokok",
          "tema",
          "topik",
          "judul",
        ],
      },
      {
        topicGroup: "PUEBI: Tanda Baca",
        priority: "P1",
        isNew: false,
        items: [
          "titik",
          "koma",
          "titik koma",
          "titik dua",
          "hubung",
          "pisah",
          "petik",
          "kurung",
        ],
      },
      {
        topicGroup: "Kalimat efektif",
        priority: "P1",
        isNew: true,
        items: [
          "kalimat efektif",
          "kata mubazir",
          "kalimat ringkas",
          "kalimat rancu/tidak logis",
        ],
      },
      {
        topicGroup: "Penataan paragraf",
        priority: "P1",
        isNew: true,
        items: [
          "mengurutkan",
          "menggabungkan",
          "variasi kalimat",
          "kepaduan wacana",
          "hubungan antarparagraf",
        ],
      },
      {
        topicGroup: "Diksi & kosakata",
        priority: "P1",
        isNew: true,
        items: [
          "diksi tepat",
          "sinonim",
          "hubungan kata",
          "makna kata dan kontekstual",
        ],
      },
      {
        topicGroup: "Morfologi: Pembentukan Kata",
        priority: "P2",
        isNew: false,
        items: [
          "kata dasar",
          "imbuhan (hukum KTSP)",
          "kata ulang",
          "majemuk",
          "kata depan",
          "konjungsi",
        ],
      },
      {
        topicGroup: "Penulisan Huruf",
        priority: "P2",
        isNew: false,
        items: ["huruf kapital", "miring", "tebal"],
      },
      {
        topicGroup: "Kata serapan & kata gabung",
        priority: "P2",
        isNew: true,
        items: ["penulisan baku"],
      },
      {
        topicGroup: "Pengetahuan umum sosial budaya",
        priority: "P3",
        isNew: true,
        items: ["informasi umum Indonesia dalam bacaan"],
      },
    ],
  },
  {
    code: "F",
    title: "Bagian F: Literasi Ilmu Pengetahuan",
    subtitle: "Eks Literasi B. Indonesia (30 Soal) — teks eksplanatif sains/soshum, argumen & inferensi",
    clusters: ["LBM"],
    subtests: ["LBI"],
    allNew: true,
    videos: [
      {
        title: "[Alternatifa.Project] Bahasa Indonesia Dasar (Pondasi LBI)",
        url: "https://www.youtube.com/playlist?list=PLPtbHTXes2LPrYPjxuqNvKN-HyIMPf3ts",
        isAlternatifa: true,
      },
      {
        title: "Kata Hari Ini LBI",
        url: "https://www.youtube.com/playlist?list=PL8z-Ae17U3FbKpybEY_3oxTEjg-y1GYnL",
        isAlternatifa: false,
      },
      {
        title: "Privat Al Faiz LBI",
        url: "https://www.youtube.com/playlist?list=PL3_jBeULKPLDk5eUPoNSt-3HHFGIJFBVz",
        isAlternatifa: false,
      },
    ],
    topics: [
      {
        topicGroup: "Teks eksplanatif",
        priority: "P1",
        isNew: true,
        items: [
          "unsur proses",
          "sebab-akibat",
          "teks populer saintek dan soshum",
        ],
      },
      {
        topicGroup: "Teks argumentatif",
        priority: "P1",
        isNew: true,
        items: ["gagasan", "data pendukung", "simpulan", "inferensi"],
      },
      {
        topicGroup: "Teks ulasan",
        priority: "P1",
        isNew: true,
        items: [
          "kelengkapan objek",
          "kelebihan dan kekurangan",
          "ketepatan opini",
        ],
      },
      {
        topicGroup: "Inti dan simpulan bacaan",
        priority: "P1",
        isNew: true,
        items: ["inti", "simpulan", "makna teks", "makna kontekstual kata"],
      },
      {
        topicGroup: "Teks sastra & personal",
        priority: "P2",
        isNew: true,
        items: ["tema", "nilai", "teks personal inspiratif"],
      },
      {
        topicGroup: "Wawasan konteks sains dan soshum",
        priority: "P2",
        isNew: true,
        items: [
          "teks populer kimia",
          "fisika",
          "biologi",
          "ekonomi",
          "sejarah",
          "geografi (bukan hafalan)",
        ],
      },
    ],
  },
  {
    code: "G",
    title: "Bagian G: Bahasa Inggris (Literasi)",
    subtitle: "Menguji pemahaman teks, bukan grammar murni (LBE)",
    clusters: ["LBM"],
    subtests: ["LBE"],
    videos: [
      {
        title: "[Alternatifa.Project] Bahasa Inggris Fundamental",
        url: "https://www.youtube.com/playlist?list=PLPtbHTXes2LOLIOQLMhkmiQ3H99DwL1_n",
        isAlternatifa: true,
      },
      {
        title: "Edcent soal asli LBE",
        url: "https://www.youtube.com/playlist?list=PLKwoWAksYQ1LMQA-W36a9fENpB3KWUdkU",
        isAlternatifa: false,
      },
      {
        title: "Laksana UTBK materi LBE 7 jam",
        url: "https://www.youtube.com/watch?v=UFCv9S8KtDQ",
        isAlternatifa: false,
      },
    ],
    topics: [
      {
        topicGroup: "Reading strategies",
        priority: "P1",
        isNew: false,
        items: [
          "topic",
          "main idea",
          "supporting ideas",
          "specific information",
          "restating sentence",
        ],
      },
      {
        topicGroup: "Inference, conclusion & summary",
        priority: "P1",
        isNew: true,
        items: ["informasi tersirat", "kesimpulan", "ringkasan bacaan"],
      },
      {
        topicGroup: "Author opinion & writer's motive",
        priority: "P1",
        isNew: true,
        items: ["tujuan dan opini penulis"],
      },
      {
        topicGroup: "Vocabulary in context",
        priority: "P1",
        isNew: true,
        items: ["makna kata dari konteks", "refers to"],
      },
      {
        topicGroup: "Academic text practice",
        priority: "P2",
        isNew: true,
        items: ["teks sains dan soshum berbahasa Inggris"],
      },
      {
        topicGroup: "Tenses",
        priority: "P3",
        isNew: false,
        items: ["simple present", "continuous", "past", "future"],
      },
      {
        topicGroup: "Fondasi Grammar & Parts of Speech",
        priority: "P3",
        isNew: false,
        items: [
          "noun",
          "adjective",
          "comparative/superlative",
          "verb",
          "gerund",
        ],
      },
    ],
  },
  {
    code: "H",
    title: "Bagian H: Penalaran Matematika, format soal, latihan",
    subtitle: "Pemodelan konteks nyata, format soal UTBK 2027, simulasi waktu & evaluasi",
    clusters: ["LBM"],
    subtests: ["PM"],
    allNew: true,
    videos: [
      {
        title: "[Alternatifa.Project] +50 Video Belajar Fundamental Matematika SNBT",
        url: "https://www.youtube.com/playlist?list=PLPtbHTXes2LPJDunxjBOU0knXcBhbvJ1G",
        isAlternatifa: true,
      },
      {
        title: "[Alternatifa.Project] 36 Logika Dasar Matematika",
        url: "https://www.youtube.com/playlist?list=PLPtbHTXes2LN4lRtov-b4xeFbXesJzTsG",
        isAlternatifa: true,
      },
      {
        title: "Pak Franzz PM",
        url: "https://www.youtube.com/watch?v=aV0gZPO1Kx0",
        isAlternatifa: false,
      },
      {
        title: "Pak Franzz cara cepat PM",
        url: "https://www.youtube.com/watch?v=AO0qUPGu3qg",
        isAlternatifa: false,
      },
      {
        title: "Prosus Inten playlist soal UTBK 2026",
        url: "https://www.youtube.com/playlist?list=PLYnalzwncOCRmd7WBTlONwSyF3GLEo0FY",
        isAlternatifa: false,
      },
      {
        title: "Zenius panduan",
        url: "https://www.zenius.net/blog/persiapan-utbk-snbt/",
        isAlternatifa: false,
      },
    ],
    topics: [
      {
        topicGroup: "Pola soal Penalaran Matematika",
        priority: "P1",
        isNew: true,
        items: [
          "konteks pribadi",
          "pekerjaan",
          "sosial",
          "ilmiah",
          "ubah cerita ke model",
          "proses merumuskan",
          "menggunakan",
          "menafsirkan",
        ],
      },
      {
        topicGroup: "Format soal UTBK 2027",
        priority: "P1",
        isNew: true,
        items: [
          "pilihan ganda",
          "pilihan majemuk kompleks",
          "isian singkat",
        ],
      },
      {
        topicGroup: "Latihan soal asli & tryout",
        priority: "P1",
        isNew: true,
        items: ["soal campuran dengan batas waktu per subtes"],
      },
      {
        topicGroup: "Evaluasi kesalahan",
        priority: "P2",
        isNew: true,
        items: ["catat jenis salah (konsep, hitung, waktu)"],
      },
    ],
  },
];

function computeDefaultWeek(
  section: SectionCode,
  priority: PriorityLevel
): WeekNumber {
  if (priority === "P1") {
    if (section === "A" || section === "B" || section === "C" || section === "D") {
      return 1;
    }
    if (section === "E" || section === "F") {
      return 2;
    }
    return 3; // G, H
  }
  if (priority === "P2") {
    // W3: P2 Math (A) & Lang (E, G); W4: remaining P2 (B, C, F, H)
    if (section === "A" || section === "E" || section === "G") {
      return 3;
    }
    return 4;
  }
  return 4; // P3
}

function slugifyId(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const UTBK_2026_SUBMATERI: SubmateriItem[] = UTBK_SECTIONS.flatMap(
  (sec) =>
    sec.topics.flatMap((topic, tIdx) =>
      topic.items.map((itemLabel, iIdx) => ({
        id: `${sec.code.toLowerCase()}-${tIdx + 1}-${iIdx + 1}-${slugifyId(itemLabel)}`,
        section: sec.code,
        sectionTitle: sec.title,
        topicGroup: topic.topicGroup,
        title: itemLabel,
        priority: topic.priority,
        isNew: Boolean(sec.allNew || topic.isNew),
        defaultStatus:
          topic.topicGroup === "Sistem Bilangan & Aritmetika Dasar"
            ? "Selesai"
            : "Belum",
        clusters: sec.clusters,
        subtests: sec.subtests,
        defaultWeek: computeDefaultWeek(sec.code, topic.priority),
      }))
    )
);

export interface TimedSimulationTask {
  id: string;
  title: string;
  detail: string;
  defaultWeek: WeekNumber;
}

export const TIMED_SIMULATION_TASKS: TimedSimulationTask[] = [
  {
    id: "sim-tps-90",
    title: "Simulasi Berwaktu Kelompok 1: TPS (90 Soal • Estimasi 90 Menit)",
    detail: "PU 30 soal + PPU 20 soal + PBM 20 soal + PK 20 soal",
    defaultWeek: 4,
  },
  {
    id: "sim-lbm-105",
    title: "Simulasi Berwaktu Kelompok 2: Literasi (70 Soal • Estimasi 105 Menit)",
    detail: "Literasi Ilmu Pengetahuan 30 soal + LBE 20 soal + PM 20 soal",
    defaultWeek: 4,
  },
  {
    id: "sim-full-195",
    title: "Tryout Penuh UTBK-SNBT 2027 (160 Soal • 195 Menit)",
    detail: "7 subtes resmi + evaluasi kesalahan Konsep/Hitung/Waktu",
    defaultWeek: 4,
  },
];

export const FOUR_WEEK_META: Record<
  WeekNumber,
  { title: string; focus: string }
> = {
  1: {
    title: "Minggu 1",
    focus: "Fondasi P1 Bagian A–D (Matematika Dasar, Kuantitatif & Penalaran PU)",
  },
  2: {
    title: "Minggu 2",
    focus: "Fondasi P1 Bagian E–F (Bahasa Indonesia PPU, PBM & Literasi Ilmu Pengetahuan)",
  },
  3: {
    title: "Minggu 3",
    focus: "P1 Bagian G–H (LBE & PM) + Penguatan P2 Matematika & Bahasa",
  },
  4: {
    title: "Minggu 4",
    focus: "Sisa P2/P3 + Simulasi Berwaktu 195 Menit & Evaluasi Tryout",
  },
};
