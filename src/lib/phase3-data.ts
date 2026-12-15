export interface DailyHabitLogRow {
  id?: string;
  user_id: string;
  log_date: string;
  study_minutes: number;
  obat_fokus_done: boolean;
  english_breakfast_done: boolean;
  balon_helium_done: boolean;
  anak_tangga_stage: number;
  anak_tangga_done: boolean;
  updated_at?: string;
}

export interface UserVocabularyRow {
  id: string;
  user_id: string;
  word: string;
  meaning: string;
  example_note: string;
  mastered: boolean;
  created_at: string;
}

export type PlantStage = "benih" | "tunas" | "mekar";

export interface GardenPlant {
  id: string;
  name: string;
  species: "yuzu" | "monstera" | "sunflower" | "lavender" | "bonsai" | "tulip";
  waterCount: number;
  plantedDate: string;
}

export interface FeynmanMessage {
  role: "user" | "assistant";
  content: string;
  stars?: number | null;
  createdAt: string;
}

export interface FeynmanSessionRow {
  id: string;
  user_id: string;
  subtest: string;
  topic: string;
  messages: FeynmanMessage[];
  stars: number | null;
  summary_feedback: string;
  created_at: string;
  updated_at: string;
}

/* ============================================================================
 * ENGLISH BREAKFAST DAILY LBE SNIPPETS
 * ========================================================================== */
export interface EnglishBreakfastSnippet {
  id: string;
  title: string;
  passage: string;
  translation: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  featuredVocab: Array<{ word: string; meaning: string }>;
}

export const ENGLISH_BREAKFAST_SNIPPETS: EnglishBreakfastSnippet[] = [
  {
    id: "lbe-urban-canopy",
    title: "Urban Tree Canopies & Heat Islands",
    passage:
      "Recent urban ecology surveys demonstrate that expanding neighborhood tree canopies by merely 15 percent can lower summer street temperatures by up to 3 degrees Celsius. Beyond shading asphalt, mature foliage mitigates heat through evapotranspiration, thereby curbing peak electricity demand for air conditioning.",
    translation:
      "Survei ekologi perkotaan terbaru menunjukkan bahwa memperluas kanopi pohon di lingkungan sekitar sebesar 15 persen saja dapat menurunkan suhu jalanan musim panas hingga 3 derajat Celsius. Selain menaungi aspal, dedaunan dewasa meredakan panas melalui evapotranspirasi, sehingga menekan lonjakan permintaan listrik untuk pendingin udara.",
    question: "What does the word 'mitigates' in the second sentence most nearly mean?",
    options: ["Worsens rapidly", "Lessens or reduces", "Measures precisely", "Replaces permanently"],
    correctIndex: 1,
    explanation:
      "'Mitigates' berarti mengurangi dampak buruk (lessens or reduces), sesuai konteks menurunkan suhu panas jalanan.",
    featuredVocab: [
      { word: "mitigate", meaning: "mengurangi / meredakan dampak" },
      { word: "curb", meaning: "menekan / mengendalikan" },
      { word: "foliage", meaning: "dedaunan" },
    ],
  },
  {
    id: "lbe-sleep-consolidation",
    title: "Sleep & Memory Consolidation",
    passage:
      "Cognitive neuroscientists emphasize that cramming overnight yields diminishing returns because slow-wave sleep is essential for transferring fragile short-term memories into durable cortical storage. Students who space their review sessions across several days consistently outperform peers who study the same total hours in one sitting.",
    translation:
      "Ilmuwan saraf kognitif menekankan bahwa belajar sistem kebut semalam memberikan hasil yang makin menurun karena tidur gelombang lambat sangat penting untuk memindahkan memori jangka pendek yang rapuh menjadi simpanan kortikal yang tahan lama. Siswa yang membagi sesi ulangan di beberapa hari secara konsisten mengungguli teman yang belajar dengan total jam sama dalam sekali duduk.",
    question: "Which inference is best supported by the passage?",
    options: [
      "Studying longer in one night guarantees higher exam scores.",
      "Distributed study paired with adequate sleep strengthens retention.",
      "Short-term memories cannot be formed during daytime.",
      "Review sessions are unnecessary if a student sleeps eight hours.",
    ],
    correctIndex: 1,
    explanation:
      "Teks menegaskan bahwa belajar bertahap (spaced review) + tidur cukup memperkuat daya ingat jangka panjang.",
    featuredVocab: [
      { word: "diminishing returns", meaning: "hasil yang makin menurun" },
      { word: "durable", meaning: "tahan lama / kuat" },
      { word: "outperform", meaning: "mengungguli" },
    ],
  },
  {
    id: "lbe-microplastics-filter",
    title: "Bio-Inspired Water Filtration",
    passage:
      "Inspired by the gill rakers of manta rays, materials engineers have fabricated a low-pressure membrane that deflects microplastic particles without clogging. Unlike conventional sieves that trap debris on the surface, this cross-flow geometry channels clean water through while sweeping contaminants aside.",
    translation:
      "Terinspirasi oleh penyaring insang ikan pari manta, insinyur material menciptakan membran bertekanan rendah yang menangkis partikel mikroplastik tanpa tersumbat. Berbeda dari saringan konvensional yang menjebak kotoran di permukaan, geometri aliran silang ini menyalurkan air bersih sambil menyapu zat pencemar ke samping.",
    question: "Why is the new membrane advantageous over conventional sieves?",
    options: [
      "It requires much higher water pressure.",
      "It avoids clogging by deflecting debris away from the surface.",
      "It dissolves microplastics chemically.",
      "It is made directly from ocean coral.",
    ],
    correctIndex: 1,
    explanation:
      "Keunggulan utamanya adalah tidak mudah tersumbat (without clogging) karena partikel dibelokkan, bukan ditahan di permukaan.",
    featuredVocab: [
      { word: "deflect", meaning: "membelokkan / menangkis" },
      { word: "clogging", meaning: "tersumbat" },
      { word: "contaminant", meaning: "zat pencemar" },
    ],
  },
];

