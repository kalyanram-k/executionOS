import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export type CardTone = 'default' | 'focus' | 'sage' | 'pale' | 'lavender' | 'sand';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: CardTone;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const TONE_CLASSES: Record<CardTone, string> = {
  default:
    'bg-[var(--ex-surface)] border border-[var(--ex-border)] text-[var(--ex-ink)] shadow-[0_1px_2px_rgba(26,60,52,0.03)]',
  focus:
    'bg-[var(--ex-primary-focus)] border border-transparent text-[var(--ex-primary-ink)] shadow-[0_4px_14px_rgba(49,94,81,0.10)]',
  sage: 'bg-[var(--ex-sage)] border border-[var(--ex-border)] text-[var(--ex-ink)]',
  pale: 'bg-[var(--ex-pale)] border border-[var(--ex-border)] text-[var(--ex-ink)]',
  lavender: 'bg-[var(--ex-lavender)] border border-[var(--ex-border)] text-[var(--ex-ink)]',
  sand: 'bg-[var(--ex-sand)] border border-[var(--ex-border)] text-[var(--ex-ink)]',
};

const PAD_CLASSES = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export const Card: React.FC<CardProps> = ({
  tone = 'default',
  padding = 'md',
  className = '',
  children,
  ...rest
}) => (
  <div className={`rounded-2xl ${TONE_CLASSES[tone]} ${PAD_CLASSES[padding]} ${className}`} {...rest}>
    {children}
  </div>
);

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'onFocus';
  size?: 'sm' | 'md' | 'lg';
}

const BTN_VARIANTS: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[var(--ex-primary)] text-[var(--ex-primary-ink)] hover:bg-[var(--ex-primary-hover)] active:scale-[0.98]',
  secondary:
    'bg-[var(--ex-surface)] text-[var(--ex-ink)] border border-[var(--ex-border)] hover:bg-[var(--ex-surface-subtle)] active:scale-[0.98]',
  ghost:
    'bg-transparent text-[var(--ex-ink-secondary)] hover:text-[var(--ex-ink)] hover:bg-[var(--ex-surface-subtle)]',
  danger:
    'bg-transparent text-[var(--ex-negative)] border border-[var(--ex-border)] hover:bg-[var(--ex-surface-subtle)]',
  onFocus:
    'bg-white/12 text-[var(--ex-primary-ink)] hover:bg-white/20 active:scale-[0.98]',
};

const BTN_SIZES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'min-h-[38px] px-3.5 py-2 text-xs',
  md: 'min-h-[44px] px-4 py-2.5 text-sm',
  lg: 'min-h-[48px] px-5 py-3 text-sm',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...rest
}) => (
  <button
    type={type}
    className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ex-primary)] disabled:opacity-50 disabled:cursor-not-allowed ${BTN_VARIANTS[variant]} ${BTN_SIZES[size]} ${className}`}
    {...rest}
  >
    {children}
  </button>
);

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({ title, subtitle, action }) => (
  <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
    <div className="min-w-0">
      <h1 className="font-heading text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--ex-ink)] leading-tight">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-1 text-sm text-[var(--ex-ink-secondary)] leading-relaxed">{subtitle}</p>
      )}
    </div>
    {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
  </div>
);

export interface TabOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedTabsProps<T extends string> {
  options: TabOption<T>[];
  value: T;
  onChange: (next: T) => void;
  className?: string;
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  className = '',
}: SegmentedTabsProps<T>) {
  return (
    <div
      role="tablist"
      className={`flex items-center gap-1 p-1 rounded-xl bg-[var(--ex-surface-subtle)] border border-[var(--ex-border)] overflow-x-auto no-scrollbar ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ex-primary)] ${
              active
                ? 'bg-[var(--ex-surface)] text-[var(--ex-ink)] shadow-[0_1px_2px_rgba(24,34,31,0.06)]'
                : 'text-[var(--ex-ink-secondary)] hover:text-[var(--ex-ink)]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: 'primary' | 'positive' | 'warning' | 'onFocus';
  heightClass?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  tone = 'primary',
  heightClass = 'h-2',
}) => {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const fillClass =
    tone === 'onFocus'
      ? 'bg-white/90'
      : tone === 'positive'
      ? 'bg-[var(--ex-positive)]'
      : tone === 'warning'
      ? 'bg-[var(--ex-warning)]'
      : 'bg-[var(--ex-primary)]';
  const trackClass = tone === 'onFocus' ? 'bg-white/20' : 'bg-[var(--ex-surface-subtle)]';

  return (
    <div className={`w-full rounded-full overflow-hidden ${heightClass} ${trackClass}`}>
      <div
        className={`h-full rounded-full transition-all duration-300 ${fillClass}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  label,
  description,
}) => (
  <div className="flex items-center justify-between gap-4 py-3">
    <div className="min-w-0">
      <p className="text-sm font-medium text-[var(--ex-ink)]">{label}</p>
      {description && <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">{description}</p>}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ex-primary)] ${
        checked ? 'bg-[var(--ex-primary)]' : 'bg-[var(--ex-border-strong)]'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

interface ModalSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const ModalSheet: React.FC<ModalSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[var(--ex-surface)] border border-[var(--ex-border)] shadow-xl overflow-hidden"
      >
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[var(--ex-border-strong)]" />
        </div>
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--ex-border)]">
          <div>
            <h2 className="font-heading text-lg font-semibold text-[var(--ex-ink)]">{title}</h2>
            {subtitle && (
              <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="min-h-[40px] min-w-[40px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-[var(--ex-ink-secondary)] hover:bg-[var(--ex-surface-subtle)] hover:text-[var(--ex-ink)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, action }) => (
  <div className="rounded-2xl border border-dashed border-[var(--ex-border-strong)] bg-[var(--ex-surface)] p-8 text-center">
    <p className="font-heading text-base font-semibold text-[var(--ex-ink)]">{title}</p>
    <p className="mt-1.5 text-sm text-[var(--ex-ink-secondary)] max-w-sm mx-auto">{description}</p>
    {action && <div className="mt-4 flex justify-center">{action}</div>}
  </div>
);

export const inputClass =
  'w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[var(--ex-canvas)] border border-[var(--ex-border)] text-sm text-[var(--ex-ink)] placeholder:text-[var(--ex-ink-muted)] focus:outline-none focus:border-[var(--ex-primary)] transition-colors';

export const labelClass = 'block text-xs font-medium text-[var(--ex-ink-secondary)] mb-1.5';
