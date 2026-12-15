"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  Clock,
  ExternalLink,
  Layers,
  PlayCircle,
  PlusCircle,
  Trash2,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  UTBK_2026_META,
  UTBK_2026_SUBMATERI,
  UTBK_CLUSTERS,
  UTBK_SUBTESTS,
  type ClusterCode,
  type ErrorCategory,
  type SubtestCode,
} from "@/data/utbk2026Data";
import {
  computeProgressPct,
  useUtbkTrackerStore,
} from "@/lib/useUtbkTrackerStore";
import {
  PixelBadge,
  PixelButton,
  PixelCard,
  PixelProgressBar,
  useToast,
} from "./ui/PixelUI";

export function AnalitikClient({
  userId,
  profileTargetDate = null,
}: {
  userId: string;
  profileTargetDate?: string | null;
}) {
  const { pushToast } = useToast();
  const { state, hydrated, analytics, addTryoutLog, deleteTryoutLog } =
    useUtbkTrackerStore(userId, profileTargetDate);
  const [routeViews, setRouteViews] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(
        `capytracker_route_views_v1:${userId || "guest"}`
      );
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, number>;
        if (parsed && typeof parsed === "object") setRouteViews(parsed);
      }
    } catch {
      // Ignore malformed storage
    }
  }, [userId]);

  const studyEfficiency = useMemo(() => {
    const totalQuestions = state.tryoutLogs.reduce((acc, l) => acc + l.total, 0);
    const totalCorrect = state.tryoutLogs.reduce((acc, l) => acc + l.benar, 0);
    const totalMins = state.tryoutLogs.reduce((acc, l) => acc + l.waktuMenit, 0);
    const avgAccuracy =
      totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
    const minsPerQuestion =
      totalQuestions > 0 ? Number((totalMins / totalQuestions).toFixed(2)) : 0;
    const materialViews =
      (routeViews["/materials"] ?? 0) +
      (routeViews["/study-map"] ?? 0) +
      (routeViews["/question-bank"] ?? 0);
    return {
      totalQuestions,
      avgAccuracy,
      minsPerQuestion,
      materialViews,
    };
  }, [state.tryoutLogs, routeViews]);

  // Logger Form State
  const [tanggal, setTanggal] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [subtes, setSubtes] = useState<SubtestCode>("PU");
  const [benar, setBenar] = useState<number>(22);
  const [total, setTotal] = useState<number>(30);
  const [waktuMenit, setWaktuMenit] = useState<number>(30);
  const [kategoriSalah, setKategoriSalah] = useState<ErrorCategory>("Konsep");

  // Chart Filter
  const [chartFilter, setChartFilter] = useState<"ALL" | SubtestCode>("ALL");

  function handleSelectSubtes(nextCode: SubtestCode) {
    setSubtes(nextCode);
    const spec = UTBK_SUBTESTS.find((s) => s.code === nextCode);
    if (spec) {
      setTotal(spec.questionCount);
      setWaktuMenit(spec.durationMinutes);
      setBenar((prev) => Math.min(prev, spec.questionCount));
    }
  }

  function handleSubmitLog(e: React.FormEvent) {
    e.preventDefault();
    const safeTotal = Math.max(1, Number(total) || 1);
    const safeBenar = Math.min(safeTotal, Math.max(0, Number(benar) || 0));
    const safeWaktu = Math.max(1, Number(waktuMenit) || 1);

    addTryoutLog({
      tanggal,
      subtes,
      benar: safeBenar,
      total: safeTotal,
      waktuMenit: safeWaktu,
      kategoriSalah,
    });

    const pct = Math.round((safeBenar / safeTotal) * 100);
    pushToast(
      `Catatan tryout ${subtes} tersimpan! Skor: ${safeBenar}/${safeTotal} (${pct}%).`,
      "success"
    );
  }

  const subtestMastery = useMemo(() => {
    return Object.fromEntries(
      UTBK_SUBTESTS.map((spec) => {
        const items = UTBK_2026_SUBMATERI.filter((i) =>
          spec.sections.includes(i.section)
        );
        return [
          spec.code,
          computeProgressPct(items, state.progress, state.weightedMode),
        ];
      })
    ) as Record<SubtestCode, ReturnType<typeof computeProgressPct>>;
  }, [state.progress, state.weightedMode]);

  const filteredLogs = useMemo(() => {
    const base =
      chartFilter === "ALL"
        ? state.tryoutLogs
        : state.tryoutLogs.filter((l) => l.subtes === chartFilter);
    return [...base].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  }, [state.tryoutLogs, chartFilter]);

  const chartData = useMemo(() => {
    return filteredLogs.map((log, idx) => ({
      indexLabel: `#${idx + 1} ${log.subtes} (${log.tanggal.slice(5)})`,
      tanggal: log.tanggal,
      subtes: log.subtes,
      AkurasiPersen: log.skorPersen,
      SkorUTBK: log.skorUtbk,
      kategoriSalah: log.kategoriSalah,
    }));
  }, [filteredLogs]);

  const errorCounts = useMemo(() => {
    const counts: Record<ErrorCategory, number> = {
      Konsep: 0,
      Hitung: 0,
      Waktu: 0,
    };
    for (const l of state.tryoutLogs) {
      counts[l.kategoriSalah] = (counts[l.kategoriSalah] ?? 0) + 1;
    }
    return counts;
  }, [state.tryoutLogs]);

  return (
    <div className="min-w-0 space-y-5">
      {/* 0. USER STUDY ANALYTICS: PROGRESS, ACCURACY, EFFICIENCY & MATERIAL VIEWS */}
      <PixelCard
        title="RINGKASAN ANALITIK & EFISIENSI BELAJAR"
        subtitle="Progres kurikulum, akurasi soal, kecepatan rata-rata, dan frekuensi akses ruang belajar."
        badge={<PixelBadge tone="moss">{analytics.totalStats.pct}% KURIKULUM</PixelBadge>}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          <div className="rpg-subcard border border-[#5C4033]/50 bg-[#FAF3E6] p-3">
            <p className="font-pixel text-[9px] text-[#3A7D44]">AKURASI RATA-RATA</p>
            <p className="mt-1 font-retro text-3xl font-bold leading-none">
              {studyEfficiency.totalQuestions > 0 ? `${studyEfficiency.avgAccuracy}%` : "-"}
            </p>
            <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
              {studyEfficiency.totalQuestions > 0
                ? `Dari ${studyEfficiency.totalQuestions} soal tryout tercatat`
                : "Catat minimal 1 tryout untuk hitung akurasi"}
            </p>
          </div>

          <div className="rpg-subcard border border-[#5C4033]/50 bg-[#FAF3E6] p-3">
            <p className="font-pixel text-[9px] text-[#D97724]">EFISIENSI KECEPATAN</p>
            <p className="mt-1 font-retro text-3xl font-bold leading-none">
              {studyEfficiency.totalQuestions > 0
                ? `${studyEfficiency.minsPerQuestion} m/soal`
                : "-"}
            </p>
            <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
              Target ideal UTBK: ~1,2 menit/soal
            </p>
          </div>

          <div className="rpg-subcard border border-[#5C4033]/50 bg-[#FAF3E6] p-3">
            <p className="font-pixel text-[9px] text-[#4A7C9B]">FREKUENSI AKSES MATERI</p>
            <p className="mt-1 font-retro text-3xl font-bold leading-none">
              {studyEfficiency.materialViews}x
            </p>
            <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
              Total kunjungan Peta Belajar, Bank Materi &amp; Bank Soal
            </p>
          </div>
        </div>
      </PixelCard>

      {/* 1. PEMETAAN 7 SUBTES (2 GROUPED CARDS: TPS vs LBM) */}
      <PixelCard
        title="PEMETAAN 7 SUBTES UTBK-SNBT 2027 (TPS vs LITERASI)"
        subtitle={`Total ${UTBK_2026_META.totalQuestions} Soal • ${UTBK_2026_META.totalMinutes} Menit | Format: ${UTBK_2026_META.formats.join(" • ")}`}
        badge={<PixelBadge tone="amber">2 KELOMPOK • 7 SUBTES</PixelBadge>}
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {(["TPS", "LBM"] as ClusterCode[]).map((clusterKey) => {
            const clusterSpec = UTBK_CLUSTERS[clusterKey];
            const subtests = UTBK_SUBTESTS.filter(
              (s) => s.cluster === clusterKey
            );

            return (
              <section
                key={clusterKey}
                className="rpg-subcard border-2 border-[#3B2314] bg-[#FAF3E6] p-4 shadow-[0_4px_0_#3B2314] space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-[#3B2314]/25 pb-2.5">
                  <div>
                    <span className="inline-flex items-center gap-1.5 font-pixel text-[10px] text-[#D97724]">
                      <Layers className="h-3.5 w-3.5" />
                      <span>
                        {clusterSpec.name} — {clusterSpec.fullName}
                      </span>
                    </span>
                    <p className="mt-1 text-xs font-bold">
                      {clusterSpec.totalQuestions} Soal •{" "}
                      {clusterSpec.totalMinutes} Menit
                    </p>
                  </div>
                  <PixelBadge tone={clusterKey === "TPS" ? "amber" : "moss"}>
                    {subtests.length} SUBTES
                  </PixelBadge>
                </div>

                <div className="space-y-3">
                  {subtests.map((st, idx) => {
                    const mastery = subtestMastery[st.code];
                    const globalNumber =
                      clusterKey === "TPS" ? idx + 1 : idx + 5;
                    return (
                      <article
                        key={st.code}
                        className="rpg-surface border-2 border-[#3B2314] bg-[#FFFDF9] p-3 shadow-[0_2px_0_#3B2314]"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="border border-[#3B2314] bg-[#2D1B10] px-1.5 py-0.5 font-pixel text-[9px] text-[#E9A825]">
                                {globalNumber}. {st.code}
                              </span>
                              <h3 className="text-xs sm:text-sm font-bold">
                                {st.name}
                              </h3>
                            </div>
                            <p className="mt-1 text-xs text-[#6e4e37]">
                              <strong>{st.questionCount} soal</strong> •{" "}
                              <strong>{st.durationMinutes} menit</strong> •
                              Bagian {st.sections.join(", ")}
                            </p>
                            {st.breakdown && (
                              <p className="mt-0.5 text-[11px] font-semibold text-[#D97724]">
                                Rincian: {st.breakdown}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {st.sections.map((sec) => (
                              <Link
                                key={`${st.code}-${sec}`}
                                href={`/materials?section=${sec}`}
                                className="whitespace-nowrap shrink-0 border border-[#5C4033]/50 bg-[#FAF3E6] rpg-subcard px-2 py-0.5 font-pixel text-[8px] hover:bg-[#E9A825]"
                              >
                                Bagian {sec}
                              </Link>
                            ))}
                          </div>
                        </div>

                        <div className="mt-2.5">
                          <PixelProgressBar
                            value={mastery.completed}
                            max={mastery.total}
                            label={`Penguasaan Materi Bagian ${st.sections.join(",")}: ${mastery.pct}%`}
                            tone={mastery.pct >= 75 ? "moss" : "amber"}
                          />
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#3B2314]/15 pt-2">
                          <span className="text-[11px] font-semibold text-[#6e4e37]">
                            Kanal: {st.channel}
                          </span>
                          <a
                            href={st.mainPlaylistUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="pixel-btn inline-flex items-center gap-1.5 bg-[#3A7D44] px-2.5 py-1 text-[11px] font-bold text-[#FFFDF9]"
                          >
                            <PlayCircle className="h-3.5 w-3.5" />
                            <span>Playlist Utama</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </PixelCard>

      {/* 2. TRYOUT SCORE LOGGER + RECHARTS LINE CHART */}
      <PixelCard
        title="PENCATAT SKOR TRYOUT & EVALUASI KESALAHAN"
        subtitle="Catat hasil latihan per subtes (Tanggal, Subtes, Benar, Total, Waktu, Kategori Salah) dan pantau tren skor."
        badge={
          <PixelBadge tone="moss">
            {state.tryoutLogs.length} CATATAN TRYOUT
          </PixelBadge>
        }
      >
        {/* Logger Form */}
        <form
          onSubmit={handleSubmitLog}
          className="rpg-subcard border border-[#5C4033]/50 bg-[#FAF3E6] p-4 space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label
                htmlFor="log-tanggal"
                className="mb-1 block text-xs font-bold"
              >
                Tanggal
              </label>
              <input
                id="log-tanggal"
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                required
                className="pixel-input w-full px-2.5 py-1.5 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="log-subtes"
                className="mb-1 block text-xs font-bold"
              >
                Subtes
              </label>
              <select
                id="log-subtes"
                value={subtes}
                onChange={(e) =>
                  handleSelectSubtes(e.target.value as SubtestCode)
                }
                className="pixel-input w-full px-2.5 py-1.5 text-xs font-bold cursor-pointer"
              >
                {UTBK_SUBTESTS.map((st) => (
                  <option key={st.code} value={st.code}>
                    {st.code} ({st.questionCount} soal)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="log-benar"
                className="mb-1 block text-xs font-bold"
              >
                Benar
              </label>
              <input
                id="log-benar"
                type="number"
                min={0}
                max={total}
                value={benar}
                onChange={(e) => setBenar(Number(e.target.value))}
                required
                className="pixel-input w-full px-2.5 py-1.5 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="log-total"
                className="mb-1 block text-xs font-bold"
              >
                Total Soal
              </label>
              <input
                id="log-total"
                type="number"
                min={1}
                max={200}
                value={total}
                onChange={(e) => setTotal(Math.max(1, Number(e.target.value)))}
                required
                className="pixel-input w-full px-2.5 py-1.5 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="log-waktu"
                className="mb-1 block text-xs font-bold"
              >
                Waktu (Menit)
              </label>
              <input
                id="log-waktu"
                type="number"
                step="0.5"
                min={1}
                max={240}
                value={waktuMenit}
                onChange={(e) => setWaktuMenit(Number(e.target.value))}
                required
                className="pixel-input w-full px-2.5 py-1.5 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="log-salah"
                className="mb-1 block text-xs font-bold"
              >
                Kategori Salah Dominan
              </label>
              <select
                id="log-salah"
                value={kategoriSalah}
                onChange={(e) =>
                  setKategoriSalah(e.target.value as ErrorCategory)
                }
                className="pixel-input w-full px-2.5 py-1.5 text-xs font-bold cursor-pointer"
              >
                <option value="Konsep">Salah Konsep</option>
                <option value="Hitung">Salah Hitung / Teliti</option>
                <option value="Waktu">Kehabisan Waktu</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-bold text-[#6e4e37]">
                <AlertTriangle className="h-3.5 w-3.5 text-[#D97724]" />
                <span>Rekap Kategori Salah:</span>
              </span>
              <PixelBadge tone="berry">Konsep: {errorCounts.Konsep}</PixelBadge>
              <PixelBadge tone="amber">Hitung: {errorCounts.Hitung}</PixelBadge>
              <PixelBadge tone="sky">Waktu: {errorCounts.Waktu}</PixelBadge>
            </div>

            <PixelButton type="submit" variant="moss" size="sm">
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Simpan Catatan Tryout</span>
            </PixelButton>
          </div>
        </form>

        {/* Filter & Recharts Line Chart */}
        <div className="mt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#3A7D44]" />
              <h3 className="font-pixel text-[10px]">
                GRAFIK PERKEMBANGAN SKOR TRYOUT (RECHARTS)
              </h3>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setChartFilter("ALL")}
                className={`border-2 border-[#3B2314] px-2.5 py-1 font-pixel text-[8px] cursor-pointer ${
                  chartFilter === "ALL"
                    ? "bg-[#2D1B10] text-[#E9A825]"
                    : "bg-[#FAF3E6] text-[#2D1B10] rpg-subcard"
                }`}
              >
                SEMUA
              </button>
              {UTBK_SUBTESTS.map((st) => (
                <button
                  key={st.code}
                  type="button"
                  onClick={() => setChartFilter(st.code)}
                  className={`border-2 border-[#3B2314] px-2 py-1 font-pixel text-[8px] cursor-pointer ${
                    chartFilter === st.code
                      ? "bg-[#D97724] text-[#FFFDF9]"
                      : "bg-[#FAF3E6] text-[#2D1B10] rpg-subcard"
                  }`}
                >
                  {st.code}
                </button>
              ))}
            </div>
          </div>

          <div className="rpg-surface border-2 border-[#3B2314] bg-[#FFFDF9] p-4 shadow-[0_3px_0_#3B2314]">
            {!hydrated || chartData.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#6e4e37]">
                Belum ada data tryout untuk filter ini. Tambahkan hasil latihan
                atau tryout di formulir atas untuk menampilkan grafik Recharts.
              </p>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#d4be98" />
                    <XAxis
                      dataKey="indexLabel"
                      tick={{ fontSize: 11, fill: "#6e4e37" }}
                    />
                    <YAxis
                      yAxisId="left"
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: "#3A7D44" }}
                      unit="%"
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      domain={[0, 1000]}
                      tick={{ fontSize: 11, fill: "#D97724" }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFDF9",
                        border: "2px solid #3B2314",
                        color: "#2D1B10",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="AkurasiPersen"
                      name="Akurasi (%)"
                      stroke="#3A7D44"
                      strokeWidth={3}
                      dot={{ r: 4, fill: "#3A7D44", stroke: "#3B2314" }}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="SkorUTBK"
                      name="Estimasi Skor (/1000)"
                      stroke="#D97724"
                      strokeWidth={3}
                      dot={{ r: 4, fill: "#E9A825", stroke: "#3B2314" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* History Log List */}
        {filteredLogs.length > 0 && (
          <div className="mt-4 overflow-x-auto border-2 border-[#3B2314]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#2D1B10] text-[#E9A825]">
                <tr>
                  <th className="px-3 py-2 font-pixel text-[9px]">TANGGAL</th>
                  <th className="px-3 py-2 font-pixel text-[9px]">SUBTES</th>
                  <th className="px-3 py-2 font-pixel text-[9px]">BENAR/TOTAL</th>
                  <th className="px-3 py-2 font-pixel text-[9px]">SKOR</th>
                  <th className="px-3 py-2 font-pixel text-[9px]">WAKTU</th>
                  <th className="px-3 py-2 font-pixel text-[9px]">KATEGORI SALAH</th>
                  <th className="px-3 py-2 font-pixel text-[9px]">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3B2314]/20 bg-[#FFFDF9] rpg-surface">
                {[...filteredLogs].reverse().map((row) => (
                  <tr key={row.id}>
                    <td className="px-3 py-2 font-semibold">{row.tanggal}</td>
                    <td className="px-3 py-2">
                      <PixelBadge tone="amber">{row.subtes}</PixelBadge>
                    </td>
                    <td className="px-3 py-2 font-bold">
                      {row.benar} / {row.total} ({row.skorPersen}%)
                    </td>
                    <td className="px-3 py-2 font-retro text-base font-bold text-[#3A7D44]">
                      {row.skorUtbk}
                    </td>
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-[#6e4e37]" />
                        <span>{row.waktuMenit} menit</span>
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <PixelBadge
                        tone={
                          row.kategoriSalah === "Konsep"
                            ? "berry"
                            : row.kategoriSalah === "Hitung"
                              ? "amber"
                              : "sky"
                        }
                      >
                        {row.kategoriSalah}
                      </PixelBadge>
                    </td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => {
                          deleteTryoutLog(row.id);
                          pushToast("Catatan tryout dihapus.", "info");
                        }}
                        aria-label="Hapus catatan tryout"
                        className="border border-[#3B2314] bg-[#c84b31] p-1 text-[#FFFDF9] hover:brightness-110 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PixelCard>
    </div>
  );
}