/* ============================================================================
 * KAMUS SAKU KBBI — BAKU VS TIDAK BAKU (UTBK PBM/PPU/LBI)
 * ========================================================================== */
export interface KbbiBakuPair {
  id: string;
  baku: string;
  tidakBaku: string;
  arti: string;
}

export const KBBI_BAKU_PAIRS: readonly KbbiBakuPair[] = [
  { id: "kbbi-analisis", baku: "analisis", tidakBaku: "analisa", arti: "penyelidikan peristiwa secara teratur" },
  { id: "kbbi-risiko", baku: "risiko", tidakBaku: "resiko", arti: "akibat kurang menyenangkan dari tindakan" },
  { id: "kbbi-praktik", baku: "praktik", tidakBaku: "praktek", arti: "pelaksanaan secara nyata dari teori" },
  { id: "kbbi-apotek", baku: "apotek", tidakBaku: "apotik", arti: "toko tempat meramu dan menjual obat" },
  { id: "kbbi-sistem", baku: "sistem", tidakBaku: "sistim", arti: "perangkat unsur yang saling berkaitan" },
  { id: "kbbi-objek", baku: "objek", tidakBaku: "obyek", arti: "hal, perkara, atau orang yang menjadi pokok pembicaraan" },
  { id: "kbbi-aktivitas", baku: "aktivitas", tidakBaku: "aktifitas", arti: "keaktifan; kegiatan" },
  { id: "kbbi-izin", baku: "izin", tidakBaku: "ijin", arti: "pernyataan mengabulkan / memperbolehkan" },
  { id: "kbbi-kualitas", baku: "kualitas", tidakBaku: "kwalitas", arti: "tingkat baik buruknya sesuatu; mutu" },
  { id: "kbbi-kuantitas", baku: "kuantitas", tidakBaku: "kwantitas", arti: "banyaknya benda atau sesuatu; jumlah" },
  { id: "kbbi-nasihat", baku: "nasihat", tidakBaku: "nasehat", arti: "ajaran atau petunjuk baik" },
  { id: "kbbi-ekstrem", baku: "ekstrem", tidakBaku: "ekstrim", arti: "paling ujung / sangat keras dan teguh" },
  { id: "kbbi-atlet", baku: "atlet", tidakBaku: "atlit", arti: "olahragawan yang terlatih" },
  { id: "kbbi-diagnosis", baku: "diagnosis", tidakBaku: "diagnosa", arti: "penentuan jenis penyakit dari gejalanya" },
  { id: "kbbi-sekadar", baku: "sekadar", tidakBaku: "sekedar", arti: "sesuai atau sepadan dengan; hanya untuk" },
  { id: "kbbi-hakikat", baku: "hakikat", tidakBaku: "hakekat", arti: "intisari atau dasar kenyataan sebenarnya" },
] as const;

