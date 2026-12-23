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

import type { MapuEvaluation } from "./mapu-grading";

export interface FeynmanMessage {
  role: "user" | "assistant";
  content: string;
  stars?: number | null;
  evaluation?: MapuEvaluation | null;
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
  { id: "kbbi-analisis", baku: "analisis", tidakBaku: "analisa", arti: "penyelidikan peristiwa secara teratur (akhiran -sis, bukan -sa)" },
  { id: "kbbi-risiko", baku: "risiko", tidakBaku: "resiko", arti: "akibat kurang menyenangkan dari tindakan (pakai i, bukan e)" },
  { id: "kbbi-praktik", baku: "praktik", tidakBaku: "praktek", arti: "pelaksanaan secara nyata dari teori (pakai i, bukan e)" },
  { id: "kbbi-apotek", baku: "apotek", tidakBaku: "apotik", arti: "toko tempat meramu dan menjual obat (pakai e, sama seperti apoteker)" },
  { id: "kbbi-sistem", baku: "sistem", tidakBaku: "sistim", arti: "perangkat unsur yang saling berkaitan (pakai e, bukan i)" },
  { id: "kbbi-objek", baku: "objek", tidakBaku: "obyek", arti: "hal, perkara, atau orang yang menjadi pokok pembicaraan (pakai j)" },
  { id: "kbbi-aktivitas", baku: "aktivitas", tidakBaku: "aktifitas", arti: "keaktifan; kegiatan (akhiran -itas memakai v, bukan f)" },
  { id: "kbbi-izin", baku: "izin", tidakBaku: "ijin", arti: "pernyataan mengabulkan / memperbolehkan (pakai z, bukan j)" },
  { id: "kbbi-kualitas", baku: "kualitas", tidakBaku: "kwalitas", arti: "tingkat baik buruknya sesuatu; mutu (pakai ku-, bukan kw-)" },
  { id: "kbbi-kuantitas", baku: "kuantitas", tidakBaku: "kwantitas", arti: "banyaknya benda atau sesuatu; jumlah (pakai ku-, bukan kw-)" },
  { id: "kbbi-nasihat", baku: "nasihat", tidakBaku: "nasehat", arti: "ajaran atau petunjuk baik (pakai i, sama seperti menasihati)" },
  { id: "kbbi-ekstrem", baku: "ekstrem", tidakBaku: "ekstrim", arti: "paling ujung / sangat keras dan teguh (pakai e, bukan i)" },
  { id: "kbbi-atlet", baku: "atlet", tidakBaku: "atlit", arti: "olahragawan yang terlatih (pakai e, sama seperti atletik)" },
  { id: "kbbi-diagnosis", baku: "diagnosis", tidakBaku: "diagnosa", arti: "penentuan jenis penyakit dari gejalanya (akhiran -sis)" },
  { id: "kbbi-sekadar", baku: "sekadar", tidakBaku: "sekedar", arti: "sesuai atau sepadan dengan; hanya untuk (akar kata kadar)" },
  { id: "kbbi-hakikat", baku: "hakikat", tidakBaku: "hakekat", arti: "intisari atau dasar kenyataan sebenarnya (pakai i, bukan e)" },
  { id: "kbbi-ijazah", baku: "ijazah", tidakBaku: "ijasah", arti: "surat tanda tamat belajar resmi (pakai z, bukan s)" },
  { id: "kbbi-jadwal", baku: "jadwal", tidakBaku: "jadual", arti: "pembagian waktu berdasarkan rencana (pakai w, bukan u)" },
  { id: "kbbi-karier", baku: "karier", tidakBaku: "karir", arti: "perkembangan dan kemajuan dalam pekerjaan (pakai -ie-)" },
  { id: "kbbi-komplet", baku: "komplet", tidakBaku: "komplit", arti: "lengkap; genap; utuh (pakai e, bukan i)" },
  { id: "kbbi-kreativitas", baku: "kreativitas", tidakBaku: "kreatifitas", arti: "kemampuan mencipta; daya cipta (pakai v, bukan f)" },
  { id: "kbbi-metode", baku: "metode", tidakBaku: "metoda", arti: "cara teratur untuk melaksanakan pekerjaan (akhiran -e)" },
  { id: "kbbi-museum", baku: "museum", tidakBaku: "musium", arti: "gedung pameran benda bersejarah (pakai -eu-, bukan -iu-)" },
  { id: "kbbi-napas", baku: "napas", tidakBaku: "nafas", arti: "udara yang diisap dan dikeluarkan paru-paru (pakai p, bukan f)" },
  { id: "kbbi-objektif", baku: "objektif", tidakBaku: "obyektif", arti: "mengenai keadaan sebenarnya tanpa bias (pakai j, bukan y)" },
  { id: "kbbi-paham", baku: "paham", tidakBaku: "faham", arti: "mengerti benar; mengetahui benar (pakai p, bukan f)" },
  { id: "kbbi-pikir", baku: "pikir", tidakBaku: "fikir", arti: "akal budi; ingatan; angan-angan (pakai p, sama seperti berpikir)" },
  { id: "kbbi-provinsi", baku: "provinsi", tidakBaku: "propinsi", arti: "wilayah administratif tingkat satu (pakai v, bukan p)" },
  { id: "kbbi-rapi", baku: "rapi", tidakBaku: "rapih", arti: "teratur baik; apik; tertib (tanpa h di akhir)" },
  { id: "kbbi-respons", baku: "respons", tidakBaku: "respon", arti: "tanggapan; reaksi; jawaban (diakhiri huruf s)" },
  { id: "kbbi-saksama", baku: "saksama", tidakBaku: "seksama", arti: "teliti; cermat; tepat benar (diawali sak-, bukan sek-)" },
  { id: "kbbi-teknik", baku: "teknik", tidakBaku: "tehnik", arti: "metode atau sistem mengerjakan sesuatu (pakai k, bukan h)" },
  { id: "kbbi-utang", baku: "utang", tidakBaku: "hutang", arti: "uang yang dipinjam dari orang lain (tanpa huruf h)" },
  { id: "kbbi-zaman", baku: "zaman", tidakBaku: "jaman", arti: "jangka waktu yang panjang; masa (pakai z, bukan j)" },
  { id: "kbbi-jenderal", baku: "jenderal", tidakBaku: "jendral", arti: "pangkat perwira tinggi angkatan darat (ada e di tengah)" },
  { id: "kbbi-kuitansi", baku: "kuitansi", tidakBaku: "kwitansi", arti: "surat bukti penerimaan uang (pakai ku-, bukan kw-)" },
  { id: "kbbi-antre", baku: "antre", tidakBaku: "antri", arti: "berdiri berderet menunggu giliran (pakai e, bukan i)" },
  { id: "kbbi-bus", baku: "bus", tidakBaku: "bis", arti: "kendaraan bermotor angkutan umum besar (pakai u, bukan i)" },
  { id: "kbbi-cabai", baku: "cabai", tidakBaku: "cabe", arti: "tanaman perdu berbuah pedas (akhiran -ai, bukan -e)" },
  { id: "kbbi-definisi", baku: "definisi", tidakBaku: "difinisi", arti: "rumusan ruang lingkup dan ciri konsep (de-, bukan di-)" },
  { id: "kbbi-hierarki", baku: "hierarki", tidakBaku: "hirarki", arti: "urutan tingkatan atau jenjang (pakai -ie-, bukan -i-)" },
  { id: "kbbi-hipotesis", baku: "hipotesis", tidakBaku: "hipotesa", arti: "dugaan sementara yang diuji kebenarannya (akhiran -sis)" },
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
 * CAPYBARA DRESSING ROOM & BLIND BOX CATALOG (MULTI-SLOT)
 * ========================================================================== */
export type CosmeticCategory = "fur" | "head" | "outfit" | "prop" | "face";
export type CosmeticRarity = "common" | "rare" | "epic";

export interface CapyCosmeticItem {
  id: string; // e.g., "fur:classic_chestnut", "outfit:almamater_itb", "acc:fedora", "prop:clipboard", "face:aura_emas"
  code: string; // value saved to slot state
  category: CosmeticCategory;
  name: string;
  rarity: CosmeticRarity;
  price: number; // CP / Koin Belajar direct-buy price
  swatch: string;
  description: string;
}

export const CAPY_COSMETICS: CapyCosmeticItem[] = [
  // Fur Colors (slot: fur)
  {
    id: "fur:classic_chestnut",
    code: "classic_chestnut",
    category: "fur",
    name: "Cokelat Kastanye",
    rarity: "common",
    price: 0,
    swatch: "#9c6639",
    description: "Warna bulu hangat khas penghuni The Burrow.",
  },
  {
    id: "fur:matcha_cream",
    code: "matcha_cream",
    category: "fur",
    name: "Krem Matcha",
    rarity: "common",
    price: 80,
    swatch: "#8ca870",
    description: "Nuansa hijau teh tenang untuk sesi fokus panjang.",
  },
  {
    id: "fur:caramel_latte",
    code: "caramel_latte",
    category: "fur",
    name: "Karamel Latte",
    rarity: "rare",
    price: 140,
    swatch: "#c98b4b",
    description: "Bulu keemasan lembut seperti kopi susu hangat.",
  },
  {
    id: "fur:mochi_snow",
    code: "mochi_snow",
    category: "fur",
    name: "Mochi Salju",
    rarity: "rare",
    price: 160,
    swatch: "#dfd3c3",
    description: "Bulu putih krem langka yang super lembut.",
  },
  {
    id: "fur:golden_utbk",
    code: "golden_utbk",
    category: "fur",
    name: "Emas UTBK",
    rarity: "epic",
    price: 280,
    swatch: "#e9a825",
    description: "Aura legendaris pejuang PTN impian.",
  },

  // Headgear (slot: head — RPG hat collection + Capy classics)
  {
    id: "acc:yuzu",
    code: "yuzu",
    category: "head",
    name: "Jeruk Yuzu",
    rarity: "common",
    price: 60,
    swatch: "#ff8c42",
    description: "Jeruk yuzu klasik seimbang di kepala Capy.",
  },
  {
    id: "acc:sprout",
    code: "sprout",
    category: "head",
    name: "Tunas Muda",
    rarity: "common",
    price: 60,
    swatch: "#4e8b57",
    description: "Tunas kecil tanda pertumbuhan belajar harian.",
  },
  {
    id: "acc:beanie",
    code: "beanie",
    category: "head",
    name: "Kupluk Rajut Hijau",
    rarity: "common",
    price: 80,
    swatch: "#3a7d44",
    description: "Kupluk rajut hangat bergaya pixel RPG.",
  },
  {
    id: "acc:red_cap",
    code: "red_cap",
    category: "head",
    name: "Topi Baseball Merah",
    rarity: "common",
    price: 80,
    swatch: "#c84b31",
    description: "Topi santai penuh energi buat kebut latihan soal.",
  },
  {
    id: "acc:straw_hat",
    code: "straw_hat",
    category: "head",
    name: "Topi Jerami Pita",
    rarity: "common",
    price: 90,
    swatch: "#e8c067",
    description: "Topi jerami anyam dengan pita merah petualang.",
  },
  {
    id: "acc:caping",
    code: "caping",
    category: "head",
    name: "Caping Nusantara",
    rarity: "common",
    price: 90,
    swatch: "#d4a964",
    description: "Caping bambu klasik pengayom sesi belajar siang.",
  },
  {
    id: "acc:fedora",
    code: "fedora",
    category: "head",
    name: "Fedora Penjelajah",
    rarity: "rare",
    price: 140,
    swatch: "#8c583a",
    description: "Topi detektif penjelajah soal penalaran logika.",
  },
  {
    id: "acc:top_hat",
    code: "top_hat",
    category: "head",
    name: "Topi Sulap Klasik",
    rarity: "rare",
    price: 150,
    swatch: "#2c2a30",
    description: "Top hat hitam berkelas dengan pita merah ruby.",
  },
  {
    id: "acc:hard_hat",
    code: "hard_hat",
    category: "head",
    name: "Helm Proyek Teknik",
    rarity: "rare",
    price: 140,
    swatch: "#f2c12e",
    description: "Helm keselamatan kuning khas anak teknik.",
  },
  {
    id: "acc:chef_hat",
    code: "chef_hat",
    category: "head",
    name: "Topi Koki Master",
    rarity: "rare",
    price: 140,
    swatch: "#f4f1ea",
    description: "Siap meracik rumus dan strategi skor tinggi.",
  },
  {
    id: "acc:cowboy_hat",
    code: "cowboy_hat",
    category: "head",
    name: "Topi Koboi Sheriff",
    rarity: "rare",
    price: 150,
    swatch: "#9c5c2b",
    description: "Topi koboi berbintang emas penakluk tryout.",
  },
  {
    id: "acc:miner_helm",
    code: "miner_helm",
    category: "head",
    name: "Helm Tambang Lampu",
    rarity: "rare",
    price: 160,
    swatch: "#7a5130",
    description: "Helm penambang berlampu sorot untuk gali konsep.",
  },
  {
    id: "acc:wizard_hat",
    code: "wizard_hat",
    category: "head",
    name: "Topi Penyihir Ungu",
    rarity: "epic",
    price: 240,
    swatch: "#6b3fa0",
    description: "Topi penyihir bergesper emas penguasa literasi.",
  },
  {
    id: "acc:knight_helm",
    code: "knight_helm",
    category: "head",
    name: "Helm Ksatria Baja",
    rarity: "epic",
    price: 260,
    swatch: "#8f9aa8",
    description: "Zirah kepala ksatria dengan jambul biru megah.",
  },
  {
    id: "acc:pirate_hat",
    code: "pirate_hat",
    category: "head",
    name: "Topi Bajak Laut",
    rarity: "epic",
    price: 250,
    swatch: "#262329",
    description: "Topi kapten bandana merah pemburu harta skor.",
  },
  {
    id: "acc:aviator_helm",
    code: "aviator_helm",
    category: "head",
    name: "Helm Pilot Goggles",
    rarity: "epic",
    price: 260,
    swatch: "#7c4c28",
    description: "Helm kulit penerbang dengan kacamata biru retro.",
  },
  {
    id: "acc:crown",
    code: "crown",
    category: "head",
    name: "Mahkota Emas UTBK",
    rarity: "epic",
    price: 300,
    swatch: "#e9a825",
    description: "Mahkota juara berhiaskan permata bagi penakluk 7 subtes.",
  },

  // Outfits (slot: outfit)
  {
    id: "outfit:scarf",
    code: "scarf",
    category: "outfit",
    name: "Syal Rajut Merah",
    rarity: "common",
    price: 70,
    swatch: "#c84b31",
    description: "Syal hangat rajutan tangan untuk malam hujan.",
  },
  {
    id: "outfit:hoodie_moss",
    code: "hoodie_moss",
    category: "outfit",
    name: "Hoodie Lumut",
    rarity: "common",
    price: 90,
    swatch: "#3a7d44",
    description: "Hoodie santai favorit saat begadang tryout.",
  },
  {
    id: "outfit:jas_lab",
    code: "jas_lab",
    category: "outfit",
    name: "Jas Lab Sains",
    rarity: "rare",
    price: 160,
    swatch: "#f5f4ef",
    description: "Jas laboratorium putih bersih siap eksperimen.",
  },
  {
    id: "outfit:almamater_ui",
    code: "almamater_ui",
    category: "outfit",
    name: "Jaket Kuning UI",
    rarity: "rare",
    price: 180,
    swatch: "#f2c12e",
    description: "Jaket almamater kuning cerah penuh semangat.",
  },
  {
    id: "outfit:almamater_itb",
    code: "almamater_itb",
    category: "outfit",
    name: "Jaket Biru ITB",
    rarity: "rare",
    price: 180,
    swatch: "#26548c",
    description: "Jaket biru tua bergengsi untuk anak sains & teknik.",
  },
  {
    id: "outfit:almamater_ugm",
    code: "almamater_ugm",
    category: "outfit",
    name: "Jas Almamater UGM",
    rarity: "rare",
    price: 180,
    swatch: "#8f7d60",
    description: "Jas karung goni klasik kebanggaan Bulaksumur.",
  },
  {
    id: "outfit:jubah_prof",
    code: "jubah_prof",
    category: "outfit",
    name: "Jubah Prof. Capy",
    rarity: "epic",
    price: 280,
    swatch: "#4a2e1b",
    description: "Jubah akademis khusus master Feynman.",
  },

  // Props (slot: prop — held beside Capybara, stackable!)
  {
    id: "prop:buku_utbk",
    code: "buku_utbk",
    category: "prop",
    name: "Buku Saku UTBK",
    rarity: "common",
    price: 75,
    swatch: "#3a7d44",
    description: "Buku ringkasan rumus wajib yang selalu dibawa.",
  },
  {
    id: "prop:clipboard",
    code: "clipboard",
    category: "prop",
    name: "Clipboard Checklist",
    rarity: "common",
    price: 85,
    swatch: "#b87a44",
    description: "Papan checklist submateri biar target harian rapi.",
  },
  {
    id: "prop:teh_hangat",
    code: "teh_hangat",
    category: "prop",
    name: "Cangkir Teh Hangat",
    rarity: "common",
    price: 75,
    swatch: "#d97724",
    description: "Secangkir teh melati hangat teman baca teks LBI.",
  },
  {
    id: "prop:lentera",
    code: "lentera",
    category: "prop",
    name: "Lentera Belajar",
    rarity: "rare",
    price: 150,
    swatch: "#ffd166",
    description: "Lentera pixel hangat penerang sesi malam.",
  },
  {
    id: "prop:piala_snbt",
    code: "piala_snbt",
    category: "prop",
    name: "Piala Emas SNBT",
    rarity: "epic",
    price: 260,
    swatch: "#e9a825",
    description: "Trofi emas simbol skor puncak tryout.",
  },

  // Face & Aura (slot: face — glasses/aura, stackable with head!)
  {
    id: "acc:glasses",
    code: "glasses",
    category: "face",
    name: "Kacamata Fokus",
    rarity: "common",
    price: 80,
    swatch: "#4a7c9b",
    description: "Kacamata pintar untuk membaca soal literasi.",
  },
  {
    id: "face:shades",
    code: "shades",
    category: "face",
    name: "Kacamata Hitam",
    rarity: "rare",
    price: 140,
    swatch: "#1f1d24",
    description: "Gaya santai anti-panik saat menghadapi soal sulit.",
  },
  {
    id: "face:blush_star",
    code: "blush_star",
    category: "face",
    name: "Pipi Merona Bintang",
    rarity: "common",
    price: 70,
    swatch: "#f28482",
    description: "Ekspresi ceria penuh semangat belajar.",
  },
  {
    id: "face:aura_fokus",
    code: "aura_fokus",
    category: "face",
    name: "Aura Fokus Hijau",
    rarity: "rare",
    price: 170,
    swatch: "#58b368",
    description: "Kilau pixel hijau lembut di sekeliling Capy.",
  },
  {
    id: "face:aura_emas",
    code: "aura_emas",
    category: "face",
    name: "Aura Bintang Emas",
    rarity: "epic",
    price: 280,
    swatch: "#ffd166",
    description: "Kilau bintang keemasan penanda streak panjang.",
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
  { code: "LBI", name: "Literasi Ilmu Pengetahuan", cluster: "LBM" },
  { code: "LBE", name: "Literasi Bahasa Inggris", cluster: "LBM" },
  { code: "PM", name: "Penalaran Matematika", cluster: "LBM" },
] as const;
