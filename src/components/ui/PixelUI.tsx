"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { playSfx } from "@/lib/sfx";

/* ============================================================================
 * 1. PIXEL BUTTON
 * ========================================================================== */
type ButtonVariant = "primary" | "secondary" | "moss" | "danger" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

export interface PixelButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-[#D97724] text-[#FFFDF9] hover:bg-[#e5832d]",
  secondary: "bg-[#FAF3E6] text-[#2D1B10] hover:bg-[#FFFDF9] rpg-subcard",
  moss: "bg-[#3A7D44] text-[#FFFDF9] hover:bg-[#468f51]",
  danger: "bg-[#c84b31] text-[#FFFDF9] hover:bg-[#d6573c]",
  ghost:
    "bg-transparent text-current border-transparent shadow-none hover:bg-[#eedbb7]/40",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[40px] sm:min-h-[34px] px-3 py-2 sm:px-2.5 sm:py-1.5 text-xs",
  md: "min-h-[44px] sm:min-h-[40px] px-4 py-2 text-xs sm:text-sm",
  lg: "min-h-[48px] px-5 py-2.5 text-sm sm:text-base",
};

export function PixelButton({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  onClick,
  children,
  ...props
}: PixelButtonProps) {
  const isGhost = variant === "ghost";
  return (
    <button
      disabled={disabled || loading}
      onClick={(e) => {
        playSfx("click");
        onClick?.(e);
      }}
      className={[
        isGhost ? "rounded-none border-2 font-semibold transition-colors" : "pixel-btn font-bold",
        "inline-flex items-center justify-center gap-2 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d97724] disabled:opacity-55 disabled:cursor-not-allowed",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      ].join(" ")}
      {...props}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="inline-block h-3 w-3 animate-spin border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
}

/* ============================================================================
 * 2. PIXEL CARD
 * ========================================================================== */
export interface PixelCardProps {
  title?: string;
  subtitle?: string;
  badge?: React.ReactNode;
  variant?: "light" | "dark";
  className?: string;
  children: React.ReactNode;
}

export function PixelCard({
  title,
  subtitle,
  badge,
  variant = "light",
  className = "",
  children,
}: PixelCardProps) {
  const boxClass = variant === "dark" ? "pixel-box-dark" : "pixel-box";
  return (
    <section className={`${boxClass} min-w-0 p-3 sm:p-5 space-y-4 ${className}`}>
      {(title || badge) && (
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#5C4033]/15 pb-3.5">
          <div className="min-w-0 flex-1 space-y-1">
            {title && (
              <h2 className="font-pixel text-[11px] sm:text-xs leading-relaxed break-words">
                {title}
              </h2>
            )}
            {subtitle && (
              <p
                className={`text-xs leading-relaxed ${
                  variant === "dark" ? "text-[#f3dfb9]/85" : "text-[var(--ink-muted)]"
                }`}
              >
                {subtitle}
              </p>
            )}
          </div>
          {badge && <div className="w-full sm:w-auto sm:shrink-0">{badge}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

/* ============================================================================
 * 3. PIXEL BADGE & PROGRESS BAR
 * ========================================================================== */
export function PixelBadge({
  tone = "amber",
  children,
}: {
  tone?: "amber" | "moss" | "berry" | "wood" | "sky";
  children: React.ReactNode;
}) {
  const tones = {
    amber: "bg-[#f8e4be] text-[#4a2e16] border-[#c49a5c]/70",
    moss: "bg-[#dcefdc] text-[#1e4624] border-[#5f9667]/60",
    berry: "bg-[#fad8d0] text-[#6b2011] border-[#c46b57]/60",
    wood: "bg-[#ede0cc] text-[#3b2314] border-[#967354]/55",
    sky: "bg-[#d9ebf5] text-[#1a3e54] border-[#5f92b0]/60",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 border px-1.5 py-0.5 font-pixel text-[8px] leading-tight ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function PixelProgressBar({
  value,
  max,
  label,
  tone = "moss",
}: {
  value: number;
  max: number;
  label?: string;
  tone?: "moss" | "amber" | "sky";
}) {
  const safeMax = Math.max(1, max);
  const pct = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));
  const fillColors = {
    moss: "bg-[#4e8b57]",
    amber: "bg-[#d97724]",
    sky: "bg-[#4a7c9b]",
  };
  return (
    <div className="w-full">
      {label && (
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold text-[#5c3a21]">
          <span className="truncate">{label}</span>
          <span className="shrink-0 tabular-nums font-bold">
            {value} / {safeMax}
          </span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        className="h-3 w-full border border-[#3b2314]/70 bg-[#ead7b5]/80 p-0.5"
      >
        <div
          className={`h-full transition-all duration-300 ${fillColors[tone]}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. PIXEL MODAL
 * ========================================================================== */
export interface PixelModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function PixelModal({
  open,
  onClose,
  title,
  children,
  footer,
}: PixelModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#1e1008]/65 p-3 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="pixel-box my-auto w-full max-w-md p-3.5 sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2 border-b-2 border-[#d9c196] pb-2.5">
          <h3 className="font-pixel text-[11px] sm:text-xs text-[var(--ink-primary)]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] items-center justify-center border-2 border-[#3b2314] bg-[#fdf3dc] px-2 font-pixel text-[10px] text-[#2a1810] hover:bg-[#f6d089] cursor-pointer"
          >
            X
          </button>
        </div>
        <div className="text-xs sm:text-sm text-[var(--ink-primary)]">{children}</div>
        {footer && (
          <div className="mt-4 flex flex-wrap justify-end gap-2 border-t-2 border-[#d9c196] pt-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. PIXEL TOAST NOTIFICATIONS
 * ========================================================================== */
export type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  pushToast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, tone: ToastTone = "info") => {
      if (tone === "success") playSfx("success");
      else if (tone === "error") playSfx("error");
      const id = nextId.current++;
      setToasts((prev) => [...prev, { id, message, tone }]);
      window.setTimeout(() => dismiss(id), 4200);
    },
    [dismiss]
  );

  const toneStyles: Record<ToastTone, string> = {
    success: "bg-[#e7f6e9] border-[#2d6336] text-[#173a1d]",
    error: "bg-[#fde8e3] border-[#9e341e] text-[#5e1b0d]",
    info: "bg-[#fff9eb] border-[#3b2314] text-[#2a1810]",
  };

  const tonePrefixes: Record<ToastTone, string> = {
    success: "[OK]",
    error: "[!]",
    info: "[*]",
  };

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-3 right-3 left-3 sm:left-auto z-50 flex sm:max-w-sm flex-col gap-2 pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rpg-appear pointer-events-auto flex items-start justify-between gap-2.5 border-2 px-3 py-2.5 shadow-[0_3px_0_0_#3b2314] ${toneStyles[t.tone]}`}
          >
            <p className="min-w-0 flex-1 text-xs sm:text-sm font-semibold break-words">
              <span className="mr-1.5 inline-block border border-current px-1 py-0.5 font-pixel text-[9px]">
                {tonePrefixes[t.tone]}
              </span>
              {t.message}
            </p>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Tutup notifikasi"
              className="shrink-0 font-pixel text-[10px] opacity-75 hover:opacity-100 cursor-pointer"
            >
              X
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
