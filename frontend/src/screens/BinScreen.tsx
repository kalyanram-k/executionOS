import React, { useMemo, useState } from 'react';
import { RotateCcw, Trash2, Search } from 'lucide-react';
import { DeletedRecordDomain } from '../types/execution';
import { useExecution } from '../context/ExecutionContext';
import {
  Button,
  Card,
  EmptyState,
  ModalSheet,
  SectionHeader,
  inputClass,
} from '../components/ui/Primitives';

const DOMAINS: ('All' | DeletedRecordDomain)[] = [
  'All',
  'Tasks',
  'Goals',
  'Gym',
  'Coding',
  'Trading',
  'Calendar',
  'Notepad',
];

export const BinScreen: React.FC = () => {
  const {
    data,
    restoreFromBin,
    restoreAllFromBin,
    deletePermanentlyFromBin,
    emptyBin,
  } = useExecution();

  const [domainFilter, setDomainFilter] = useState<'All' | DeletedRecordDomain>('All');
  const [query, setQuery] = useState('');
  const [confirmEmptyOpen, setConfirmEmptyOpen] = useState(false);

  const filteredItems = useMemo(() => {
    return data.recycleBin.filter((item) => {
      if (domainFilter !== 'All' && item.domain !== domainFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.domain.toLowerCase().includes(q) ||
          item.itemLabel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data.recycleBin, domainFilter, query]);

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Recycle Bin"
        subtitle="Every deleted task, goal, workout, coding item, trade, calendar event, or note is stored safely here for one-tap recovery."
        action={
          data.recycleBin.length > 0 ? (
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={restoreAllFromBin}>
                <RotateCcw className="w-4 h-4" /> Restore all
              </Button>
              <Button variant="danger" size="sm" onClick={() => setConfirmEmptyOpen(true)}>
                <Trash2 className="w-4 h-4" /> Empty bin
              </Button>
            </div>
          ) : undefined
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <Card tone="sage" padding="sm">
          <p className="text-xs text-[var(--ex-ink-secondary)]">Total Stored</p>
          <p className="font-heading text-2xl font-semibold tabular-nums mt-0.5">
            {data.recycleBin.length}
          </p>
        </Card>
        <Card tone="sand" padding="sm">
          <p className="text-xs text-[var(--ex-ink-secondary)]">Tasks & Goals</p>
          <p className="font-heading text-2xl font-semibold tabular-nums mt-0.5">
            {data.recycleBin.filter((r) => r.domain === 'Tasks' || r.domain === 'Goals').length}
          </p>
        </Card>
        <Card tone="pale" padding="sm">
          <p className="text-xs text-[var(--ex-ink-secondary)]">Gym & Coding</p>
          <p className="font-heading text-2xl font-semibold tabular-nums mt-0.5">
            {data.recycleBin.filter((r) => r.domain === 'Gym' || r.domain === 'Coding').length}
          </p>
        </Card>
        <Card tone="lavender" padding="sm">
          <p className="text-xs text-[var(--ex-ink-secondary)]">Trading, Notes & Cal</p>
          <p className="font-heading text-2xl font-semibold tabular-nums mt-0.5">
            {
              data.recycleBin.filter(
                (r) => r.domain === 'Trading' || r.domain === 'Notepad' || r.domain === 'Calendar'
              ).length
            }
          </p>
        </Card>
      </div>

      {/* Search & Domain Filter */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--ex-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            aria-label="Search deleted items"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search deleted items by title, type, or section..."
            className={`${inputClass} pl-10`}
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {DOMAINS.map((dom) => {
            const count =
              dom === 'All'
                ? data.recycleBin.length
                : data.recycleBin.filter((r) => r.domain === dom).length;
            return (
              <button
                key={dom}
                type="button"
                onClick={() => setDomainFilter(dom)}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  domainFilter === dom
                    ? 'bg-[var(--ex-primary)] text-[var(--ex-primary-ink)]'
                    : 'bg-[var(--ex-surface)] border border-[var(--ex-border)] text-[var(--ex-ink-secondary)] hover:text-[var(--ex-ink)]'
                }`}
              >
                {dom} ({count})
              </button>
            );
          })}
        </div>
      </div>

      <Card padding="md">
        {filteredItems.length === 0 ? (
          <EmptyState
            title={data.recycleBin.length === 0 ? 'Recycle Bin is empty' : 'No matching deleted items'}
            description={
              data.recycleBin.length === 0
                ? 'Whenever you delete an entry anywhere in EXECUTION, it will appear here so you can restore it cleanly.'
                : 'Try switching the section filter or clearing your search.'
            }
          />
        ) : (
          <div className="divide-y divide-[var(--ex-border)]">
            {filteredItems.map((record) => (
              <div
                key={record.id}
                className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--ex-ink)] truncate">
                    {record.title}
                  </p>
                  <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                    {record.domain} · {record.itemLabel} · Deleted {record.deletedAt}
                  </p>
                  {record.summary && (
                    <p className="text-xs text-[var(--ex-ink-muted)] mt-1 truncate">
                      {record.summary}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => restoreFromBin(record.id)}
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Restore
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => deletePermanentlyFromBin(record.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete forever
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ModalSheet
        open={confirmEmptyOpen}
        onClose={() => setConfirmEmptyOpen(false)}
        title="Empty Recycle Bin?"
        subtitle="All stored deleted records will be permanently removed and cannot be recovered."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={() => setConfirmEmptyOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              emptyBin();
              setConfirmEmptyOpen(false);
            }}
          >
            Empty permanently
          </Button>
        </div>
      </ModalSheet>
    </div>
  );
};
