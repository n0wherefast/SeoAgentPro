"use client";

/**
 * UI primitives: the only place where card, badge, button, input and heading styles
 * are defined. Pages and feature components compose these instead of re-styling.
 */

import { useState, type ButtonHTMLAttributes, type ComponentType, type ReactNode } from "react";
import { FiAlertCircle, FiAlertTriangle, FiCheckCircle, FiChevronDown, FiInfo, FiLoader } from "react-icons/fi";
import { scoreLabel, scoreTone, toneFill, toneHex, toneSoft, toneText, type Tone } from "./tones";

export * from "./tones";

type IconType = ComponentType<{ className?: string }>;

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

// ── Layout ───────────────────────────────────────────────────────────────────

export function PageHeader({
  title,
  description,
  icon: Icon,
  actions,
}: {
  title: string;
  description?: ReactNode;
  icon?: IconType;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-accent">
            <Icon className="h-[18px] w-[18px]" />
          </span>
        )}
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">{title}</h1>
          {description && <p className="mt-1 max-w-3xl text-sm text-ink-muted">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Card({
  title,
  description,
  icon: Icon,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  description?: ReactNode;
  icon?: IconType;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  const hasHeader = title || description || actions;
  return (
    <section className={cn("rounded-xl border border-line bg-surface", className)}>
      {hasHeader && (
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex min-w-0 items-start gap-3">
            {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" />}
            <div className="min-w-0">
              {title && <h2 className="text-sm font-semibold text-ink">{title}</h2>}
              {description && <p className="mt-0.5 text-xs text-ink-muted">{description}</p>}
            </div>
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      {children !== undefined && <div className={cn("p-5", bodyClassName)}>{children}</div>}
    </section>
  );
}

/** Card whose body can be collapsed from its header. */
export function CollapsibleCard({
  title,
  description,
  icon: Icon,
  meta,
  defaultOpen = true,
  children,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  icon?: IconType;
  meta?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={cn("rounded-xl border border-line bg-surface", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn(
          "flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-raised/40",
          open ? "rounded-t-xl border-b border-line" : "rounded-xl"
        )}
      >
        <div className="flex min-w-0 items-start gap-3">
          {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" />}
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-ink">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-ink-muted">{description}</p>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {meta}
          <FiChevronDown className={cn("h-4 w-4 text-ink-subtle transition-transform", open && "rotate-180")} />
        </div>
      </button>
      {open && <div className="p-5">{children}</div>}
    </section>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-ink-subtle">{children}</p>;
}

// ── Status ───────────────────────────────────────────────────────────────────

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[11px] font-medium",
        toneSoft[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Dot({ tone = "neutral" }: { tone?: Tone }) {
  return <span className={cn("inline-block h-1.5 w-1.5 shrink-0 rounded-full", toneFill[tone])} />;
}

const ALERT_ICON: Record<Tone, IconType> = {
  neutral: FiInfo,
  accent: FiCheckCircle,
  success: FiCheckCircle,
  warning: FiAlertTriangle,
  danger: FiAlertCircle,
  info: FiInfo,
};

export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const Icon = ALERT_ICON[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex gap-3 rounded-lg border px-4 py-3 text-sm", toneSoft[tone], className)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 space-y-0.5">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className="text-ink-muted">{children}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children }: { icon?: IconType; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line px-6 py-12 text-center">
      {Icon && (
        <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface text-ink-subtle">
          <Icon className="h-5 w-5" />
        </span>
      )}
      <p className="text-sm font-medium text-ink">{title}</p>
      {children && <div className="mt-1 max-w-md text-sm text-ink-muted">{children}</div>}
    </div>
  );
}

// ── Numbers ──────────────────────────────────────────────────────────────────

export function StatTile({
  label,
  value,
  hint,
  tone = "neutral",
  icon: Icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: Tone;
  icon?: IconType;
}) {
  return (
    <div className="rounded-lg border border-line bg-raised/40 px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-ink-muted">{label}</p>
        {Icon && <Icon className="h-3.5 w-3.5 text-ink-subtle" />}
      </div>
      <p className={cn("mt-1 text-2xl font-semibold tabular-nums tracking-tight", tone === "neutral" ? "text-ink" : toneText[tone])}>
        {value}
      </p>
      {hint && <p className="mt-0.5 text-xs text-ink-subtle">{hint}</p>}
    </div>
  );
}

/** Circular 0-100 score with the shared thresholds. */
export function ScoreRing({ score, size = 96, label }: { score: number | null | undefined; size?: number; label?: string }) {
  const valid = typeof score === "number" && !Number.isNaN(score);
  const value = valid ? Math.max(0, Math.min(100, Math.round(score as number))) : 0;
  const tone = scoreTone(valid ? value : null);
  const stroke = Math.max(6, Math.round(size / 12));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={toneHex[tone]}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - value / 100)}
            className="transition-[stroke-dashoffset] duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-semibold tabular-nums text-ink" style={{ fontSize: size * 0.28 }}>
            {valid ? value : "–"}
          </span>
        </div>
      </div>
      {label !== undefined ? (
        <span className="text-xs text-ink-muted">{label}</span>
      ) : (
        <span className={cn("text-xs font-medium", toneText[tone])}>{scoreLabel(valid ? value : null)}</span>
      )}
    </div>
  );
}

/** Thin horizontal 0-100 bar. */
export function Meter({ value, tone }: { value: number | null | undefined; tone?: Tone }) {
  const v = typeof value === "number" ? Math.max(0, Math.min(100, value)) : 0;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-raised">
      <div className={cn("h-full rounded-full transition-all duration-500", toneFill[tone ?? scoreTone(value)])} style={{ width: `${v}%` }} />
    </div>
  );
}

// ── Controls ─────────────────────────────────────────────────────────────────

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-ink hover:bg-accent-strong font-semibold",
  secondary: "border border-line-strong bg-raised text-ink hover:border-ink-subtle/60 hover:bg-raised/70",
  ghost: "text-ink-muted hover:bg-raised hover:text-ink",
  danger: "border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20",
};

export function Button({
  variant = "secondary",
  size = "md",
  icon: Icon,
  loading = false,
  className,
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: "sm" | "md";
  icon?: IconType;
  loading?: boolean;
}) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm",
        BUTTON_VARIANT[variant],
        className
      )}
    >
      {loading ? <FiLoader className="h-4 w-4 animate-spin" /> : Icon ? <Icon className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}

/** Shared input look (text, url, select, textarea). */
export const inputClass =
  "w-full rounded-lg border border-line-strong bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60";

export function FieldLabel({ htmlFor, children, hint }: { htmlFor?: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline justify-between gap-2 text-xs font-medium text-ink-muted">
      <span>{children}</span>
      {hint && <span className="font-normal text-ink-subtle">{hint}</span>}
    </label>
  );
}

/** Simple segmented tabs. */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: Array<{ id: T; label: string; icon?: IconType; count?: number }>;
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div role="tablist" className="flex flex-wrap gap-1 rounded-lg border border-line bg-surface p-1">
      {tabs.map((t) => {
        const active = t.id === value;
        const Icon = t.icon;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className={cn(
              "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors",
              active ? "bg-raised text-ink shadow-sm" : "text-ink-muted hover:text-ink"
            )}
          >
            {Icon && <Icon className={cn("h-4 w-4", active ? "text-accent" : "text-ink-subtle")} />}
            {t.label}
            {typeof t.count === "number" && (
              <span className="rounded bg-canvas px-1.5 text-[11px] tabular-nums text-ink-muted">{t.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
