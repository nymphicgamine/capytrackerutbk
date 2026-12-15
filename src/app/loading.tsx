export default function GlobalRouteLoading() {
  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-5xl items-center justify-center p-4">
      <div className="pixel-box rpg-appear flex items-center gap-3 px-4 py-3">
        <span
          aria-hidden="true"
          className="inline-block h-4 w-4 animate-spin border-2 border-[#D97724] border-t-transparent"
        />
        <div className="text-xs">
          <p className="font-pixel text-[10px] text-[#D97724]">MEMBUKA HALAMAN...</p>
          <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
            Capy sedang menyiapkan ruang belajarmu.
          </p>
        </div>
      </div>
    </div>
  );
}
