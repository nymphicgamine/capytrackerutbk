export type SubtestCode = "PU" | "PPU" | "PBM" | "PK" | "LBI" | "LBE" | "PM";

export interface SubtestRegion {
  code: SubtestCode;
  name: string;
  group: "TPS" | "Literasi";
  regionTitle: string;
  tagline: string;
  accentHex: string;
}

export interface StudyTopic {
  key: string;
  subtest: SubtestCode;
  title: string;
  summary: string;
  keyTakeaways: string[];
  youtubeUrl: string;
  estMinutes: number;
}

export interface UtbkQuestion {
  id: string;
  subtest: SubtestCode;
  prompt: string;
  options: [string, string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export const SUBTEST_REGIONS: SubtestRegion[] = [
  {
    code: "PU",
    name: "Penalaran Umum",
    group: "TPS",
    regionTitle: "Lantern Logic Ridge",
    tagline: "Silogisme, deduksi, induksi, dan pola kuantitatif cepat.",
    accentHex: "#d97724",
  },
  {
    code: "PPU",
    name: "Pengetahuan & Pemahaman Umum",
    group: "TPS",
    regionTitle: "Cedar Scroll Library",
    tagline: "Makna kata, relasi semantik, kohesi, dan ide pokok bacaan.",
    accentHex: "#4e8b57",
  },
  {
    code: "PBM",
    name: "Pemahaman Bacaan & Menulis",
    group: "TPS",
    regionTitle: "Quill & Ink Terrace",
    tagline: "EYD V, kalimat efektif, tanda baca, dan struktur paragraf.",
    accentHex: "#8c583a",
  },
  {
    code: "PK",
    name: "Pengetahuan Kuantitatif",
    group: "TPS",
    regionTitle: "Copper Abacus Mill",
    tagline: "Aljabar, fungsi, geometri dasar, peluang, dan kecukupan data.",
    accentHex: "#c84b31",
  },
  {
    code: "LBI",
    name: "Literasi Ilmu Pengetahuan",
    group: "Literasi",
    regionTitle: "Warm Hearth Reading Hall",
    tagline: "Eks Literasi B. Indonesia (30 soal) — teks eksplanatif sains/soshum, simpulan & evaluasi argumen.",
    accentHex: "#b85d14",
  },
  {
    code: "LBE",
    name: "Literasi Bahasa Inggris",
    group: "Literasi",
    regionTitle: "Rainy Harbor Study",
    tagline: "Main idea, author tone, inference, and academic vocabulary.",
    accentHex: "#4a7c9b",
  },
  {
    code: "PM",
    name: "Penalaran Matematika",
    group: "Literasi",
    regionTitle: "Starlight Observatory",
    tagline: "Pemodelan soal cerita kontekstual, statistika, dan optimasi.",
    accentHex: "#3b6e4c",
  },
];

export const CURATED_TOPICS: StudyTopic[] = [
  // PU
  {
    key: "pu-silogisme",
    subtest: "PU",
    title: "Silogisme, Ekuivalensi & Penarikan Kesimpulan",
    summary:
      "Kuasai modus ponens, modus tollens, silogisme hipotesis, serta hukum De Morgan agar tidak terjebak kesimpulan terbalik pada soal Penalaran Deduktif.",
    keyTakeaways: [
      "p => q ekuivalen dengan ~q => ~p (kontraposisi), BUKAN q => p.",
      "Negasi dari 'Semua A adalah B' adalah 'Sebagian A bukan B'.",
      "Hindari asumsi luar premis; jawaban sah selalu dijamin oleh premis.",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+penalaran+umum+silogisme+logika",
    estMinutes: 20,
  },
  {
    key: "pu-pola-bilangan",
    subtest: "PU",
    title: "Deret Bilangan, Pola Huruf & Penalaran Kuantitatif",
    summary:
      "Strategi cepat mengenali barisan bertingkat, pola selang-seling dua larik, rasio geometri, serta perbandingan persentase dalam waktu di bawah 45 detik.",
    keyTakeaways: [
      "Selalu cek selisih tingkat 1 dan 2 terlebih dahulu; jika loncat jauh, cek perkalian atau 2 larik.",
      "Hafalkan pecahan umum (1/8 = 12,5%, 1/6 = 16,67%, 3/8 = 37,5%).",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+deret+angka+penalaran+umum",
    estMinutes: 15,
  },
  {
    key: "pu-memperkuat-memperlemah",
    subtest: "PU",
    title: "Pernyataan Memperkuat & Memperlemah Argumen",
    summary:
      "Cara membedakan fakta pendukung, sebab alternatif, dan bukti tandingan pada soal penalaran induktif UTBK.",
    keyTakeaways: [
      "Identifikasi klaim utama + alasan penulis sebelum membaca opsi.",
      "Memperlemah: cari variabel pengganggu atau data kontradiktif langsung terhadap klaim.",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+memperkuat+memperlemah+argumen",
    estMinutes: 15,
  },

  // PPU
  {
    key: "ppu-makna-asosiatif",
    subtest: "PPU",
    title: "Makna Denotatif, Konotatif & Relasi Semantik",
    summary:
      "Pahami polisemi, hiponim, hipernim, sinonim kontekstual, dan pergeseran makna (ameliorasi, peyorasi, asosiasi) dalam paragraf ilmiah.",
    keyTakeaways: [
      "Uji kata pengganti langsung ke dalam kalimat asli untuk memastikan kesesuaian konteks.",
      "Perhatikan imbuhan pembentuk kelas kata (nomina vs verba vs adjektiva).",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+PPU+makna+kata+semantik",
    estMinutes: 15,
  },
  {
    key: "ppu-frasa-klausa",
    subtest: "PPU",
    title: "Pola Kalimat Dasar, Frasa & Kata Rujukan",
    summary:
      "Bedah struktur S-P-O-Pel-K untuk menemukan kalimat berpola sama serta melacak rujukan kata ganti ('hal tersebut', 'ini', 'mereka').",
    keyTakeaways: [
      "Subjek tidak pernah didahului preposisi (di, pada, dalam, bagi, untuk).",
      "Cek inti frasa (D-M dalam bahasa Indonesia) untuk pola frasa setara.",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+PPU+pola+kalimat+frasa",
    estMinutes: 20,
  },
  {
    key: "ppu-kohesi-paragraf",
    subtest: "PPU",
    title: "Kepaduan Paragraf & Hubungan Antarparagraf",
    summary:
      "Menentukan kalimat sumbang, konjungsi antarkalimat yang tepat, dan fungsi paragraf ke-2 terhadap paragraf ke-1.",
    keyTakeaways: [
      "Cek apakah paragraf berikutnya memerinci, membandingkan, memberi contoh, atau menyanggah.",
      "Kalimat sumbang biasanya bergeser topik meski memuat kata yang mirip.",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+PPU+hubungan+antarparagraf",
    estMinutes: 15,
  },

  // PBM
  {
    key: "pbm-eyd-v",
    subtest: "PBM",
    title: "EYD V: Kapital, Kata Baku & Penulisan Gabungan Kata",
    summary:
      "Rangkuman aturan EYD V yang paling sering diuji: huruf kapital unsur geografis, kata serapan baku, partikel pun/per, dan penulisan di- sebagai awalan vs preposisi.",
    keyTakeaways: [
      "di- + kata kerja pasif digabung ('ditulis'); di + tempat dipisah ('di rumah').",
      "Kata baku favorit UTBK: risiko, praktik, analisis, sistem, karier, sekadar, zaman.",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+PBM+EYD+V+kata+baku",
    estMinutes: 20,
  },
  {
    key: "pbm-tanda-baca",
    subtest: "PBM",
    title: "Penggunaan Tanda Koma, Titik Koma & Tanda Hubung",
    summary:
      "Aturan pasti koma sebelum konjungsi intrakalimat (sedangkan, melainkan, tetapi), anak kalimat mendahului induk kalimat, dan aposisi.",
    keyTakeaways: [
      "Anak kalimat di awal WAJIB koma; induk kalimat di awal TIDAK perlu koma sebelum 'karena/jika/ketika'.",
      "Konjungsi antarkalimat ('Oleh karena itu,', 'Namun,') selalu diikuti koma.",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+PBM+tanda+baca+koma",
    estMinutes: 15,
  },
  {
    key: "pbm-kalimat-efektif",
    subtest: "PBM",
    title: "Kalimat Efektif, Kehematan & Kesejajaran",
    summary:
      "Eliminasi pleonasme ('agar supaya', 'para hadirin sekalian'), subjek hilang, dan ketidaksejajaran imbuhan dalam perincian.",
    keyTakeaways: [
      "Pastikan setiap kalimat minimal punya Subjek dan Predikat yang jelas.",
      "Dalam perincian, samakan bentuk imbuhan (me-... semua atau pe-... semua).",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+PBM+kalimat+efektif",
    estMinutes: 15,
  },

  // PK
  {
    key: "pk-aljabar-fungsi",
    subtest: "PK",
    title: "Fungsi Komposisi, Invers & Pertidaksamaan Kuadrat",
    summary:
      "Manipulasi aljabar cepat, pemfaktoran identitas kuadrat, uji titik garis bilangan, dan mencari nilai f(x) tanpa membongkar fungsi penuh.",
    keyTakeaways: [
      "Ingat a^2 - b^2 = (a - b)(a + b) dan (a + b)^2 = a^2 + 2ab + b^2.",
      "Untuk invers f^(-1)(k), cukup selesaikan f(x) = k.",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+pengetahuan+kuantitatif+fungsi+aljabar",
    estMinutes: 25,
  },
  {
    key: "pk-geometri-dasar",
    subtest: "PK",
    title: "Sudut, Segitiga Sebangun & Lingkaran",
    summary:
      "Sifat garis sejajar, tripel Pythagoras (3-4-5, 5-12-13, 7-24-25, 8-15-17), sudut pusat vs sudut keliling, dan luas arsiran.",
    keyTakeaways: [
      "Sudut pusat = 2 x sudut keliling yang menghadap busur yang sama.",
      "Rasio luas dua bangun sebangun = kuadrat rasio sisinya.",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+pengetahuan+kuantitatif+geometri",
    estMinutes: 25,
  },
  {
    key: "pk-kecukupan-data",
    subtest: "PK",
    title: "Strategi Soal Kecukupan Data (Pernyataan 1 & 2)",
    summary:
      "Metode sistematis mengecek kecukupan Pernyataan (1) saja, (2) saja, bersama-sama, atau tidak cukup tanpa terjebak menghitung tuntas.",
    keyTakeaways: [
      "Selalu uji pernyataan (1) dan (2) secara terpisah dahulu—lupakan info (1) saat mengecek (2).",
      "Untuk soal 'Apakah x > 0?', satu nilai pasti YA atau satu nilai pasti TIDAK sama-sama berarti CUKUP.",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+kecukupan+data+pengetahuan+kuantitatif",
    estMinutes: 20,
  },

  // LBI
  {
    key: "lbi-ide-pokok",
    subtest: "LBI",
    title: "Membedah Teks Panjang: Ide Pokok & Tujuan Penulis",
    summary:
      "Teknik skimming kalimat pertama/terakhir tiap paragraf untuk memetakan alur argumen teks panjang 4–6 paragraf dengan hemat waktu.",
    keyTakeaways: [
      "Baca soal dulu sebelum baca teks agar mata langsung memburu kata kunci.",
      "Ide pokok harus mencakup keseluruhan paragraf, bukan terlalu sempit atau terlalu luas.",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+literasi+bahasa+indonesia+ide+pokok",
    estMinutes: 15,
  },
  {
    key: "lbi-inferensi-fakta",
    subtest: "LBI",
    title: "Membedakan Fakta, Opini & Simpulan Tersirat",
    summary:
      "Mendeteksi kata sifat subjektif/modalitas opini vs data terverifikasi, serta menarik inferensi akurat yang tidak melompat jauh dari bacaan.",
    keyTakeaways: [
      "Hati-hati dengan kata ekstrem di opsi ('selalu', 'pasti', 'tidak pernah') kecuali eksplisit di teks.",
      "Simpulan yang baik merangkum sebab-akibat inti teks secara proporsional.",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+literasi+bahasa+indonesia+simpulan+fakta+opini",
    estMinutes: 15,
  },
  {
    key: "lbi-data-infografis",
    subtest: "LBI",
    title: "Membaca Tabel, Grafik & Teks Sastra Kontekstual",
    summary:
      "Cek satuan sumbu grafik, tren kenaikan/penurunan persentase, serta makna simbolik atau amanat pada kutipan sastra modern.",
    keyTakeaways: [
      "Selalu periksa judul, satuan (ribu/juta/persen), dan tahun pada tabel sebelum membandingkan angka.",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+literasi+bahasa+indonesia+grafik+tabel",
    estMinutes: 15,
  },

  // LBE
  {
    key: "lbe-main-idea-tone",
    subtest: "LBE",
    title: "Main Idea, Author Attitude & Purpose of the Passage",
    summary:
      "Recognize whether the author is objective, critical, cautious, or supportive by scanning evaluative adjectives and transition markers (however, nonetheless, notably).",
    keyTakeaways: [
      "Academic passages rarely use extreme tones like 'furious' or 'sarcastic'—prefer nuanced tones like 'analytical' or 'cautiously optimistic'.",
      "Check the thesis sentence in paragraph 1 and conclusion in the final paragraph.",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+literasi+bahasa+inggris+main+idea+tone",
    estMinutes: 20,
  },
  {
    key: "lbe-inference-vocab",
    subtest: "LBE",
    title: "Contextual Vocabulary & Reading Inference",
    summary:
      "Decode unfamiliar academic words using surrounding contrast/definition clues and answer 'It can be inferred that...' without over-extrapolating.",
    keyTakeaways: [
      "Plug each vocabulary option back into the sentence to verify grammar and logical fit.",
      "A valid inference must be strongly supported by specific lines in the passage.",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+literasi+bahasa+inggris+inference+vocabulary",
    estMinutes: 20,
  },
  {
    key: "lbe-paired-threads",
    subtest: "LBE",
    title: "Multi-Author Forum Threads & Dual-Passage Synthesis",
    summary:
      "Compare viewpoints across short forum posts or two paired passages: pinpoint who agrees, who disagrees, and which post gives empirical evidence.",
    keyTakeaways: [
      "Tag each poster in your head as PRO, CON, or MIXED on first skim.",
      "Watch for specific question stems asking 'Who provides a personal anecdote vs research data?'.",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+literasi+bahasa+inggris+thread+soal",
    estMinutes: 15,
  },

  // PM
  {
    key: "pm-aritmetika-sosial",
    subtest: "PM",
    title: "Pemodelan Aritmetika Sosial, Diskon Bertingkat & Rasio",
    summary:
      "Ubah narasi panjang (harga paket, diskon bertingkat, pajak, kecepatan rata-rata, debit air) menjadi persamaan ringkas yang akurat.",
    keyTakeaways: [
      "Diskon 20% lalu 10% BUKAN 30%, melainkan 1 - (0,8 x 0,9) = 28%.",
      "Kecepatan rata-rata = Total Jarak / Total Waktu, bukan rata-rata dua kecepatan.",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+penalaran+matematika+aritmetika+sosial",
    estMinutes: 20,
  },
  {
    key: "pm-statistika-peluang",
    subtest: "PM",
    title: "Statistika Data Berkelompok, Kombinatorika & Peluang",
    summary:
      "Hitung rata-rata gabungan, median, simpangan sederhana, permutasi/kombinasi, serta peluang kejadian majemuk pada konteks kehidupan nyata.",
    keyTakeaways: [
      "Rata-rata gabungan: (n1*x1 + n2*x2) / (n1 + n2).",
      "Urutan penting => Permutasi; urutan tidak penting => Kombinasi.",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+penalaran+matematika+statistika+peluang",
    estMinutes: 25,
  },
  {
    key: "pm-barisan-geometri-konteks",
    subtest: "PM",
    title: "Barisan Aritmetika/Geometri & Optimasi Fungsi Linear",
    summary:
      "Terapkan rumus Un/Sn untuk pertumbuhan populasi, bunga majemuk, cicilan, dan nilai maksimum/minimum keuntungan pada soal cerita.",
    keyTakeaways: [
      "Tulis 3 suku pertama dari narasi agar langsung terlihat apakah beda tetap (aritmetika) atau rasio tetap (geometri).",
    ],
    youtubeUrl: "https://www.youtube.com/results?search_query=UTBK+SNBT+penalaran+matematika+barisan+deret",
    estMinutes: 20,
  },
];

export const CURATED_QUESTIONS: UtbkQuestion[] = [
  // PU (3)
  {
    id: "q-pu-1",
    subtest: "PU",
    prompt:
      "Semua peserta yang lolos seleksi tahap akhir mengikuti karantina daring. Sebagian siswa SMA Nusantara tidak mengikuti karantina daring. Kesimpulan yang paling tepat adalah...",
    options: [
      "Semua siswa SMA Nusantara tidak lolos seleksi tahap akhir.",
      "Sebagian siswa SMA Nusantara tidak lolos seleksi tahap akhir.",
      "Sebagian peserta seleksi tahap akhir adalah siswa SMA Nusantara.",
      "Semua yang mengikuti karantina daring adalah siswa SMA Nusantara.",
      "Tidak ada siswa SMA Nusantara yang lolos seleksi tahap akhir.",
    ],
    correctIndex: 1,
    explanation:
      "Kontraposisi premis 1: Jika tidak mengikuti karantina daring, maka tidak lolos seleksi tahap akhir. Karena sebagian siswa SMA Nusantara tidak mengikuti karantina daring, maka sebagian siswa SMA Nusantara tidak lolos seleksi tahap akhir.",
  },
  {
    id: "q-pu-2",
    subtest: "PU",
    prompt: "Tentukan bilangan selanjutnya pada barisan: 4, 7, 13, 25, 49, ...",
    options: ["73", "85", "95", "97", "99"],
    correctIndex: 3,
    explanation:
      "Pola selisih: +3, +6, +12, +24 (masing-masing dikali 2). Selisih berikutnya adalah +48, sehingga 49 + 48 = 97. (Atau rumus 2n - 1: 2(49) - 1 = 97.)",
  },
  {
    id: "q-pu-3",
    subtest: "PU",
    prompt:
      "Peneliti menyatakan bahwa tidur kurang dari 6 jam per malam menurunkan daya ingat jangka pendek pelajar. Pernyataan manakah yang paling MEMPERKUAT argumen tersebut?",
    options: [
      "Sebagian pelajar tetap meraih nilai tinggi meski gemar belajar malam.",
      "Kafein membantu pelajar tetap terjaga saat membaca buku tebal.",
      "Hasil uji lab menunjukkan kelompok pelajar yang tidur 5 jam mengalami penurunan skor memori 32% dibanding kelompok tidur 8 jam.",
      "Harga kasur ergonomis meningkat selama dua tahun terakhir.",
      "Pelajar di kota besar rata-rata berangkat sekolah lebih pagi.",
    ],
    correctIndex: 2,
    explanation:
      "Data uji terkontrol yang membandingkan langsung kelompok tidur 5 jam vs 8 jam dan menunjukkan penurunan skor memori 32% secara langsung memperkuat klaim sebab-akibat peneliti.",
  },

  // PPU (3)
  {
    id: "q-ppu-1",
    subtest: "PPU",
    prompt:
      "Dalam kalimat 'Kebijakan transportasi terpadu itu menjadi katalis pertumbuhan ekonomi pinggiran kota', kata 'katalis' bermakna paling dekat dengan...",
    options: ["penghambat", "pemicu percepatan", "pengganti", "pembatas", "pengawas"],
    correctIndex: 1,
    explanation:
      "Secara kontekstual dan KBBI, 'katalis' berarti sesuatu atau seseorang yang menyebabkan terjadinya perubahan atau mempercepat suatu proses (pemicu percepatan).",
  },
  {
    id: "q-ppu-2",
    subtest: "PPU",
    prompt:
      "Kalimat manakah yang memiliki pola dasar S - P - O - K yang sama dengan 'Raka menyusun jadwal belajar sebelum tidur'?",
    options: [
      "Di perpustakaan itu terdapat ribuan koleksi langka.",
      "Nadia membaca ringkasan materi di ruang tamu.",
      "Hujan deras turun sejak sore tadi.",
      "Ayah menjadi pembicara pada seminar nasional.",
      "Buku catatan itu sangat rapi dan lengkap.",
    ],
    correctIndex: 1,
    explanation:
      "'Nadia' (S) + 'membaca' (P) + 'ringkasan materi' (O) + 'di ruang tamu' (K) persis berpola S-P-O-K.",
  },
  {
    id: "q-ppu-3",
    subtest: "PPU",
    prompt:
      "Paragraf 1 memaparkan lonjakan sampah plastik di pesisir, sedangkan Paragraf 2 menguraikan program bank sampah komunitas untuk menanganinya. Hubungan kedua paragraf adalah...",
    options: [
      "pertentangan gagasan",
      "perbandingan dua wilayah",
      "masalah dan solusi",
      "contoh dan rincian",
      "definisi dan klasifikasi",
    ],
    correctIndex: 2,
    explanation:
      "Paragraf 1 memaparkan permasalahan (lonjakan sampah plastik) dan Paragraf 2 menyajikan upaya penyelesaiannya (program bank sampah), sehingga relasinya adalah masalah dan solusi.",
  },

  // PBM (3)
  {
    id: "q-pbm-1",
    subtest: "PBM",
    prompt: "Penulisan seluruh kata baku sesuai EYD V terdapat pada pilihan...",
    options: [
      "resiko, praktek, analisa",
      "risiko, praktik, analisis",
      "risiko, praktek, analisis",
      "resiko, praktik, analisa",
      "risiko, praktik, analisa",
    ],
    correctIndex: 1,
    explanation:
      "Bentuk baku menurut KBBI & EYD V adalah 'risiko' (bukan resiko), 'praktik' (bukan praktek), dan 'analisis' (bukan analisa).",
  },
  {
    id: "q-pbm-2",
    subtest: "PBM",
    prompt: "Penggunaan tanda koma yang TEPAT sesuai EYD V adalah...",
    options: [
      "Karena hujan deras jalanan menjadi licin.",
      "Ia tetap berlatih soal, meskipun sudah larut malam.",
      "Oleh karena itu, kita perlu menyusun jadwal belajar yang realistis.",
      "Saya ingin membeli buku, pensil dan penghapus.",
      "Peserta yang terlambat, tidak diperkenankan masuk.",
    ],
    correctIndex: 2,
    explanation:
      "Ungkapan penghubung antarkalimat 'Oleh karena itu,' wajib diikuti tanda koma. Opsi A kurang koma setelah anak kalimat di awal; opsi B salah koma sebelum 'meskipun'; opsi D kurang koma sebelum 'dan'; opsi E memisahkan subjek dan predikat dengan koma.",
  },
  {
    id: "q-pbm-3",
    subtest: "PBM",
    prompt: "Manakah kalimat berikut yang paling EFEKTIF?",
    options: [
      "Bagi semua siswa kelas 12 diwajibkan mengikuti simulasi CBT.",
      "Agar supaya nilai meningkat, latihan harus dilakukan secara rutin.",
      "Para hadirin sekalian dimohon berdiri sejenak.",
      "Siswa kelas 12 wajib mengikuti simulasi CBT besok pagi.",
      "Dalam rapat tersebut membahas jadwal tryout bulanan.",
    ],
    correctIndex: 3,
    explanation:
      "Opsi D memiliki subjek ('Siswa kelas 12') dan predikat ('wajib mengikuti') yang jelas serta bebas pleonasme. Opsi A & E kehilangan subjek karena preposisi di awal; B & C pleonastis.",
  },

  // PK (3)
  {
    id: "q-pk-1",
    subtest: "PK",
    prompt: "Jika f(2x - 1) = 6x + 5, maka nilai dari f(5) adalah...",
    options: ["17", "21", "23", "25", "35"],
    correctIndex: 2,
    explanation:
      "Setarakan 2x - 1 = 5 => 2x = 6 => x = 3. Substitusi x = 3 ke 6x + 5 menghasilkan 6(3) + 5 = 23.",
  },
  {
    id: "q-pk-2",
    subtest: "PK",
    prompt:
      "Sebuah segitiga siku-siku memiliki panjang sisi siku-siku 6 cm dan 8 cm. Panjang garis tinggi yang ditarik dari sudut siku-siku ke sisi miring adalah...",
    options: ["3,6 cm", "4,2 cm", "4,8 cm", "5,0 cm", "5,4 cm"],
    correctIndex: 2,
    explanation:
      "Sisi miring = sqrt(6^2 + 8^2) = 10 cm. Menggunakan kesamaan luas: (1/2)*6*8 = (1/2)*10*t => 48 = 10t => t = 4,8 cm.",
  },
  {
    id: "q-pk-3",
    subtest: "PK",
    prompt: "Jika x + y = 10 dan xy = 21, maka nilai dari x^2 + y^2 adalah...",
    options: ["42", "58", "68", "79", "100"],
    correctIndex: 1,
    explanation:
      "Gunakan identitas x^2 + y^2 = (x + y)^2 - 2xy = 10^2 - 2(21) = 100 - 42 = 58.",
  },

  // LBI (3)
  {
    id: "q-lbi-1",
    subtest: "LBI",
    prompt:
      "Teks: 'Energi surya atap rumah tangga menurunkan tagihan listrik rata-rata 25%, namun biaya pemasangan awal masih menjadi kendala utama keluarga berpenghasilan menengah.' Simpulan yang tepat adalah...",
    options: [
      "Energi surya tidak efektif menghemat listrik rumah tangga.",
      "Semua keluarga Indonesia sudah memasang panel surya.",
      "Meski hemat biaya operasional, adopsi energi surya masih terkendala modal awal.",
      "Tagihan listrik selalu naik 25% setiap tahun.",
      "Panel surya hanya cocok digunakan di gedung perkantoran.",
    ],
    correctIndex: 2,
    explanation:
      "Teks menyebutkan dua hal berimbang: manfaat penghematan 25% dan hambatan biaya pemasangan awal. Opsi C merangkum keduanya secara akurat.",
  },
  {
    id: "q-lbi-2",
    subtest: "LBI",
    prompt:
      "Manakah pernyataan berikut yang merupakan FAKTA, bukan opini?",
    options: [
      "Metode belajar Pomodoro adalah cara paling menyenangkan bagi semua pelajar.",
      "Perpustakaan kota seharusnya buka hingga tengah malam setiap hari.",
      "Berdasarkan laporan BPS 2025, jumlah kunjungan perpustakaan daerah naik 14%.",
      "Soal penalaran matematika terasa jauh lebih sulit daripada literasi.",
      "Lingkungan belajar yang hangat pasti membuat siswa lebih bahagia.",
    ],
    correctIndex: 2,
    explanation:
      "Opsi C memuat data terukur yang bersumber dari laporan resmi (BPS 2025, naik 14%), sedangkan opsi lain berisi penilaian subjektif ('paling menyenangkan', 'seharusnya', 'terasa lebih sulit', 'pasti').",
  },
  {
    id: "q-lbi-3",
    subtest: "LBI",
    prompt:
      "Dalam grafik jumlah pendaftar SNBT, Tahun 2023 tercatat 800 ribu peserta dan Tahun 2024 tercatat 880 ribu peserta. Persentase kenaikan pendaftar adalah...",
    options: ["8%", "10%", "11%", "12%", "15%"],
    correctIndex: 1,
    explanation:
      "Kenaikan = (880 - 800) / 800 x 100% = 80 / 800 x 100% = 10%.",
  },

  // LBE (3)
  {
    id: "q-lbe-1",
    subtest: "LBE",
    prompt:
      "Passage: 'While micro-breaks of five minutes refresh working memory, checking social media feeds during those pauses often leaves students more fatigued than before.' What is the main point?",
    options: [
      "Students should never take breaks while studying.",
      "Short breaks help memory, but scrolling social media undermines that recovery.",
      "Social media improves working memory during exams.",
      "Five-minute breaks are too long for effective studying.",
      "Working memory cannot be refreshed once fatigued.",
    ],
    correctIndex: 1,
    explanation:
      "The sentence contrasts the benefit of 5-minute micro-breaks with the fatigue caused by checking social media during those breaks.",
  },
  {
    id: "q-lbe-2",
    subtest: "LBE",
    prompt:
      "In the sentence 'The researchers found a negligible difference between the two study schedules', the word 'negligible' is closest in meaning to...",
    options: ["substantial", "insignificant", "alarming", "permanent", "controversial"],
    correctIndex: 1,
    explanation:
      "'Negligible' means so small or unimportant as to be not worth considering — closest to 'insignificant'.",
  },
  {
    id: "q-lbe-3",
    subtest: "LBE",
    prompt:
      "Passage: 'Although early trials look promising, larger multi-school studies are still needed before districts adopt the new curriculum.' The author's tone is best described as...",
    options: ["hostile", "cautiously optimistic", "indifferent", "humorous", "dismissive"],
    correctIndex: 1,
    explanation:
      "Acknowledging promising early trials while calling for larger verification studies reflects a balanced, 'cautiously optimistic' tone.",
  },

  // PM (3)
  {
    id: "q-pm-1",
    subtest: "PM",
    prompt:
      "Sebuah buku persiapan UTBK seharga Rp200.000 mendapat diskon 20%, lalu didiskon lagi 10% saat promo akhir pekan. Harga akhir buku tersebut adalah...",
    options: ["Rp140.000", "Rp144.000", "Rp148.000", "Rp150.000", "Rp156.000"],
    correctIndex: 1,
    explanation:
      "Setelah diskon 20%: Rp200.000 x 0,8 = Rp160.000. Setelah diskon tambahan 10%: Rp160.000 x 0,9 = Rp144.000.",
  },
  {
    id: "q-pm-2",
    subtest: "PM",
    prompt:
      "Rata-rata nilai tryout 4 siswa adalah 75. Setelah 1 siswa baru bergabung, rata-rata nilai kelima siswa menjadi 78. Nilai siswa baru tersebut adalah...",
    options: ["82", "85", "88", "90", "92"],
    correctIndex: 3,
    explanation:
      "Total awal = 4 x 75 = 300. Total baru = 5 x 78 = 390. Maka nilai siswa baru = 390 - 300 = 90.",
  },
  {
    id: "q-pm-3",
    subtest: "PM",
    prompt:
      "Dari 6 topik Penalaran Matematika, seorang siswa ingin memilih 2 topik berbeda untuk dipelajari malam ini tanpa memperhatikan urutan. Banyak cara memilih adalah...",
    options: ["12", "15", "18", "30", "36"],
    correctIndex: 1,
    explanation:
      "Urutan tidak diperhatikan sehingga memakai kombinasi C(6, 2) = (6 x 5) / (2 x 1) = 15 cara.",
  },
];

export function computeUtbkScore(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((Math.max(0, correct) / total) * 1000);
}