/* ============================================================================
 * BALON HELIUM — 3 QUICK PU/PK LOGIC WARM-UP QUESTIONS
 * ========================================================================== */
export interface BalonHeliumQuestion {
  id: string;
  subtest: "PU" | "PK";
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export const BALON_HELIUM_POOL: BalonHeliumQuestion[] = [
  {
    id: "bh-pu-1",
    subtest: "PU",
    prompt:
      "Semua peserta yang lolos SNBT memenuhi nilai ambang batas. Sebagian siswa kelas XII tidak memenuhi nilai ambang batas. Simpulan yang tepat adalah...",
    options: [
      "Semua siswa kelas XII tidak lolos SNBT.",
      "Sebagian siswa kelas XII tidak lolos SNBT.",
      "Sebagian peserta lolos SNBT bukan siswa kelas XII.",
      "Tidak ada siswa kelas XII yang lolos SNBT.",
    ],
    correctIndex: 1,
    explanation:
      "Modus tollens parsial: jika tidak memenuhi ambang batas, maka pasti tidak lolos SNBT. Jadi sebagian siswa kelas XII tidak lolos SNBT.",
  },
  {
    id: "bh-pk-1",
    subtest: "PK",
    prompt: "Jika 3x - 7 = 2x + 5, maka nilai dari x^2 - 10x adalah...",
    options: ["12", "24", "36", "44"],
    correctIndex: 1,
    explanation: "3x - 2x = 5 + 7 => x = 12. Maka x^2 - 10x = 144 - 120 = 24.",
  },
  {
    id: "bh-pu-2",
    subtest: "PU",
    prompt: "Lanjutkan pola bilangan berikut: 4, 7, 13, 25, 49, ...",
    options: ["73", "85", "97", "99"],
    correctIndex: 2,
    explanation: "Pola: x2 - 1 (4*2-1=7, 7*2-1=13, 13*2-1=25, 25*2-1=49, 49*2-1=97).",
  },
  {
    id: "bh-pk-2",
    subtest: "PK",
    prompt:
      "Rata-rata 4 bilangan adalah 15. Jika ditambah satu bilangan lagi, rata-ratanya menjadi 17. Bilangan kelima tersebut adalah...",
    options: ["21", "23", "25", "27"],
    correctIndex: 2,
    explanation: "Jumlah 4 bilangan = 60. Jumlah 5 bilangan = 5 x 17 = 85. Maka bilangan kelima = 85 - 60 = 25.",
  },
  {
    id: "bh-pu-3",
    subtest: "PU",
    prompt:
      "Jika hujan turun, jalanan licin. Hari ini jalanan tidak licin. Kesimpulan paling sahih adalah...",
    options: [
      "Hari ini hujan turun rintik-rintik.",
      "Hari ini tidak hujan.",
      "Jalanan sedang diperbaiki.",
      "Tidak dapat disimpulkan.",
    ],
    correctIndex: 1,
    explanation: "Modus tollens: P -> Q dan ~Q menghasilkan ~P (hari ini tidak hujan).",
  },
  {
    id: "bh-pk-3",
    subtest: "PK",
    prompt:
      "Sebuah toko memberi diskon 20% untuk buku seharga Rp150.000. Harga yang harus dibayar adalah...",
    options: ["Rp110.000", "Rp120.000", "Rp125.000", "Rp130.000"],
    correctIndex: 1,
    explanation: "Diskon 20% x 150.000 = 30.000. Harga akhir = 150.000 - 30.000 = Rp120.000.",
  },
];

/* ============================================================================
 * CAPYBARA DRESSING ROOM & BLIND BOX CATALOG
 * ========================================================================== */
export type CosmeticCategory = "fur" | "outfit" | "accessory";
export type CosmeticRarity = "common" | "rare" | "epic";

export interface CapyCosmeticItem {
  id: string; // e.g., "fur:classic_chestnut", "outfit:jaket_itb", "acc:crown"
  code: string; // value saved to equipped_fur / equipped_outfit / equipped_accessory
  category: CosmeticCategory;
  name: string;
  rarity: CosmeticRarity;
  swatch: string;
  description: string;
}

export const CAPY_COSMETICS: CapyCosmeticItem[] = [
  // Fur Colors
  {
    id: "fur:classic_chestnut",
    code: "classic_chestnut",
    category: "fur",
    name: "Cokelat Kastanye",
    rarity: "common",
    swatch: "#9c6639",
    description: "Warna bulu hangat khas penghuni The Burrow.",
  },
  {
    id: "fur:matcha_cream",
    code: "matcha_cream",
    category: "fur",
    name: "Krem Matcha",
    rarity: "common",
    swatch: "#8ca870",
    description: "Nuansa hijau teh tenang untuk sesi fokus panjang.",
  },
  {
    id: "fur:caramel_latte",
    code: "caramel_latte",
    category: "fur",
    name: "Karamel Latte",
    rarity: "rare",
    swatch: "#c98b4b",
    description: "Bulu keemasan lembut seperti kopi susu hangat.",
  },
  {
    id: "fur:mochi_snow",
    code: "mochi_snow",
    category: "fur",
    name: "Mochi Salju",
    rarity: "rare",
    swatch: "#dfd3c3",
    description: "Bulu putih krem langka yang super lembut.",
  },
  {
    id: "fur:golden_utbk",
    code: "golden_utbk",
    category: "fur",
    name: "Emas UTBK",
    rarity: "epic",
    swatch: "#e9a825",
    description: "Aura legendaris pejuang PTN impian.",
  },
  // Outfits
  {
    id: "outfit:scarf",
    code: "scarf",
    category: "outfit",
    name: "Syal Rajut Merah",
    rarity: "common",
    swatch: "#c84b31",
    description: "Syal hangat rajutan tangan untuk malam hujan.",
  },
  {
    id: "outfit:hoodie_moss",
    code: "hoodie_moss",
    category: "outfit",
    name: "Hoodie Lumut",
    rarity: "common",
    swatch: "#3a7d44",
    description: "Hoodie santai favorit saat begadang tryout.",
  },
  {
    id: "outfit:almamater_ui",
    code: "almamater_ui",
    category: "outfit",
    name: "Jaket Kuning UI",
    rarity: "rare",
    swatch: "#f2c12e",
    description: "Jaket almamater kuning cerah penuh semangat.",
  },
  {
    id: "outfit:almamater_itb",
    code: "almamater_itb",
    category: "outfit",
    name: "Jaket Biru ITB",
    rarity: "rare",
    swatch: "#26548c",
    description: "Jaket biru tua bergengsi untuk anak sains & teknik.",
  },
  {
    id: "outfit:jubah_prof",
    code: "jubah_prof",
    category: "outfit",
    name: "Jubah Prof. Capy",
    rarity: "epic",
    swatch: "#4a2e1b",
    description: "Jubah akademis khusus master Feynman.",
  },
  // Head Accessories
  {
    id: "acc:yuzu",
    code: "yuzu",
    category: "accessory",
    name: "Jeruk Yuzu",
    rarity: "common",
    swatch: "#ff8c42",
    description: "Jeruk yuzu klasik seimbang di kepala Capy.",
  },
  {
    id: "acc:sprout",
    code: "sprout",
    category: "accessory",
    name: "Tunas Muda",
    rarity: "common",
    swatch: "#4e8b57",
    description: "Tunas kecil tanda pertumbuhan belajar harian.",
  },
  {
    id: "acc:beanie",
    code: "beanie",
    category: "accessory",
    name: "Kupluk Hangat",
    rarity: "rare",
    swatch: "#c84b31",
    description: "Kupluk rajut merah dengan pom-pom emas.",
  },
  {
    id: "acc:glasses",
    code: "glasses",
    category: "accessory",
    name: "Kacamata Fokus",
    rarity: "rare",
    swatch: "#4a7c9b",
    description: "Kacamata pintar untuk membaca soal literasi.",
  },
  {
    id: "acc:crown",
    code: "crown",
    category: "accessory",
    name: "Mahkota Emas UTBK",
    rarity: "epic",
    swatch: "#e9a825",
    description: "Mahkota juara bagi penakluk 7 subtes.",
  },
];

export interface BlindBoxTier {
  id: "kayu" | "perunggu" | "emas";
  name: string;
  cost: number;
  accent: string;
  tagline: string;
  weights: Record<CosmeticRarity, number>;
}

export const BLIND_BOX_TIERS: BlindBoxTier[] = [
  {
    id: "kayu",
    name: "Kotak Kayu",
    cost: 50,
    accent: "#8c583a",
    tagline: "Peluang besar item Umum & beberapa Langka.",
    weights: { common: 75, rare: 22, epic: 3 },
  },
  {
    id: "perunggu",
    name: "Kotak Perunggu",
    cost: 120,
    accent: "#d97724",
    tagline: "Peluang tinggi item Langka & jaket almamater.",
    weights: { common: 30, rare: 55, epic: 15 },
  },
  {
    id: "emas",
    name: "Kotak Emas UTBK",
    cost: 250,
    accent: "#e9a825",
    tagline: "Jaminan Langka atau Epik legendaris!",
    weights: { common: 0, rare: 55, epic: 45 },
  },
];

export function rollBlindBox(
  tier: BlindBoxTier,
  unlockedIds: string[],
  rng: () => number = Math.random
): {
  item: CapyCosmeticItem;
  isDuplicate: boolean;
  refundCoins: number;
} {
  const roll = rng() * 100;
  let rarity: CosmeticRarity = "common";
  if (roll < tier.weights.epic) {
    rarity = "epic";
  } else if (roll < tier.weights.epic + tier.weights.rare) {
    rarity = "rare";
  }

  const pool = CAPY_COSMETICS.filter((c) => c.rarity === rarity);
  const chosenPool = pool.length > 0 ? pool : CAPY_COSMETICS;
  const item = chosenPool[Math.floor(rng() * chosenPool.length) % chosenPool.length];
  const isDuplicate = unlockedIds.includes(item.id);
  const refundCoins = isDuplicate ? Math.floor(tier.cost * 0.5) : 0;
  return { item, isDuplicate, refundCoins };
}

export function getPlantStage(waterCount: number): PlantStage {
  if (waterCount >= 4) return "mekar";
  if (waterCount >= 2) return "tunas";
  return "benih";
}

export function getTodayIsoLocal(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function countHabitCompletions(log: DailyHabitLogRow | null | undefined): number {
  if (!log) return 0;
  return (
    (log.obat_fokus_done ? 1 : 0) +
    (log.english_breakfast_done ? 1 : 0) +
    (log.balon_helium_done ? 1 : 0) +
    (log.anak_tangga_done ? 1 : 0)
  );
}

export const FEYNMAN_SUBTESTS = [
  { code: "PU", name: "Penalaran Umum", cluster: "TPS" },
  { code: "PPU", name: "Pengetahuan & Pemahaman Umum", cluster: "TPS" },
  { code: "PBM", name: "Pemahaman Bacaan & Menulis", cluster: "TPS" },
  { code: "PK", name: "Pengetahuan Kuantitatif", cluster: "TPS" },
  { code: "LBI", name: "Literasi Bahasa Indonesia", cluster: "LBM" },
  { code: "LBE", name: "Literasi Bahasa Inggris", cluster: "LBM" },
  { code: "PM", name: "Penalaran Matematika", cluster: "LBM" },
] as const;
