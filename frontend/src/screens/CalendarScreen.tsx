import React, { useMemo, useState } from 'react';
import { Plus, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { AppSection, CalendarEvent } from '../types/execution';
import { formatOffsetDate } from '../data/sampleData';
import { useExecution } from '../context/ExecutionContext';
import {
  Button,
  Card,
  EmptyState,
  ModalSheet,
  SectionHeader,
  SegmentedTabs,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';
import { DatePickerField, SelectField, TimePickerField } from '../components/ui/Pickers';

type CalendarTab = 'month' | 'week' | 'day' | 'agenda' | 'events';
type ActivitySource = 'All' | 'Event' | 'Tasks' | 'Gym' | 'Coding' | 'Trading' | 'Goals';

interface LinkedCalendarEntry {
  id: string;
  date: string;
  time?: string;
  title: string;
  meta: string;
  source: Exclude<ActivitySource, 'All'>;
  targetSection: AppSection;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const CalendarScreen: React.FC = () => {
  const { data, updateData, setActiveSection, archiveToBin, showToast } = useExecution();
  const [tab, setTab] = useState<CalendarTab>('month');
  const [sourceFilter, setSourceFilter] = useState<ActivitySource>('All');
  const [selectedDate, setSelectedDate] = useState(formatOffsetDate(0));
  const [monthCursor, setMonthCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [createOpen, setCreateOpen] = useState(false);

  // Event / Reminder form state
  const [evTitle, setEvTitle] = useState('');
  const [evDate, setEvDate] = useState(formatOffsetDate(0));
  const [evTime, setEvTime] = useState('09:00');
  const [evType, setEvType] = useState<'Event' | 'Reminder'>('Event');
  const [evNotes, setEvNotes] = useState('');

  // Unified read-only projection from Tasks, Gym, Coding, Trading, Goals + dedicated Events (zero duplication)
  const linkedEntries = useMemo<LinkedCalendarEntry[]>(() => {
    const list: LinkedCalendarEntry[] = [];

    data.calendarEvents.forEach((ev) => {
      list.push({
        id: `ev-${ev.id}`,
        date: ev.date,
        time: ev.time,
        title: ev.title,
        meta: `${ev.type}${ev.notes ? ` · ${ev.notes}` : ''}`,
        source: 'Event',
        targetSection: AppSection.Calendar,
      });
    });

    data.tasks.forEach((t) => {
      list.push({
        id: `task-${t.id}`,
        date: t.deadline,
        time: t.reminder,
        title: t.title,
        meta: `Task · ${t.priority} priority · ${t.status}`,
        source: 'Tasks',
        targetSection: AppSection.Tasks,
      });
    });

    data.gym.workoutLogs.forEach((wl) => {
      list.push({
        id: `gym-wl-${wl.id}`,
        date: wl.date,
        title: `${wl.title} (${wl.bodyPart})`,
        meta: `Gym · ${wl.exercisesCompleted} exercises · ${wl.totalSets} sets`,
        source: 'Gym',
        targetSection: AppSection.Gym,
      });
    });

    data.gym.runningHistory.forEach((rh) => {
      if (rh.completedRounds > 0) {
        list.push({
          id: `gym-run-${rh.date}`,
          date: rh.date,
          title: `Running: ${rh.completedRounds}/${rh.targetRounds} rounds`,
          meta: 'Gym · Daily running target',
          source: 'Gym',
          targetSection: AppSection.Gym,
        });
      }
    });

    data.coding.practiceRecords.forEach((pr) => {
      list.push({
        id: `code-pr-${pr.id}`,
        date: pr.date,
        title: `${pr.platform}: ${pr.problemTitle}`,
        meta: `Coding · ${pr.topic} · ${pr.status}`,
        source: 'Coding',
        targetSection: AppSection.Coding,
      });
    });

    data.trading.journal.forEach((tr) => {
      list.push({
        id: `trade-${tr.id}`,
        date: tr.date,
        title: `${tr.pair} ${tr.direction} (${tr.result})`,
        meta: `Trading · RR ${tr.rr} · Rules ${tr.rulesFollowed ? 'Followed' : 'Broken'}`,
        source: 'Trading',
        targetSection: AppSection.Trading,
      });
    });

    data.goals.forEach((g) => {
      list.push({
        id: `goal-${g.id}`,
        date: g.targetDate,
        title: `Goal Target: ${g.title}`,
        meta: `Goals · ${g.horizon} · ${g.progress}%`,
        source: 'Goals',
        targetSection: AppSection.Goals,
      });
    });

    return list.filter((item) => sourceFilter === 'All' || item.source === sourceFilter);
  }, [data, sourceFilter]);

  const entriesByDate = useMemo(() => {
    const map = new Map<string, LinkedCalendarEntry[]>();
    linkedEntries.forEach((entry) => {
      const arr = map.get(entry.date) || [];
      arr.push(entry);
      map.set(entry.date, arr);
    });
    return map;
  }, [linkedEntries]);

  const monthCells = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // Monday-first offset
    const offset = (firstDay.getDay() + 6) % 7;
    const cells: { iso: string | null; dayNum: number | null }[] = [];
    for (let i = 0; i < offset; i++) cells.push({ iso: null, dayNum: null });
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({ iso, dayNum: day });
    }
    return cells;
  }, [monthCursor]);

  const currentWeekDates = useMemo(() => {
    const anchor = new Date(`${selectedDate}T12:00:00`);
    const monOffset = (anchor.getDay() + 6) % 7;
    anchor.setDate(anchor.getDate() - monOffset);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(anchor);
      d.setDate(anchor.getDate() + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      return { iso, label: WEEKDAYS[i], dayNum: d.getDate() };
    });
  }, [selectedDate]);

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim()) return;
    const item: CalendarEvent = {
      id: `cal-${Date.now()}`,
      title: evTitle.trim(),
      date: evDate,
      time: evTime,
      type: evType,
      notes: evNotes.trim(),
    };
    updateData((prev) => ({
      ...prev,
      calendarEvents: [item, ...prev.calendarEvents],
    }));
    setEvTitle('');
    setEvNotes('');
    setCreateOpen(false);
    showToast(`${evType} saved`);
  };

  const deleteEvent = (id: string) => {
    const target = data.calendarEvents.find((e) => e.id === id);
    updateData((prev) => ({
      ...prev,
      calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
    }));
    if (target) {
      archiveToBin({
        domain: 'Calendar',
        kind: 'calendar_event',
        itemLabel: target.type,
        title: target.title,
        summary: `${target.date} · ${target.time}`,
        payload: target,
      });
    }
  };

  const selectedDayItems = entriesByDate.get(selectedDate) || [];
  const todayIso = formatOffsetDate(0);

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Calendar"
        subtitle="Unified schedule pulling linked records from Tasks, Gym, Coding, Trading, and Goals."
        action={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" /> Add event
          </Button>
        }
      />

      <SegmentedTabs<CalendarTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'month', label: 'Month' },
          { value: 'week', label: 'Week' },
          { value: 'day', label: 'Day' },
          { value: 'agenda', label: 'Agenda' },
          { value: 'events', label: 'Events & Reminders' },
        ]}
      />

      {/* Source filter row */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {(['All', 'Event', 'Tasks', 'Gym', 'Coding', 'Trading', 'Goals'] as ActivitySource[]).map(
          (src) => (
            <button
              key={src}
              type="button"
              onClick={() => setSourceFilter(src)}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                sourceFilter === src
                  ? 'bg-[var(--ex-primary)] text-[var(--ex-primary-ink)]'
                  : 'bg-[var(--ex-surface)] border border-[var(--ex-border)] text-[var(--ex-ink-secondary)] hover:text-[var(--ex-ink)]'
              }`}
            >
              {src === 'Event' ? 'Events' : src}
            </button>
          )
        )}
      </div>

      {tab === 'month' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card padding="md" className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-semibold">
                {monthCursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() =>
                    setMonthCursor(
                      new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1)
                    )
                  }
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--ex-border)] flex items-center justify-center hover:bg-[var(--ex-surface-subtle)] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() =>
                    setMonthCursor(
                      new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1)
                    )
                  }
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--ex-border)] flex items-center justify-center hover:bg-[var(--ex-surface-subtle)] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-[var(--ex-ink-muted)]">
              {WEEKDAYS.map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {monthCells.map((cell, idx) => {
                if (!cell.iso) return <div key={`blank-${idx}`} className="h-12" />;
                const count = entriesByDate.get(cell.iso)?.length || 0;
                const isSelected = cell.iso === selectedDate;
                const isToday = cell.iso === todayIso;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedDate(cell.iso!)}
                    className={`h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-sm tabular-nums transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--ex-primary)] text-[var(--ex-primary-ink)] font-semibold'
                        : isToday
                        ? 'bg-[var(--ex-sage)] text-[var(--ex-ink)] font-semibold border border-[var(--ex-primary)]/30'
                        : 'hover:bg-[var(--ex-surface-subtle)] text-[var(--ex-ink)]'
                    }`}
                  >
                    <span>{cell.dayNum}</span>
                    {count > 0 && (
                      <span
                        className={`text-[10px] leading-none ${
                          isSelected ? 'text-white/80' : 'text-[var(--ex-primary)]'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card tone="sage" padding="md" className="space-y-3">
            <div>
              <p className="text-xs text-[var(--ex-ink-secondary)]">Selected Day</p>
              <h2 className="font-heading text-base font-semibold tabular-nums mt-0.5">
                {selectedDate}
              </h2>
            </div>
            {selectedDayItems.length === 0 ? (
              <p className="text-sm text-[var(--ex-ink-secondary)] py-4">
                No linked activities or events on this date.
              </p>
            ) : (
              <div className="divide-y divide-[var(--ex-border)]">
                {selectedDayItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection(item.targetSection)}
                    className="w-full py-3 first:pt-0 text-left hover:opacity-80 cursor-pointer"
                  >
                    <p className="text-sm font-medium text-[var(--ex-ink)]">{item.title}</p>
                    <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                      {item.time ? `${item.time} · ` : ''}
                      {item.meta}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {currentWeekDates.map((d) => {
            const items = entriesByDate.get(d.iso) || [];
            const isToday = d.iso === todayIso;
            return (
              <Card
                key={d.iso}
                tone={isToday ? 'sage' : 'default'}
                padding="sm"
                className="space-y-2.5"
              >
                <div className="flex items-center justify-between md:block border-b border-[var(--ex-border)] pb-2">
                  <p className="text-xs text-[var(--ex-ink-muted)]">{d.label}</p>
                  <p className="font-heading text-base font-semibold tabular-nums">{d.dayNum}</p>
                </div>
                {items.length === 0 ? (
                  <p className="text-xs text-[var(--ex-ink-muted)]">Clear</p>
                ) : (
                  <div className="space-y-2">
                    {items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveSection(item.targetSection)}
                        className="w-full text-left py-1.5 border-b border-[var(--ex-border)] last:border-0 cursor-pointer"
                      >
                        <p className="text-xs font-medium text-[var(--ex-ink)] leading-snug">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[var(--ex-ink-muted)] mt-0.5">
                          {item.source}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {tab === 'day' && (
        <Card padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-semibold tabular-nums">{selectedDate}</h2>
            <DatePickerField
              value={selectedDate}
              onChange={(d) => d && setSelectedDate(d)}
              ariaLabel="Choose day"
              align="right"
              compact
              className="w-48"
            />
          </div>
          {selectedDayItems.length === 0 ? (
            <EmptyState
              title="Open schedule"
              description="No linked records or events found for this date."
              action={<Button onClick={() => setCreateOpen(true)}>Add event</Button>}
            />
          ) : (
            <div className="divide-y divide-[var(--ex-border)]">
              {selectedDayItems.map((item) => (
                <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[var(--ex-ink)]">{item.title}</p>
                    <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                      {item.time ? `${item.time} · ` : ''}
                      {item.meta}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setActiveSection(item.targetSection)}
                  >
                    Open {item.source}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'agenda' && (
        <Card padding="md">
          <h2 className="font-heading text-base font-semibold mb-4">Chronological Agenda</h2>
          <div className="divide-y divide-[var(--ex-border)]">
            {Array.from(entriesByDate.entries())
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([date, items]) => (
                <div key={date} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                  <p className="text-xs font-semibold text-[var(--ex-primary)] tabular-nums">
                    {date} {date === todayIso ? '· Today' : ''}
                  </p>
                  <div className="space-y-2">
                    {items.map((item) => (
                      <div key={item.id} className="flex items-baseline justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[var(--ex-ink)]">{item.title}</p>
                          <p className="text-xs text-[var(--ex-ink-secondary)]">{item.meta}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveSection(item.targetSection)}
                          className="text-xs font-medium text-[var(--ex-primary)] shrink-0 cursor-pointer"
                        >
                          {item.source}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        </Card>
      )}

      {tab === 'events' && (
        <Card padding="md">
          <h2 className="font-heading text-base font-semibold mb-4">Events & Reminders</h2>
          {data.calendarEvents.length === 0 ? (
            <EmptyState
              title="No saved events or reminders"
              description="Add dedicated appointments or session reminders here."
              action={<Button onClick={() => setCreateOpen(true)}>Add event</Button>}
            />
          ) : (
            <div className="divide-y divide-[var(--ex-border)]">
              {data.calendarEvents.map((ev) => (
                <div key={ev.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[var(--ex-ink)]">{ev.title}</p>
                    <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                      {ev.date} · {ev.time} · {ev.type}
                    </p>
                    {ev.notes && (
                      <p className="text-xs text-[var(--ex-ink-muted)] mt-1">{ev.notes}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${ev.title}`}
                    onClick={() => deleteEvent(ev.id)}
                    className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[var(--ex-ink-muted)] hover:text-[var(--ex-negative)] hover:bg-[var(--ex-surface-subtle)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <ModalSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Event or Reminder"
        subtitle="Creates a calendar entry without duplicating records from other sections."
      >
        <form onSubmit={handleCreateEvent} className="space-y-4">
          <div>
            <label className={labelClass} htmlFor="ev-title">
              Title
            </label>
            <input
              id="ev-title"
              required
              value={evTitle}
              onChange={(e) => setEvTitle(e.target.value)}
              placeholder="e.g., Weekly review session"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelClass} htmlFor="ev-type">
                Type
              </label>
              <SelectField
                id="ev-type"
                value={evType}
                onChange={(v) => setEvType(v as 'Event' | 'Reminder')}
                options={[
                  { value: 'Event', label: 'Event' },
                  { value: 'Reminder', label: 'Reminder' },
                ]}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="ev-date">
                Date
              </label>
              <DatePickerField
                id="ev-date"
                value={evDate}
                onChange={(d) => d && setEvDate(d)}
                align="right"
              />
            </div>
          </div>

          <div>
            <label className={labelClass} htmlFor="ev-time">
              Time
            </label>
            <TimePickerField
              id="ev-time"
              value={evTime}
              onChange={setEvTime}
              allowClear={false}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="ev-notes">
              Notes
            </label>
            <textarea
              id="ev-notes"
              rows={2}
              value={evNotes}
              onChange={(e) => setEvNotes(e.target.value)}
              placeholder="Optional reminder details"
              className={inputClass}
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
};
