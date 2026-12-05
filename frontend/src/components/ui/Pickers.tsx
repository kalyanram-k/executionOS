import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Check,
} from 'lucide-react';

function useOutsideClose(
  ref: React.RefObject<HTMLElement | null>,
  open: boolean,
  onClose: () => void
) {
  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [ref, open, onClose]);
}

function formatReadableDate(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'Select date';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

const WEEKDAY_SHORT = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

interface DatePickerFieldProps {
  id?: string;
  value: string;
  onChange: (isoDate: string) => void;
  ariaLabel?: string;
  placeholder?: string;
  allowClear?: boolean;
  align?: 'left' | 'right';
  compact?: boolean;
  className?: string;
}

export const DatePickerField: React.FC<DatePickerFieldProps> = ({
  id,
  value,
  onChange,
  ariaLabel = 'Choose date',
  placeholder = 'Select date',
  allowClear = false,
  align = 'left',
  compact = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'days' | 'months'>('days');

  const initialCursor = useMemo(() => {
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m] = value.split('-').map(Number);
      return new Date(y, m - 1, 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, [value]);

  const [cursor, setCursor] = useState<Date>(initialCursor);

  useEffect(() => {
    if (open) {
      setCursor(initialCursor);
      setViewMode('days');
    }
  }, [open, initialCursor]);

  useOutsideClose(containerRef, open, () => setOpen(false));

  const todayIso = getTodayIso();

  const calendarCells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const cells: { iso: string; day: number; outside: boolean }[] = [];

    // Leading days from previous month
    for (let i = firstWeekday - 1; i >= 0; i--) {
      const day = prevMonthDays - i;
      const dt = new Date(year, month - 1, day);
      cells.push({
        iso: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        day,
        outside: true,
      });
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        iso: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        day,
        outside: false,
      });
    }

    // Trailing days to complete 6 rows cleanly
    const remainder = cells.length % 7;
    if (remainder > 0) {
      const needed = 7 - remainder;
      for (let day = 1; day <= needed; day++) {
        const dt = new Date(year, month + 1, day);
        cells.push({
          iso: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
          day,
          outside: true,
        });
      }
    }

    return cells;
  }, [cursor]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`w-full ${
          compact ? 'min-h-[40px] px-3 py-1.5 text-xs' : 'min-h-[44px] px-3.5 py-2.5 text-sm'
        } rounded-xl bg-[var(--ex-canvas)] border ${
          open ? 'border-[var(--ex-primary)] ring-2 ring-[var(--ex-primary-soft)]' : 'border-[var(--ex-border)]'
        } text-[var(--ex-ink)] flex items-center justify-between gap-3 transition-all duration-150 cursor-pointer hover:border-[var(--ex-border-strong)]`}
      >
        <span className={`tabular-nums truncate ${value ? 'text-[var(--ex-ink)]' : 'text-[var(--ex-ink-muted)]'}`}>
          {value ? formatReadableDate(value) : placeholder}
        </span>
        <CalendarIcon className="w-4 h-4 text-[var(--ex-primary)] shrink-0" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Date picker"
          className={`absolute z-50 mt-2 w-[292px] rounded-2xl bg-[var(--ex-surface)] border border-[var(--ex-border)] shadow-[0_14px_34px_rgba(24,34,31,0.12)] p-3.5 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[var(--ex-border)]">
            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'days' ? 'months' : 'days'))}
              className="px-2.5 py-1.5 rounded-lg text-sm font-heading font-semibold text-[var(--ex-ink)] hover:bg-[var(--ex-surface-subtle)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span>
                {viewMode === 'days'
                  ? cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
                  : cursor.getFullYear()}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[var(--ex-ink-muted)] transition-transform ${
                  viewMode === 'months' ? 'rotate-180' : ''
                }`}
              />
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous"
                onClick={() =>
                  setCursor(
                    viewMode === 'days'
                      ? new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1)
                      : new Date(cursor.getFullYear() - 1, cursor.getMonth(), 1)
                  )
                }
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ex-ink-secondary)] hover:bg-[var(--ex-surface-subtle)] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next"
                onClick={() =>
                  setCursor(
                    viewMode === 'days'
                      ? new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
                      : new Date(cursor.getFullYear() + 1, cursor.getMonth(), 1)
                  )
                }
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ex-ink-secondary)] hover:bg-[var(--ex-surface-subtle)] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {viewMode === 'months' ? (
            <div className="grid grid-cols-3 gap-1.5 py-1">
              {MONTHS_SHORT.map((mLabel, idx) => {
                const active = idx === cursor.getMonth();
                return (
                  <button
                    key={mLabel}
                    type="button"
                    onClick={() => {
                      setCursor(new Date(cursor.getFullYear(), idx, 1));
                      setViewMode('days');
                    }}
                    className={`min-h-[38px] rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--ex-primary)] text-[var(--ex-primary-ink)]'
                        : 'text-[var(--ex-ink)] hover:bg-[var(--ex-sage)]'
                    }`}
                  >
                    {mLabel}
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-7 gap-1 mb-1">
                {WEEKDAY_SHORT.map((w) => (
                  <div
                    key={w}
                    className="h-7 flex items-center justify-center text-[11px] font-medium text-[var(--ex-ink-muted)]"
                  >
                    {w}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarCells.map((cell) => {
                  const isSelected = cell.iso === value;
                  const isToday = cell.iso === todayIso;
                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => {
                        onChange(cell.iso);
                        setOpen(false);
                      }}
                      className={`h-9 w-9 mx-auto rounded-xl text-xs tabular-nums flex items-center justify-center transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--ex-primary)] text-[var(--ex-primary-ink)] font-semibold'
                          : isToday
                          ? 'bg-[var(--ex-sage)] text-[var(--ex-primary)] font-semibold border border-[var(--ex-primary)]/35'
                          : cell.outside
                          ? 'text-[var(--ex-ink-muted)]/55 hover:bg-[var(--ex-surface-subtle)]'
                          : 'text-[var(--ex-ink)] hover:bg-[var(--ex-sage)]'
                      }`}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* Footer actions */}
          <div className="mt-3 pt-2.5 border-t border-[var(--ex-border)] flex items-center justify-between">
            {allowClear ? (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--ex-ink-secondary)] hover:bg-[var(--ex-surface-subtle)] cursor-pointer"
              >
                Clear
              </button>
            ) : (
              <span className="text-[11px] text-[var(--ex-ink-muted)] tabular-nums">{value}</span>
            )}
            <button
              type="button"
              onClick={() => {
                onChange(todayIso);
                setOpen(false);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--ex-primary-soft)] text-[var(--ex-primary)] hover:opacity-90 cursor-pointer"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

interface SelectFieldProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  ariaLabel?: string;
  compact?: boolean;
  className?: string;
}

export const SelectField: React.FC<SelectFieldProps> = ({
  id,
  value,
  onChange,
  options,
  ariaLabel,
  compact = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useOutsideClose(containerRef, open, () => setOpen(false));

  const current = options.find((o) => o.value === value) || options[0];

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`w-full ${
          compact
            ? 'min-h-[40px] px-3 py-1.5 text-xs bg-[var(--ex-surface)]'
            : 'min-h-[44px] px-3.5 py-2.5 text-sm bg-[var(--ex-canvas)]'
        } rounded-xl border ${
          open ? 'border-[var(--ex-primary)] ring-2 ring-[var(--ex-primary-soft)]' : 'border-[var(--ex-border)]'
        } text-[var(--ex-ink)] font-medium flex items-center justify-between gap-2.5 transition-all duration-150 cursor-pointer hover:border-[var(--ex-border-strong)]`}
      >
        <span className="truncate">{current?.label ?? value}</span>
        <ChevronDown
          className={`w-4 h-4 text-[var(--ex-ink-muted)] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-[var(--ex-primary)]' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 min-w-[180px] z-50 mt-2 max-h-64 overflow-y-auto rounded-2xl bg-[var(--ex-surface)] border border-[var(--ex-border)] shadow-[0_14px_34px_rgba(24,34,31,0.12)] p-1.5 space-y-0.5"
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full min-h-[40px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--ex-primary-soft)] text-[var(--ex-primary)] font-medium'
                    : 'text-[var(--ex-ink)] hover:bg-[var(--ex-surface-subtle)]'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate">{opt.label}</p>
                  {opt.description && (
                    <p className="text-[11px] text-[var(--ex-ink-muted)] truncate">
                      {opt.description}
                    </p>
                  )}
                </div>
                {active && <Check className="w-4 h-4 text-[var(--ex-primary)] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface TimePickerFieldProps {
  id?: string;
  value: string;
  onChange: (time: string) => void;
  placeholder?: string;
  allowClear?: boolean;
  className?: string;
}

const QUICK_TIMES = [
  '06:30', '07:30', '08:00', '09:00', '10:30', '12:00',
  '14:00', '16:00', '17:30', '18:30', '20:00', '21:30',
];

export const TimePickerField: React.FC<TimePickerFieldProps> = ({
  id,
  value,
  onChange,
  placeholder = 'Select time',
  allowClear = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const [hourStr, minStr] = (value || '09:00').split(':');
  const currentHour = Number(hourStr) || 9;
  const currentMin = Number(minStr) || 0;

  useOutsideClose(containerRef, open, () => setOpen(false));

  const setParts = (h: number, m: number) => {
    onChange(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[var(--ex-canvas)] border ${
          open ? 'border-[var(--ex-primary)] ring-2 ring-[var(--ex-primary-soft)]' : 'border-[var(--ex-border)]'
        } text-sm flex items-center justify-between gap-2.5 transition-all duration-150 cursor-pointer hover:border-[var(--ex-border-strong)]`}
      >
        <span className={`tabular-nums ${value ? 'text-[var(--ex-ink)]' : 'text-[var(--ex-ink-muted)]'}`}>
          {value || placeholder}
        </span>
        <Clock className="w-4 h-4 text-[var(--ex-primary)] shrink-0" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Time picker"
          className="absolute left-0 z-50 mt-2 w-[272px] rounded-2xl bg-[var(--ex-surface)] border border-[var(--ex-border)] shadow-[0_14px_34px_rgba(24,34,31,0.12)] p-3.5 space-y-3"
        >
          <p className="text-xs font-medium text-[var(--ex-ink-secondary)]">Quick times</p>
          <div className="grid grid-cols-3 gap-1.5">
            {QUICK_TIMES.map((t) => {
              const active = t === value;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    onChange(t);
                    setOpen(false);
                  }}
                  className={`min-h-[34px] rounded-xl text-xs font-medium tabular-nums cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--ex-primary)] text-[var(--ex-primary-ink)]'
                      : 'bg-[var(--ex-surface-subtle)] text-[var(--ex-ink)] hover:bg-[var(--ex-sage)]'
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>

          <div className="pt-2.5 border-t border-[var(--ex-border)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs tabular-nums">
              <button
                type="button"
                onClick={() => setParts((currentHour + 23) % 24, currentMin)}
                className="w-7 h-7 rounded-lg bg-[var(--ex-surface-subtle)] hover:bg-[var(--ex-sage)] cursor-pointer"
              >
                -
              </button>
              <span className="w-6 text-center font-semibold">{String(currentHour).padStart(2, '0')}</span>
              <button
                type="button"
                onClick={() => setParts((currentHour + 1) % 24, currentMin)}
                className="w-7 h-7 rounded-lg bg-[var(--ex-surface-subtle)] hover:bg-[var(--ex-sage)] cursor-pointer"
              >
                +
              </button>
              <span className="text-[var(--ex-ink-muted)]">:</span>
              <button
                type="button"
                onClick={() => setParts(currentHour, (currentMin + 55) % 60)}
                className="w-7 h-7 rounded-lg bg-[var(--ex-surface-subtle)] hover:bg-[var(--ex-sage)] cursor-pointer"
              >
                -
              </button>
              <span className="w-6 text-center font-semibold">{String(currentMin).padStart(2, '0')}</span>
              <button
                type="button"
                onClick={() => setParts(currentHour, (currentMin + 5) % 60)}
                className="w-7 h-7 rounded-lg bg-[var(--ex-surface-subtle)] hover:bg-[var(--ex-sage)] cursor-pointer"
              >
                +
              </button>
            </div>
            {allowClear && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className="text-xs font-medium text-[var(--ex-ink-secondary)] hover:text-[var(--ex-ink)] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
