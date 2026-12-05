import React, { useMemo, useState } from 'react';
import { Plus, Check, Trash2 } from 'lucide-react';
import { TradeDirection, TradeJournalEntry, TradeResult } from '../types/execution';
import { formatOffsetDate } from '../data/sampleData';
import { useExecution } from '../context/ExecutionContext';
import {
  Button,
  Card,
  EmptyState,
  ProgressBar,
  SectionHeader,
  SegmentedTabs,
  ToggleSwitch,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';
import { SelectField } from '../components/ui/Pickers';
import { SimpleBarChart, TrendLineChart } from '../components/ui/Charts';

type TradingTab = 'overview' | 'pairs' | 'strategy' | 'journal' | 'analytics' | 'settings';

const RR_PRESETS = ['1:1.5', '1:2', '1:2.5', '1:3'];

function parseRReward(rr: string): number {
  const parts = rr.split(':');
  const reward = Number(parts[1]);
  return Number.isFinite(reward) && reward > 0 ? reward : 2;
}

export const TradingScreen: React.FC = () => {
  const { data, updateData, archiveToBin, showToast } = useExecution();
  const [tab, setTab] = useState<TradingTab>('overview');

  // Pair creation
  const [pairSymbol, setPairSymbol] = useState('');
  const [pairSession, setPairSession] = useState('London / NY');
  const [pairNotes, setPairNotes] = useState('');

  // Strategy rule addition
  const [newRule, setNewRule] = useState('');
  const [newStratName, setNewStratName] = useState('');
  const [newStratTf, setNewStratTf] = useState('H1 Bias · M15 Entry');
  const [newStratSession, setNewStratSession] = useState('London Open');

  // Trade Journal form (strictly required fields: Pair, Direction, RR, Result, Rules Followed, Notes)
  const activePair = data.trading.pairs.find((p) => p.active);
  const activeStrategy = data.trading.strategies.find((s) => s.active);

  const [jPair, setJPair] = useState(activePair?.symbol || 'EUR/USD');
  const [jDirection, setJDirection] = useState<TradeDirection>('Buy');
  const [jRR, setJRR] = useState(data.trading.settings.defaultRR);
  const [jResult, setJResult] = useState<TradeResult>('Win');
  const [jRulesFollowed, setJRulesFollowed] = useState(true);
  const [jNotes, setJNotes] = useState('');

  const [customRR, setCustomRR] = useState(data.trading.settings.defaultRR);

  const stats = useMemo(() => {
    const journal = data.trading.journal;
    const total = journal.length;
    const wins = journal.filter((t) => t.result === 'Win').length;
    const losses = journal.filter((t) => t.result === 'Loss').length;
    const riskFree = journal.filter((t) => t.result === 'Risk-free').length;
    const followed = journal.filter((t) => t.rulesFollowed).length;

    const winRate = total ? Math.round((wins / total) * 100) : 0;
    const ruleFollowingRate = total ? Math.round((followed / total) * 100) : 0;

    // Cumulative R curve
    let runningR = 0;
    const rSeries = [...journal]
      .reverse()
      .map((tr, idx) => {
        if (tr.result === 'Win') runningR += parseRReward(tr.rr);
        else if (tr.result === 'Loss') runningR -= 1;
        return { label: `#${idx + 1}`, value: Number(runningR.toFixed(1)) };
      });

    return {
      total,
      wins,
      losses,
      riskFree,
      followed,
      winRate,
      ruleFollowingRate,
      netR: Number(runningR.toFixed(1)),
      rSeries,
    };
  }, [data.trading.journal]);

  const blurClass = data.settings.security.blurTradingNumbers ? 'blur-sm select-none' : '';

  // Strictly enforce ONE active pair at a time
  const setActivePair = (id: string) => {
    const target = data.trading.pairs.find((p) => p.id === id);
    updateData((prev) => ({
      ...prev,
      trading: {
        ...prev.trading,
        pairs: prev.trading.pairs.map((p) => ({ ...p, active: p.id === id })),
      },
    }));
    if (target) {
      setJPair(target.symbol);
      showToast(`${target.symbol} set as the sole active pair`);
    }
  };

  const addPair = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pairSymbol.trim()) return;
    updateData((prev) => ({
      ...prev,
      trading: {
        ...prev.trading,
        pairs: [
          ...prev.trading.pairs,
          {
            id: `pair-${Date.now()}`,
            symbol: pairSymbol.trim().toUpperCase(),
            session: pairSession.trim() || 'London',
            notes: pairNotes.trim(),
            active: prev.trading.pairs.length === 0,
          },
        ],
      },
    }));
    setPairSymbol('');
    setPairNotes('');
    showToast('Currency pair saved');
  };

  const removePair = (id: string) => {
    const target = data.trading.pairs.find((p) => p.id === id);
    updateData((prev) => {
      const remaining = prev.trading.pairs.filter((p) => p.id !== id);
      if (remaining.length > 0 && !remaining.some((p) => p.active)) {
        remaining[0] = { ...remaining[0], active: true };
      }
      return { ...prev, trading: { ...prev.trading, pairs: remaining } };
    });
    if (target) {
      archiveToBin({
        domain: 'Trading',
        kind: 'trading_pair',
        itemLabel: 'Currency Pair',
        title: target.symbol,
        summary: `${target.session}${target.notes ? ` · ${target.notes}` : ''}`,
        payload: target,
      });
    }
  };

  const deleteTrade = (id: string) => {
    const target = data.trading.journal.find((t) => t.id === id);
    updateData((prev) => ({
      ...prev,
      trading: {
        ...prev.trading,
        journal: prev.trading.journal.filter((t) => t.id !== id),
      },
    }));
    if (target) {
      archiveToBin({
        domain: 'Trading',
        kind: 'trading_trade',
        itemLabel: 'Trade Entry',
        title: `${target.pair} ${target.direction} (${target.result})`,
        summary: `${target.date} · RR ${target.rr} · Rules ${target.rulesFollowed ? 'Followed' : 'Broken'}`,
        payload: target,
      });
    }
  };

  // Strictly enforce ONE active strategy at a time
  const setActiveStrategy = (id: string) => {
    updateData((prev) => ({
      ...prev,
      trading: {
        ...prev.trading,
        strategies: prev.trading.strategies.map((s) => ({ ...s, active: s.id === id })),
      },
    }));
    showToast('Active strategy updated');
  };

  const addRuleToActiveStrategy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRule.trim() || !activeStrategy) return;
    updateData((prev) => ({
      ...prev,
      trading: {
        ...prev.trading,
        strategies: prev.trading.strategies.map((s) =>
          s.id === activeStrategy.id ? { ...s, rules: [...s.rules, newRule.trim()] } : s
        ),
      },
    }));
    setNewRule('');
    showToast('Rule added to active strategy');
  };

  const createStrategy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStratName.trim()) return;
    updateData((prev) => ({
      ...prev,
      trading: {
        ...prev.trading,
        strategies: [
          ...prev.trading.strategies,
          {
            id: `strat-${Date.now()}`,
            name: newStratName.trim(),
            timeframe: newStratTf.trim() || 'H1 / M15',
            session: newStratSession.trim() || 'London',
            rules: ['Confirm higher-timeframe direction', `Target ${prev.trading.settings.defaultRR} RR`],
            active: false,
          },
        ],
      },
    }));
    setNewStratName('');
    showToast('Strategy saved to library');
  };

  const logTrade = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: TradeJournalEntry = {
      id: `tr-${Date.now()}`,
      date: formatOffsetDate(0),
      pair: activePair?.symbol || jPair,
      direction: jDirection,
      rr: jRR.trim() || data.trading.settings.defaultRR,
      result: jResult,
      rulesFollowed: jRulesFollowed,
      notes: jNotes.trim(),
    };
    updateData((prev) => ({
      ...prev,
      trading: { ...prev.trading, journal: [entry, ...prev.trading.journal] },
    }));
    setJNotes('');
    showToast('Trade recorded in journal');
  };

  const updateDefaultRR = (nextRR: string) => {
    if (!nextRR.includes(':')) return;
    updateData((prev) => ({
      ...prev,
      trading: {
        ...prev.trading,
        settings: { ...prev.trading.settings, defaultRR: nextRR },
      },
    }));
    setJRR(nextRR);
    setCustomRR(nextRR);
    showToast(`Default RR set to ${nextRR}`);
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Trading"
        subtitle="Focused execution with one active pair, one active strategy, and separate discipline tracking."
      />

      <SegmentedTabs<TradingTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'overview', label: 'Overview' },
          { value: 'pairs', label: 'Pairs' },
          { value: 'strategy', label: 'Strategy' },
          { value: 'journal', label: 'Journal' },
          { value: 'analytics', label: 'Analytics' },
          { value: 'settings', label: 'Settings' },
        ]}
      />

      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card tone="focus" padding="md" className="space-y-1.5">
              <p className="text-xs text-white/75">Active Pair (Single Focus)</p>
              <p className="font-heading text-2xl font-semibold text-white">
                {activePair ? activePair.symbol : 'None selected'}
              </p>
              <p className="text-xs text-white/75">
                {activePair?.session || 'Select in Pair Management'} · RR {data.trading.settings.defaultRR}
              </p>
            </Card>

            <Card tone="sage" padding="md" className="space-y-2">
              <p className="text-xs text-[var(--ex-ink-secondary)]">Rule-Following Rate</p>
              <p className={`font-heading text-3xl font-semibold tabular-nums ${blurClass}`}>
                {stats.ruleFollowingRate}%
              </p>
              <p className="text-xs text-[var(--ex-ink-secondary)] tabular-nums">
                {stats.followed} of {stats.total} trades followed rules
              </p>
              <ProgressBar value={stats.ruleFollowingRate} max={100} />
            </Card>

            <Card tone="lavender" padding="md" className="space-y-2">
              <p className="text-xs text-[var(--ex-ink-secondary)]">Win Rate</p>
              <p className={`font-heading text-3xl font-semibold tabular-nums ${blurClass}`}>
                {stats.winRate}%
              </p>
              <p className="text-xs text-[var(--ex-ink-secondary)] tabular-nums">
                {stats.wins} Win · {stats.losses} Loss · {stats.riskFree} Risk-free
              </p>
              <ProgressBar value={stats.winRate} max={100} />
            </Card>

            <Card tone="default" padding="md" className="space-y-1.5">
              <p className="text-xs text-[var(--ex-ink-secondary)]">Active Strategy</p>
              <p className="font-heading text-lg font-semibold leading-snug">
                {activeStrategy?.name || 'None selected'}
              </p>
              <p className="text-xs text-[var(--ex-ink-muted)]">
                {activeStrategy ? `${activeStrategy.timeframe} · ${activeStrategy.rules.length} rules` : ''}
              </p>
            </Card>
          </div>

          <Card padding="md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-heading text-base font-semibold">Recent Journal Entries</h2>
              <Button variant="ghost" size="sm" onClick={() => setTab('journal')}>
                Open journal
              </Button>
            </div>
            {data.trading.journal.length === 0 ? (
              <EmptyState
                title="No trades logged"
                description="Record your next setup with Pair, Direction, RR, Result, Rules Followed, and Notes."
                action={<Button onClick={() => setTab('journal')}>Log trade</Button>}
              />
            ) : (
              <div className="divide-y divide-[var(--ex-border)]">
                {data.trading.journal.slice(0, 4).map((tr) => (
                  <div key={tr.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-sm font-semibold text-[var(--ex-ink)] tabular-nums">
                        {tr.pair} · {tr.direction} · RR {tr.rr}
                      </p>
                      <span
                        className={`text-xs font-semibold ${
                          tr.result === 'Win'
                            ? 'text-[var(--ex-positive)]'
                            : tr.result === 'Loss'
                            ? 'text-[var(--ex-negative)]'
                            : 'text-[var(--ex-warning)]'
                        }`}
                      >
                        {tr.result}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--ex-ink-secondary)] tabular-nums">
                      {tr.date} · Rules {tr.rulesFollowed ? 'Followed' : 'Not followed'}
                    </p>
                    {tr.notes && (
                      <p className="text-xs text-[var(--ex-ink-muted)] leading-relaxed">{tr.notes}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'pairs' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card padding="md" className="lg:col-span-2 space-y-4">
            <div>
              <h2 className="font-heading text-base font-semibold">Saved Currency Pairs</h2>
              <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">
                Multiple pairs may be saved, but strictly one pair stays active at a time.
              </p>
            </div>
            <div className="divide-y divide-[var(--ex-border)]">
              {data.trading.pairs.map((p) => (
                <div key={p.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--ex-ink)]">
                      {p.symbol} {p.active ? '· Active pair' : ''}
                    </p>
                    <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">
                      {p.session}
                      {p.notes ? ` · ${p.notes}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {p.active ? (
                      <span className="text-xs font-medium text-[var(--ex-primary)] inline-flex items-center gap-1">
                        <Check className="w-4 h-4" /> Active
                      </span>
                    ) : (
                      <Button variant="secondary" size="sm" onClick={() => setActivePair(p.id)}>
                        Set active
                      </Button>
                    )}
                    {data.trading.pairs.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove ${p.symbol}`}
                        onClick={() => removePair(p.id)}
                        className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[var(--ex-ink-muted)] hover:text-[var(--ex-negative)] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card tone="lavender" padding="md">
            <h2 className="font-heading text-base font-semibold mb-4">Save Currency Pair</h2>
            <form onSubmit={addPair} className="space-y-3.5">
              <div>
                <label className={labelClass} htmlFor="pair-sym">
                  Pair symbol
                </label>
                <input
                  id="pair-sym"
                  required
                  value={pairSymbol}
                  onChange={(e) => setPairSymbol(e.target.value)}
                  placeholder="e.g., AUD/USD"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="pair-sess">
                  Preferred session
                </label>
                <input
                  id="pair-sess"
                  value={pairSession}
                  onChange={(e) => setPairSession(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="pair-notes">
                  Notes
                </label>
                <textarea
                  id="pair-notes"
                  rows={2}
                  value={pairNotes}
                  onChange={(e) => setPairNotes(e.target.value)}
                  placeholder="Spread or volatility behavior"
                  className={inputClass}
                />
              </div>
              <Button type="submit" className="w-full">
                Save pair
              </Button>
            </form>
          </Card>
        </div>
      )}

      {tab === 'strategy' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4">
            {activeStrategy && (
              <Card tone="focus" padding="lg" className="space-y-4">
                <div>
                  <p className="text-xs text-white/75">Single Active Strategy</p>
                  <h2 className="font-heading text-xl font-semibold text-white mt-1">
                    {activeStrategy.name}
                  </h2>
                  <p className="text-xs text-white/80 mt-1">
                    {activeStrategy.timeframe} · {activeStrategy.session} · Default RR{' '}
                    {data.trading.settings.defaultRR}
                  </p>
                </div>
                <div className="pt-3 border-t border-white/15 space-y-2">
                  <p className="text-xs font-medium text-white/75">Execution Checklist Rules</p>
                  <ol className="space-y-2 text-sm text-white/95">
                    {activeStrategy.rules.map((rule, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {idx + 1}. {rule}
                      </li>
                    ))}
                  </ol>
                </div>
                <form onSubmit={addRuleToActiveStrategy} className="flex gap-2 pt-2">
                  <input
                    value={newRule}
                    onChange={(e) => setNewRule(e.target.value)}
                    placeholder="Add a rule to active strategy"
                    className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-white/10 border border-white/25 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-white"
                  />
                  <Button variant="onFocus" type="submit">
                    Add rule
                  </Button>
                </form>
              </Card>
            )}

            <Card padding="md" className="space-y-3">
              <h3 className="font-heading text-base font-semibold">Saved Strategies</h3>
              <p className="text-xs text-[var(--ex-ink-secondary)]">
                Activating a strategy automatically deactivates the previous one.
              </p>
              <div className="divide-y divide-[var(--ex-border)]">
                {data.trading.strategies.map((s) => (
                  <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">{s.name}</p>
                      <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">
                        {s.timeframe} · {s.session} · {s.rules.length} rules
                      </p>
                    </div>
                    {s.active ? (
                      <span className="text-xs font-medium text-[var(--ex-primary)]">Active</span>
                    ) : (
                      <Button variant="secondary" size="sm" onClick={() => setActiveStrategy(s.id)}>
                        Activate
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card tone="sage" padding="md">
            <h2 className="font-heading text-base font-semibold mb-4">Add Strategy to Library</h2>
            <form onSubmit={createStrategy} className="space-y-3.5">
              <div>
                <label className={labelClass} htmlFor="st-name">
                  Strategy name
                </label>
                <input
                  id="st-name"
                  required
                  value={newStratName}
                  onChange={(e) => setNewStratName(e.target.value)}
                  placeholder="e.g., Asian Range Break"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="st-tf">
                  Timeframe
                </label>
                <input
                  id="st-tf"
                  value={newStratTf}
                  onChange={(e) => setNewStratTf(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="st-sess">
                  Session window
                </label>
                <input
                  id="st-sess"
                  value={newStratSession}
                  onChange={(e) => setNewStratSession(e.target.value)}
                  className={inputClass}
                />
              </div>
              <Button type="submit" className="w-full">
                Save strategy
              </Button>
            </form>
          </Card>
        </div>
      )}

      {tab === 'journal' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card tone="lavender" padding="md">
            <h2 className="font-heading text-base font-semibold mb-1">Log Trade</h2>
            <p className="text-xs text-[var(--ex-ink-secondary)] mb-4">
              Essential fields only: Pair, Direction, RR, Result, Rules Followed, and Notes.
            </p>
            <form onSubmit={logTrade} className="space-y-3.5">
              <div>
                <label className={labelClass} htmlFor="tr-pair">
                  Pair (active default)
                </label>
                <SelectField
                  id="tr-pair"
                  value={activePair?.symbol || jPair}
                  onChange={setJPair}
                  options={data.trading.pairs.map((p) => ({
                    value: p.symbol,
                    label: `${p.symbol}${p.active ? ' (Active)' : ''}`,
                  }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelClass} htmlFor="tr-dir">
                    Direction
                  </label>
                  <SelectField
                    id="tr-dir"
                    value={jDirection}
                    onChange={(v) => setJDirection(v as TradeDirection)}
                    options={[
                      { value: 'Buy', label: 'Buy' },
                      { value: 'Sell', label: 'Sell' },
                    ]}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="tr-rr">
                    RR
                  </label>
                  <input
                    id="tr-rr"
                    value={jRR}
                    onChange={(e) => setJRR(e.target.value)}
                    placeholder="1:2"
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Result</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Win', 'Loss', 'Risk-free'] as TradeResult[]).map((res) => (
                    <button
                      key={res}
                      type="button"
                      onClick={() => setJResult(res)}
                      className={`min-h-[42px] rounded-xl text-xs font-medium border cursor-pointer transition-colors ${
                        jResult === res
                          ? 'bg-[var(--ex-primary)] text-[var(--ex-primary-ink)] border-[var(--ex-primary)]'
                          : 'bg-[var(--ex-surface)] border-[var(--ex-border)] text-[var(--ex-ink-secondary)]'
                      }`}
                    >
                      {res}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={labelClass}>Rules Followed</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { val: true, label: 'Yes — Followed' },
                    { val: false, label: 'No — Broken' },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setJRulesFollowed(opt.val)}
                      className={`min-h-[42px] rounded-xl text-xs font-medium border cursor-pointer transition-colors ${
                        jRulesFollowed === opt.val
                          ? 'bg-[var(--ex-primary)] text-[var(--ex-primary-ink)] border-[var(--ex-primary)]'
                          : 'bg-[var(--ex-surface)] border-[var(--ex-border)] text-[var(--ex-ink-secondary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={labelClass} htmlFor="tr-notes">
                  Notes
                </label>
                <textarea
                  id="tr-notes"
                  rows={3}
                  value={jNotes}
                  onChange={(e) => setJNotes(e.target.value)}
                  placeholder="Context, execution discipline, and key takeaway"
                  className={inputClass}
                />
              </div>

              <Button type="submit" className="w-full">
                <Plus className="w-4 h-4" /> Save trade entry
              </Button>
            </form>
          </Card>

          <Card padding="md" className="lg:col-span-2">
            <h2 className="font-heading text-base font-semibold mb-4">
              Trade Journal ({data.trading.journal.length})
            </h2>
            {data.trading.journal.length === 0 ? (
              <EmptyState
                title="Journal is empty"
                description="Log your first trade on the left to begin tracking win rate and rule adherence."
              />
            ) : (
              <div className="divide-y divide-[var(--ex-border)]">
                {data.trading.journal.map((tr) => (
                  <div key={tr.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold tabular-nums text-[var(--ex-ink)]">
                        {tr.pair} · {tr.direction} · RR {tr.rr}
                      </p>
                      <div className="flex items-center gap-3 text-xs font-medium">
                        <span
                          className={
                            tr.rulesFollowed
                              ? 'text-[var(--ex-positive)]'
                              : 'text-[var(--ex-negative)]'
                          }
                        >
                          Rules: {tr.rulesFollowed ? 'Followed' : 'Broken'}
                        </span>
                        <span>·</span>
                        <span
                          className={
                            tr.result === 'Win'
                              ? 'text-[var(--ex-positive)]'
                              : tr.result === 'Loss'
                              ? 'text-[var(--ex-negative)]'
                              : 'text-[var(--ex-warning)]'
                          }
                        >
                          {tr.result}
                        </span>
                        <button
                          type="button"
                          aria-label={`Delete ${tr.pair} trade`}
                          onClick={() => deleteTrade(tr.id)}
                          className="ml-1 min-h-[30px] min-w-[30px] rounded-lg flex items-center justify-center text-[var(--ex-ink-muted)] hover:text-[var(--ex-negative)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[var(--ex-ink-muted)] tabular-nums">{tr.date}</p>
                    {tr.notes && (
                      <p className="text-sm text-[var(--ex-ink-secondary)] leading-relaxed">
                        {tr.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'analytics' && (
        <div className="space-y-5">
          {/* Separate Rule-Following Rate vs Win Rate */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card tone="sage" padding="lg" className="space-y-2.5">
              <p className="text-xs font-medium text-[var(--ex-ink-secondary)]">
                Discipline Metric (Separate from Win Rate)
              </p>
              <div className="flex items-baseline justify-between">
                <h2 className="font-heading text-lg font-semibold">Rule-Following Rate</h2>
                <span className={`font-heading text-3xl font-semibold tabular-nums ${blurClass}`}>
                  {stats.ruleFollowingRate}%
                </span>
              </div>
              <ProgressBar value={stats.ruleFollowingRate} max={100} />
              <p className="text-xs text-[var(--ex-ink-secondary)] tabular-nums">
                {stats.followed} disciplined executions out of {stats.total} logged trades
              </p>
            </Card>

            <Card tone="lavender" padding="lg" className="space-y-2.5">
              <p className="text-xs font-medium text-[var(--ex-ink-secondary)]">
                Outcome Metric (Separate from Discipline)
              </p>
              <div className="flex items-baseline justify-between">
                <h2 className="font-heading text-lg font-semibold">Win Rate</h2>
                <span className={`font-heading text-3xl font-semibold tabular-nums ${blurClass}`}>
                  {stats.winRate}%
                </span>
              </div>
              <ProgressBar value={stats.winRate} max={100} />
              <p className="text-xs text-[var(--ex-ink-secondary)] tabular-nums">
                {stats.wins} Win · {stats.losses} Loss · {stats.riskFree} Risk-free · Net {stats.netR >= 0 ? '+' : ''}
                {stats.netR}R
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {data.trading.settings.showRiskFreeInBreakdown && (
              <Card padding="md" className="space-y-3">
                <h3 className="font-heading text-base font-semibold">Result Distribution</h3>
                <SimpleBarChart
                  data={[
                    { label: 'Win', value: stats.wins, color: 'var(--chart-sage)' },
                    { label: 'Loss', value: stats.losses, color: 'var(--chart-rose)' },
                    { label: 'Risk-free', value: stats.riskFree, color: 'var(--chart-sand)' },
                  ]}
                />
              </Card>
            )}

            {data.trading.settings.showCumulativeR && (
              <Card padding="md" className="space-y-3">
                <h3 className="font-heading text-base font-semibold">Cumulative R Curve</h3>
                <TrendLineChart data={stats.rSeries} strokeColor="var(--chart-lavender)" unit="R" />
              </Card>
            )}
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card padding="md" className="space-y-4">
            <div>
              <h2 className="font-heading text-base font-semibold">Risk-to-Reward Ratio</h2>
              <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">
                Default ratio is fixed at 1:2 and can be customized anytime.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {RR_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateDefaultRR(preset)}
                  className={`min-h-[42px] px-4 rounded-xl text-sm font-medium tabular-nums border cursor-pointer ${
                    data.trading.settings.defaultRR === preset
                      ? 'bg-[var(--ex-primary)] text-[var(--ex-primary-ink)] border-[var(--ex-primary)]'
                      : 'bg-[var(--ex-surface)] border-[var(--ex-border)] text-[var(--ex-ink-secondary)]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <div className="flex gap-2 pt-1">
              <input
                aria-label="Custom RR ratio"
                value={customRR}
                onChange={(e) => setCustomRR(e.target.value)}
                placeholder="1:2.5"
                className={`${inputClass} tabular-nums`}
              />
              <Button variant="secondary" onClick={() => updateDefaultRR(customRR)}>
                Apply custom
              </Button>
            </div>
          </Card>

          <Card padding="md" className="divide-y divide-[var(--ex-border)]">
            <div className="pb-3">
              <h2 className="font-heading text-base font-semibold">Analytics & Discipline Options</h2>
            </div>
            <ToggleSwitch
              label="Checklist confirmation before logging"
              description="Remind yourself to verify strategy rules prior to each journal entry."
              checked={data.trading.settings.requireChecklistBeforeLog}
              onChange={(checked) =>
                updateData((prev) => ({
                  ...prev,
                  trading: {
                    ...prev.trading,
                    settings: { ...prev.trading.settings, requireChecklistBeforeLog: checked },
                  },
                }))
              }
            />
            <ToggleSwitch
              label="Show Risk-free result breakdown chart"
              description="Display Win, Loss, and Risk-free counts in Trading Analytics."
              checked={data.trading.settings.showRiskFreeInBreakdown}
              onChange={(checked) =>
                updateData((prev) => ({
                  ...prev,
                  trading: {
                    ...prev.trading,
                    settings: { ...prev.trading.settings, showRiskFreeInBreakdown: checked },
                  },
                }))
              }
            />
            <ToggleSwitch
              label="Show cumulative R curve"
              description="Plot cumulative R-multiple progress across logged trades."
              checked={data.trading.settings.showCumulativeR}
              onChange={(checked) =>
                updateData((prev) => ({
                  ...prev,
                  trading: {
                    ...prev.trading,
                    settings: { ...prev.trading.settings, showCumulativeR: checked },
                  },
                }))
              }
            />
          </Card>
        </div>
      )}
    </div>
  );
};
