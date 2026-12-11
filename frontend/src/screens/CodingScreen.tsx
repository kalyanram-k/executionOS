import React, { useMemo, useState } from 'react';
import {
  Plus,
  Check,
  Copy,
  RefreshCw,
  Link2,
  Unlink,
  Flame,
  Pencil,
  Trash2,
  Download,
} from 'lucide-react';
import {
  CodingPracticeRecord,
  ConnectedPlatformAccount,
  LearningStatus,
  PracticePlatform,
  WeeklyCodingBlock,
} from '../types/execution';
import { formatOffsetDate } from '../utils/date';
import { useExecution } from '../context/ExecutionContext';
import {
  Button,
  Card,
  EmptyState,
  ModalSheet,
  ProgressBar,
  SectionHeader,
  SegmentedTabs,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';
import { DatePickerField, SelectField } from '../components/ui/Pickers';
import { SimpleBarChart } from '../components/ui/Charts';

type CodingTab = 'goals' | 'learning' | 'practice' | 'projects' | 'planner' | 'analytics' | 'notes';

const PLATFORMS: PracticePlatform[] = ['LeetCode', 'Codeforces', 'HackerRank'];
const LEARNING_STATUSES: LearningStatus[] = ['Not Started', 'In Progress', 'Review', 'Mastered'];
const DAYS: WeeklyCodingBlock['day'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const CodingScreen: React.FC = () => {
  const { data, updateData, archiveToBin, showToast } = useExecution();
  const [tab, setTab] = useState<CodingTab>('practice');
  const [platformFilter, setPlatformFilter] = useState<'All' | PracticePlatform>('All');

  // Platform username connections state
  const [usernames, setUsernames] = useState<Record<PracticePlatform, string>>({
    LeetCode: data.coding.platformAccounts.LeetCode?.username || '',
    Codeforces: data.coding.platformAccounts.Codeforces?.username || '',
    HackerRank: data.coding.platformAccounts.HackerRank?.username || '',
  });
  const [syncing, setSyncing] = useState<Partial<Record<PracticePlatform, boolean>>>({});
  const [syncErrors, setSyncErrors] = useState<Partial<Record<PracticePlatform, string>>>({});
  const [expandedSolved, setExpandedSolved] = useState<Partial<Record<PracticePlatform, boolean>>>({});

  // Forms
  const [goalTitle, setGoalTitle] = useState('');
  const [goalCategory, setGoalCategory] = useState('Algorithms');
  const [goalDate, setGoalDate] = useState(formatOffsetDate(30));

  const [learnLang, setLearnLang] = useState('');
  const [learnTopic, setLearnTopic] = useState('');

  const [prPlatform, setPrPlatform] = useState<PracticePlatform>('LeetCode');
  const [prTitle, setPrTitle] = useState('');
  const [prDifficulty, setPrDifficulty] = useState('Medium');
  const [prTopic, setPrTopic] = useState('');
  const [prStatus, setPrStatus] = useState<CodingPracticeRecord['status']>('Solved');

  const [projName, setProjName] = useState('');
  const [projStack, setProjStack] = useState('');
  const [projMilestone, setProjMilestone] = useState('');

  const [blockDay, setBlockDay] = useState<WeeklyCodingBlock['day']>('Sat');
  const [blockTitle, setBlockTitle] = useState('');
  const [blockType, setBlockType] = useState<'Fixed' | 'Flexible'>('Fixed');
  const [blockTime, setBlockTime] = useState('09:00 – 11:00');
  const [blockHours, setBlockHours] = useState('2');

  const [noteTitle, setNoteTitle] = useState('');
  const [noteLang, setNoteLang] = useState('TypeScript');
  const [noteSummary, setNoteSummary] = useState('');
  const [noteSnippet, setNoteSnippet] = useState('');

  const syncPlatformProfile = async (platform: PracticePlatform, overrideUsername?: string) => {
    const handle = (overrideUsername ?? usernames[platform]).trim();
    if (!handle) {
      setSyncErrors((prev) => ({ ...prev, [platform]: `Enter your ${platform} username first.` }));
      return;
    }

    setSyncing((prev) => ({ ...prev, [platform]: true }));
    setSyncErrors((prev) => ({ ...prev, [platform]: undefined }));

    try {
      const res = await fetch(
        `/api/coding/platform-profile?platform=${encodeURIComponent(platform)}&username=${encodeURIComponent(
          handle
        )}`
      );
      const body = (await res.json()) as ConnectedPlatformAccount & { error?: string };
      if (!res.ok) {
        throw new Error(body.error || `Unable to sync ${platform} profile.`);
      }

      updateData((prev) => ({
        ...prev,
        coding: {
          ...prev.coding,
          platformAccounts: {
            ...prev.coding.platformAccounts,
            [platform]: body,
          },
        },
      }));
      showToast(`${platform} connected for @${body.username}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Failed to connect ${platform}.`;
      setSyncErrors((prev) => ({ ...prev, [platform]: msg }));
    } finally {
      setSyncing((prev) => ({ ...prev, [platform]: false }));
    }
  };

  const disconnectPlatform = (platform: PracticePlatform) => {
    updateData((prev) => {
      const nextAccounts = { ...prev.coding.platformAccounts };
      delete nextAccounts[platform];
      return {
        ...prev,
        coding: { ...prev.coding, platformAccounts: nextAccounts },
      };
    });
    setUsernames((prev) => ({ ...prev, [platform]: '' }));
    setSyncErrors((prev) => ({ ...prev, [platform]: undefined }));
    showToast(`${platform} disconnected`);
  };

  const importRecentToLog = (account: ConnectedPlatformAccount) => {
    const existingKeys = new Set(
      data.coding.practiceRecords.map((r) => `${r.platform}:${r.problemTitle.toLowerCase()}`)
    );
    const additions: CodingPracticeRecord[] = account.recentSolved
      .filter((p) => !existingKeys.has(`${account.platform}:${p.title.toLowerCase()}`))
      .map((p, idx) => ({
        id: `sync-${account.platform}-${Date.now()}-${idx}`,
        platform: account.platform,
        problemTitle: p.title,
        difficulty: p.difficulty,
        topic: p.topic,
        status: 'Solved',
        date: p.date,
      }));

    if (additions.length === 0) {
      showToast('All recent solved problems are already in your log');
      return;
    }

    updateData((prev) => ({
      ...prev,
      coding: {
        ...prev.coding,
        practiceRecords: [...additions, ...prev.coding.practiceRecords],
      },
    }));
    showToast(`Imported ${additions.length} solved problems from ${account.platform}`);
  };

  const addCodingGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    updateData((prev) => ({
      ...prev,
      coding: {
        ...prev.coding,
        goals: [
          {
            id: `cg-${Date.now()}`,
            title: goalTitle.trim(),
            targetDate: goalDate,
            progress: 0,
            category: goalCategory.trim() || 'General',
          },
          ...prev.coding.goals,
        ],
      },
    }));
    setGoalTitle('');
    showToast('Coding goal added');
  };

  const deleteCodingGoal = (id: string) => {
    const target = data.coding.goals.find((g) => g.id === id);
    updateData((prev) => ({
      ...prev,
      coding: { ...prev.coding, goals: prev.coding.goals.filter((g) => g.id !== id) },
    }));
    if (target) {
      archiveToBin({
        domain: 'Coding',
        kind: 'coding_goal',
        itemLabel: 'Coding Goal',
        title: target.title,
        summary: `${target.category} · ${target.progress}%`,
        payload: target,
      });
    }
  };

  const addLearningTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!learnLang.trim() || !learnTopic.trim()) return;
    updateData((prev) => ({
      ...prev,
      coding: {
        ...prev.coding,
        learningTopics: [
          {
            id: `lt-${Date.now()}`,
            language: learnLang.trim(),
            topic: learnTopic.trim(),
            status: 'In Progress',
            progress: 10,
            hoursLogged: 1,
          },
          ...prev.coding.learningTopics,
        ],
      },
    }));
    setLearnLang('');
    setLearnTopic('');
    showToast('Learning topic added');
  };

  const deleteLearningTopic = (id: string) => {
    const target = data.coding.learningTopics.find((t) => t.id === id);
    updateData((prev) => ({
      ...prev,
      coding: {
        ...prev.coding,
        learningTopics: prev.coding.learningTopics.filter((t) => t.id !== id),
      },
    }));
    if (target) {
      archiveToBin({
        domain: 'Coding',
        kind: 'coding_topic',
        itemLabel: 'Learning Topic',
        title: `${target.language} · ${target.topic}`,
        summary: `${target.status} · ${target.progress}%`,
        payload: target,
      });
    }
  };

  const updateTopicProgress = (id: string, progress: number) => {
    const status: LearningStatus =
      progress === 0
        ? 'Not Started'
        : progress >= 95
        ? 'Mastered'
        : progress >= 75
        ? 'Review'
        : 'In Progress';
    updateData((prev) => ({
      ...prev,
      coding: {
        ...prev.coding,
        learningTopics: prev.coding.learningTopics.map((lt) =>
          lt.id === id ? { ...lt, progress, status } : lt
        ),
      },
    }));
  };

  const addPracticeRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prTitle.trim()) return;
    updateData((prev) => ({
      ...prev,
      coding: {
        ...prev.coding,
        practiceRecords: [
          {
            id: `pr-${Date.now()}`,
            platform: prPlatform,
            problemTitle: prTitle.trim(),
            difficulty: prDifficulty.trim() || 'Medium',
            topic: prTopic.trim() || 'General',
            status: prStatus,
            date: formatOffsetDate(0),
          },
          ...prev.coding.practiceRecords,
        ],
      },
    }));
    setPrTitle('');
    setPrTopic('');
    showToast('Practice record saved');
  };

  const deletePracticeRecord = (id: string) => {
    const target = data.coding.practiceRecords.find((r) => r.id === id);
    updateData((prev) => ({
      ...prev,
      coding: {
        ...prev.coding,
        practiceRecords: prev.coding.practiceRecords.filter((r) => r.id !== id),
      },
    }));
    if (target) {
      archiveToBin({
        domain: 'Coding',
        kind: 'coding_practice',
        itemLabel: 'Practice Record',
        title: target.problemTitle,
        summary: `${target.platform} · ${target.difficulty} · ${target.status}`,
        payload: target,
      });
    }
  };

  const toggleProjectMilestone = (projectId: string, milestoneId: string) => {
    updateData((prev) => ({
      ...prev,
      coding: {
        ...prev.coding,
        projects: prev.coding.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                milestones: p.milestones.map((m) =>
                  m.id === milestoneId ? { ...m, completed: !m.completed } : m
                ),
              }
            : p
        ),
      },
    }));
  };

  const addProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) return;
    updateData((prev) => ({
      ...prev,
      coding: {
        ...prev.coding,
        projects: [
          {
            id: `proj-${Date.now()}`,
            name: projName.trim(),
            stack: projStack.trim() || 'TypeScript',
            status: 'Active',
            targetDate: formatOffsetDate(30),
            milestones: projMilestone.trim()
              ? [{ id: `pm-${Date.now()}`, title: projMilestone.trim(), completed: false }]
              : [],
          },
          ...prev.coding.projects,
        ],
      },
    }));
    setProjName('');
    setProjStack('');
    setProjMilestone('');
    showToast('Project created');
  };

  const deleteProject = (id: string) => {
    const target = data.coding.projects.find((p) => p.id === id);
    updateData((prev) => ({
      ...prev,
      coding: { ...prev.coding, projects: prev.coding.projects.filter((p) => p.id !== id) },
    }));
    if (target) {
      archiveToBin({
        domain: 'Coding',
        kind: 'coding_project',
        itemLabel: 'Coding Project',
        title: target.name,
        summary: target.stack,
        payload: target,
      });
    }
  };

  const toggleBlock = (id: string) => {
    updateData((prev) => ({
      ...prev,
      coding: {
        ...prev.coding,
        weeklyPlanner: prev.coding.weeklyPlanner.map((b) =>
          b.id === id ? { ...b, completed: !b.completed } : b
        ),
      },
    }));
  };

  const addPlannerBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockTitle.trim()) return;
    updateData((prev) => ({
      ...prev,
      coding: {
        ...prev.coding,
        weeklyPlanner: [
          ...prev.coding.weeklyPlanner,
          {
            id: `wb-${Date.now()}`,
            day: blockDay,
            title: blockTitle.trim(),
            scheduleType: blockType,
            timeLabel: blockTime.trim() || 'Flexible window',
            hours: Math.max(0.5, Number(blockHours) || 1),
            completed: false,
          },
        ],
      },
    }));
    setBlockTitle('');
    showToast('Weekly block added');
  };

  const deletePlannerBlock = (id: string) => {
    const target = data.coding.weeklyPlanner.find((b) => b.id === id);
    updateData((prev) => ({
      ...prev,
      coding: {
        ...prev.coding,
        weeklyPlanner: prev.coding.weeklyPlanner.filter((b) => b.id !== id),
      },
    }));
    if (target) {
      archiveToBin({
        domain: 'Coding',
        kind: 'coding_planner',
        itemLabel: 'Weekly Coding Block',
        title: `${target.day} · ${target.title}`,
        summary: `${target.scheduleType} · ${target.hours} hrs`,
        payload: target,
      });
    }
  };

  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [editBlockTitle, setEditBlockTitle] = useState('');
  const [editBlockDay, setEditBlockDay] = useState<WeeklyCodingBlock['day']>('Mon');
  const [editBlockType, setEditBlockType] = useState<'Fixed' | 'Flexible'>('Fixed');
  const [editBlockStart, setEditBlockStart] = useState('09:00');
  const [editBlockEnd, setEditBlockEnd] = useState('10:00');
  const [editBlockError, setEditBlockError] = useState<string | null>(null);

  const openEditBlock = (blk: WeeklyCodingBlock) => {
    const parts = (blk.timeLabel || '').split('-').map((s) => s.trim());
    setEditingBlockId(blk.id);
    setEditBlockTitle(blk.title);
    setEditBlockDay(blk.day);
    setEditBlockType(blk.scheduleType);
    setEditBlockStart(parts[0] || '09:00');
    setEditBlockEnd(parts[1] || '10:00');
    setEditBlockError(null);
  };

  const saveEditBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBlockId) return;
    if (!editBlockTitle.trim()) {
      setEditBlockError('Block title is required.');
      return;
    }
    if (!editBlockStart || !editBlockEnd || editBlockEnd <= editBlockStart) {
      setEditBlockError('End time must be later than start time.');
      return;
    }
    const [sh, sm] = editBlockStart.split(':').map(Number);
    const [eh, em] = editBlockEnd.split(':').map(Number);
    const computedHours = Math.max(0.5, Number((((eh * 60 + em) - (sh * 60 + sm)) / 60).toFixed(1)));
    const nextLabel = `${editBlockStart} - ${editBlockEnd}`;

    updateData((prev) => ({
      ...prev,
      coding: {
        ...prev.coding,
        weeklyPlanner: prev.coding.weeklyPlanner.map((b) =>
          b.id === editingBlockId
            ? {
                ...b,
                title: editBlockTitle.trim(),
                day: editBlockDay,
                scheduleType: editBlockType,
                timeLabel: nextLabel,
                hours: computedHours,
              }
            : b
        ),
      },
    }));
    setEditingBlockId(null);
    showToast('Weekly block updated');
  };

  const addCodingNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    updateData((prev) => ({
      ...prev,
      coding: {
        ...prev.coding,
        notes: [
          {
            id: `cn-${Date.now()}`,
            title: noteTitle.trim(),
            language: noteLang.trim() || 'TypeScript',
            summary: noteSummary.trim(),
            snippet: noteSnippet,
            updatedAt: formatOffsetDate(0),
          },
          ...prev.coding.notes,
        ],
      },
    }));
    setNoteTitle('');
    setNoteSummary('');
    setNoteSnippet('');
    showToast('Coding note saved');
  };

  const deleteCodingNote = (id: string) => {
    const target = data.coding.notes.find((n) => n.id === id);
    updateData((prev) => ({
      ...prev,
      coding: { ...prev.coding, notes: prev.coding.notes.filter((n) => n.id !== id) },
    }));
    if (target) {
      archiveToBin({
        domain: 'Coding',
        kind: 'coding_note',
        itemLabel: 'Coding Note',
        title: target.title,
        summary: `${target.language} · Updated ${target.updatedAt}`,
        payload: target,
      });
    }
  };

  const copySnippet = (snippet: string) => {
    navigator.clipboard?.writeText(snippet).catch(() => {});
    showToast('Code snippet copied');
  };

  const weeklyHours = useMemo(
    () => data.coding.dailyHours.reduce((sum, d) => sum + d.hours, 0),
    [data.coding.dailyHours]
  );

  const filteredPractice = useMemo(
    () =>
      data.coding.practiceRecords.filter(
        (r) => platformFilter === 'All' || r.platform === platformFilter
      ),
    [data.coding.practiceRecords, platformFilter]
  );

  const connectedAccountsList = useMemo(
    () =>
      PLATFORMS.map((pl) => data.coding.platformAccounts[pl]).filter(
        (a): a is ConnectedPlatformAccount => Boolean(a)
      ),
    [data.coding.platformAccounts]
  );

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Coding"
        subtitle="Connect LeetCode, Codeforces, and HackerRank usernames for live solved counts & streaks, plus goals, projects, and notes."
      />

      <SegmentedTabs<CodingTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'practice', label: 'Practice & Sync' },
          { value: 'goals', label: 'Goals' },
          { value: 'learning', label: 'Learning' },
          { value: 'projects', label: 'Projects' },
          { value: 'planner', label: 'Weekly Planner' },
          { value: 'analytics', label: 'Analytics' },
          { value: 'notes', label: 'Notes' },
        ]}
      />

      {tab === 'practice' && (
        <div className="space-y-5">
          {/* Live Connected Platforms Section */}
          <div className="space-y-3">
            <div>
              <h2 className="font-heading text-base font-semibold text-[var(--ex-ink)]">
                Connected Coding Platforms
              </h2>
              <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">
                Connect your public username on LeetCode, Codeforces, or HackerRank to display live solved problems and daily streaks.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {PLATFORMS.map((platform, idx) => {
                const account = data.coding.platformAccounts[platform];
                const isSyncing = Boolean(syncing[platform]);
                const errText = syncErrors[platform];
                const tone = idx === 0 ? 'sage' : idx === 1 ? 'pale' : 'lavender';
                const showRecent = Boolean(expandedSolved[platform]);

                return (
                  <Card key={platform} tone={tone} padding="md" className="space-y-3.5 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-heading text-base font-semibold text-[var(--ex-ink)]">
                            {platform}
                          </h3>
                          <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">
                            {account
                              ? `@${account.username}${account.rankLabel ? ` · ${account.rankLabel}` : ''}`
                              : 'Not connected yet'}
                          </p>
                        </div>
                        {account && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Refresh ${platform}`}
                              disabled={isSyncing}
                              onClick={() => syncPlatformProfile(platform, account.username)}
                              className="min-h-[34px] min-w-[34px] rounded-lg bg-[var(--ex-surface)]/80 border border-[var(--ex-border)] flex items-center justify-center text-[var(--ex-ink-secondary)] hover:text-[var(--ex-ink)] cursor-pointer disabled:opacity-50"
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                            </button>
                            <button
                              type="button"
                              aria-label={`Disconnect ${platform}`}
                              onClick={() => disconnectPlatform(platform)}
                              className="min-h-[34px] min-w-[34px] rounded-lg bg-[var(--ex-surface)]/80 border border-[var(--ex-border)] flex items-center justify-center text-[var(--ex-ink-muted)] hover:text-[var(--ex-negative)] cursor-pointer"
                            >
                              <Unlink className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {!account ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            syncPlatformProfile(platform);
                          }}
                          className="space-y-2.5"
                        >
                          <input
                            aria-label={`${platform} username`}
                            value={usernames[platform]}
                            onChange={(e) =>
                              setUsernames((prev) => ({ ...prev, [platform]: e.target.value }))
                            }
                            placeholder={`Enter ${platform} username`}
                            className={`${inputClass} bg-[var(--ex-surface)]`}
                          />
                          <Button type="submit" size="sm" disabled={isSyncing} className="w-full">
                            <Link2 className="w-3.5 h-3.5" />
                            {isSyncing ? 'Connecting...' : `Connect ${platform}`}
                          </Button>
                        </form>
                      ) : (
                        <div className="space-y-3">
                          <div className="grid grid-cols-3 gap-2 pt-1">
                            <div>
                              <p className="text-[11px] text-[var(--ex-ink-secondary)]">Solved</p>
                              <p className="font-heading text-xl font-semibold tabular-nums text-[var(--ex-ink)]">
                                {account.totalSolved}
                              </p>
                            </div>
                            <div>
                              <p className="text-[11px] text-[var(--ex-ink-secondary)] inline-flex items-center gap-1">
                                <Flame className="w-3 h-3 text-[var(--ex-warning)]" /> Streak
                              </p>
                              <p className="font-heading text-xl font-semibold tabular-nums text-[var(--ex-ink)]">
                                {account.currentStreak}d
                              </p>
                            </div>
                            <div>
                              <p className="text-[11px] text-[var(--ex-ink-secondary)]">Best / Active</p>
                              <p className="font-heading text-sm font-semibold tabular-nums text-[var(--ex-ink)] mt-1">
                                {account.longestStreak}d · {account.activeDays}d
                              </p>
                            </div>
                          </div>

                          {account.breakdown.length > 0 && (
                            <div className="pt-2 border-t border-[var(--ex-border)] flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums text-[var(--ex-ink-secondary)]">
                              {account.breakdown.map((b) => (
                                <span key={b.label}>
                                  {b.label}: <strong className="text-[var(--ex-ink)]">{b.count}</strong>
                                </span>
                              ))}
                            </div>
                          )}

                          {account.recentSolved.length > 0 && (
                            <div className="pt-2 border-t border-[var(--ex-border)] space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedSolved((prev) => ({
                                      ...prev,
                                      [platform]: !prev[platform],
                                    }))
                                  }
                                  className="text-xs font-medium text-[var(--ex-primary)] cursor-pointer hover:underline"
                                >
                                  {showRecent
                                    ? 'Hide recent solved'
                                    : `View ${account.recentSolved.length} solved problems`}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => importRecentToLog(account)}
                                  className="text-xs font-medium text-[var(--ex-ink-secondary)] hover:text-[var(--ex-ink)] inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Download className="w-3 h-3" /> Import
                                </button>
                              </div>

                              {showRecent && (
                                <div className="max-h-44 overflow-y-auto divide-y divide-[var(--ex-border)] pt-1">
                                  {account.recentSolved.map((item, i) => (
                                    <div key={`${item.title}-${i}`} className="py-1.5 text-xs">
                                      <p className="font-medium text-[var(--ex-ink)] truncate">
                                        {item.title}
                                      </p>
                                      <p className="text-[11px] text-[var(--ex-ink-muted)] tabular-nums">
                                        {item.difficulty} · {item.date}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {errText && (
                        <p className="text-xs text-[var(--ex-negative)] leading-relaxed">{errText}</p>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Filter & Manual Practice Log */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {(['All', ...PLATFORMS] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlatformFilter(p)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  platformFilter === p
                    ? 'bg-[var(--ex-primary)] text-[var(--ex-primary-ink)]'
                    : 'bg-[var(--ex-surface)] border border-[var(--ex-border)] text-[var(--ex-ink-secondary)]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <Card padding="md" className="lg:col-span-2">
              <h2 className="font-heading text-base font-semibold mb-4">
                Practice Log ({filteredPractice.length})
              </h2>
              {filteredPractice.length === 0 ? (
                <EmptyState
                  title="No practice records"
                  description="Connect your platform username above or log problems manually."
                />
              ) : (
                <div className="divide-y divide-[var(--ex-border)]">
                  {filteredPractice.map((rec) => (
                    <div
                      key={rec.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--ex-ink)] truncate">
                          {rec.problemTitle}
                        </p>
                        <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                          {rec.platform} · {rec.difficulty} · {rec.topic} · {rec.date}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-xs font-medium ${
                            rec.status === 'Solved'
                              ? 'text-[var(--ex-positive)]'
                              : rec.status === 'Review'
                              ? 'text-[var(--ex-warning)]'
                              : 'text-[var(--ex-ink-muted)]'
                          }`}
                        >
                          {rec.status}
                        </span>
                        <button
                          type="button"
                          aria-label={`Delete ${rec.problemTitle}`}
                          onClick={() => deletePracticeRecord(rec.id)}
                          className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-[var(--ex-ink-muted)] hover:text-[var(--ex-negative)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card tone="sage" padding="md">
              <h2 className="font-heading text-base font-semibold mb-4">Log Practice Problem</h2>
              <form onSubmit={addPracticeRecord} className="space-y-3">
                <div>
                  <label className={labelClass} htmlFor="pr-plat">
                    Platform
                  </label>
                  <SelectField
                    id="pr-plat"
                    value={prPlatform}
                    onChange={(v) => setPrPlatform(v as PracticePlatform)}
                    options={PLATFORMS.map((pl) => ({ value: pl, label: pl }))}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="pr-title">
                    Problem title
                  </label>
                  <input
                    id="pr-title"
                    required
                    value={prTitle}
                    onChange={(e) => setPrTitle(e.target.value)}
                    placeholder="e.g., Network Delay Time"
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={labelClass} htmlFor="pr-diff">
                      Difficulty / Rating
                    </label>
                    <input
                      id="pr-diff"
                      value={prDifficulty}
                      onChange={(e) => setPrDifficulty(e.target.value)}
                      placeholder="Medium / 1400"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="pr-stat">
                      Status
                    </label>
                    <SelectField
                      id="pr-stat"
                      value={prStatus}
                      onChange={(v) => setPrStatus(v as CodingPracticeRecord['status'])}
                      options={[
                        { value: 'Solved', label: 'Solved' },
                        { value: 'Attempted', label: 'Attempted' },
                        { value: 'Review', label: 'Review' },
                      ]}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelClass} htmlFor="pr-topic">
                    Topic
                  </label>
                  <input
                    id="pr-topic"
                    value={prTopic}
                    onChange={(e) => setPrTopic(e.target.value)}
                    placeholder="e.g., Graphs, DP, Trees"
                    className={inputClass}
                  />
                </div>
                <Button type="submit" className="w-full">
                  Log problem
                </Button>
              </form>
            </Card>
          </div>
        </div>
      )}

      {tab === 'goals' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-3.5">
            {data.coding.goals.length === 0 ? (
              <EmptyState
                title="No coding goals yet"
                description="Set focused milestones for languages, algorithms, or shipping projects."
              />
            ) : (
              data.coding.goals.map((g, idx) => (
                <Card key={g.id} tone={idx === 0 ? 'pale' : 'default'} padding="md" className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-heading text-base font-semibold">{g.title}</h2>
                      <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                        {g.category} · Target {g.targetDate}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-semibold tabular-nums text-[var(--ex-primary)]">
                        {g.progress}%
                      </span>
                      <button
                        type="button"
                        aria-label={`Delete ${g.title}`}
                        onClick={() => deleteCodingGoal(g.id)}
                        className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-[var(--ex-ink-muted)] hover:text-[var(--ex-negative)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <ProgressBar value={g.progress} max={100} />
                </Card>
              ))
            )}
          </div>

          <Card tone="sage" padding="md">
            <h2 className="font-heading text-base font-semibold mb-4">Add Coding Goal</h2>
            <form onSubmit={addCodingGoal} className="space-y-3.5">
              <div>
                <label className={labelClass} htmlFor="cg-title">
                  Goal
                </label>
                <input
                  id="cg-title"
                  required
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="e.g., Master dynamic programming patterns"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="cg-cat">
                  Area
                </label>
                <input
                  id="cg-cat"
                  value={goalCategory}
                  onChange={(e) => setGoalCategory(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="cg-date">
                  Target date
                </label>
                <DatePickerField
                  id="cg-date"
                  value={goalDate}
                  onChange={(d) => d && setGoalDate(d)}
                  align="right"
                />
              </div>
              <Button type="submit" className="w-full">
                Save goal
              </Button>
            </form>
          </Card>
        </div>
      )}

      {tab === 'learning' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card padding="md" className="lg:col-span-2">
            <h2 className="font-heading text-base font-semibold mb-4">
              Languages & Learning Topics
            </h2>
            <div className="divide-y divide-[var(--ex-border)]">
              {data.coding.learningTopics.map((lt) => (
                <div key={lt.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[var(--ex-ink)]">
                        {lt.language} · {lt.topic}
                      </p>
                      <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                        {lt.status} · {lt.hoursLogged} hrs logged
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-semibold tabular-nums text-[var(--ex-primary)]">
                        {lt.progress}%
                      </span>
                      <button
                        type="button"
                        aria-label={`Delete ${lt.topic}`}
                        onClick={() => deleteLearningTopic(lt.id)}
                        className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-[var(--ex-ink-muted)] hover:text-[var(--ex-negative)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    aria-label={`Progress for ${lt.topic}`}
                    min={0}
                    max={100}
                    step={5}
                    value={lt.progress}
                    onChange={(e) => updateTopicProgress(lt.id, Number(e.target.value))}
                    className="w-full accent-[var(--ex-primary)]"
                  />
                </div>
              ))}
            </div>
          </Card>

          <Card tone="pale" padding="md">
            <h2 className="font-heading text-base font-semibold mb-4">Track New Topic</h2>
            <form onSubmit={addLearningTopic} className="space-y-3.5">
              <div>
                <label className={labelClass} htmlFor="lt-lang">
                  Language or domain
                </label>
                <input
                  id="lt-lang"
                  required
                  value={learnLang}
                  onChange={(e) => setLearnLang(e.target.value)}
                  placeholder="e.g., Rust, Python, SQL"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="lt-topic">
                  Topic
                </label>
                <input
                  id="lt-topic"
                  required
                  value={learnTopic}
                  onChange={(e) => setLearnTopic(e.target.value)}
                  placeholder="e.g., Async traits and channels"
                  className={inputClass}
                />
              </div>
              <p className="text-xs text-[var(--ex-ink-muted)]">
                Statuses cycle automatically across {LEARNING_STATUSES.join(' · ')}.
              </p>
              <Button type="submit" className="w-full">
                Add topic
              </Button>
            </form>
          </Card>
        </div>
      )}

      {tab === 'projects' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4">
            {data.coding.projects.map((proj) => {
              const done = proj.milestones.filter((m) => m.completed).length;
              const pct = proj.milestones.length ? Math.round((done / proj.milestones.length) * 100) : 0;
              return (
                <Card key={proj.id} tone="pale" padding="md" className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-heading text-base font-semibold">{proj.name}</h2>
                      <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                        {proj.stack} · {proj.status} · Target {proj.targetDate}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-semibold tabular-nums">{pct}%</span>
                      <button
                        type="button"
                        aria-label={`Delete ${proj.name}`}
                        onClick={() => deleteProject(proj.id)}
                        className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-[var(--ex-ink-muted)] hover:text-[var(--ex-negative)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <ProgressBar value={pct} max={100} />
                  <div className="divide-y divide-[var(--ex-border)] pt-1">
                    {proj.milestones.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleProjectMilestone(proj.id, m.id)}
                        className="w-full py-2.5 flex items-center gap-3 text-left cursor-pointer"
                      >
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            m.completed
                              ? 'bg-[var(--ex-primary)] border-[var(--ex-primary)] text-white'
                              : 'border-[var(--ex-border-strong)] bg-[var(--ex-surface)]'
                          }`}
                        >
                          {m.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                        </span>
                        <span
                          className={`text-sm ${
                            m.completed ? 'line-through text-[var(--ex-ink-muted)]' : 'text-[var(--ex-ink)]'
                          }`}
                        >
                          {m.title}
                        </span>
                      </button>
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>

          <Card padding="md">
            <h2 className="font-heading text-base font-semibold mb-4">Add Project</h2>
            <form onSubmit={addProject} className="space-y-3.5">
              <div>
                <label className={labelClass} htmlFor="pj-name">
                  Project name
                </label>
                <input
                  id="pj-name"
                  required
                  value={projName}
                  onChange={(e) => setProjName(e.target.value)}
                  placeholder="e.g., Local Markdown Sync"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="pj-stack">
                  Tech stack
                </label>
                <input
                  id="pj-stack"
                  value={projStack}
                  onChange={(e) => setProjStack(e.target.value)}
                  placeholder="Go · SQLite · React"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="pj-ms">
                  First milestone
                </label>
                <input
                  id="pj-ms"
                  value={projMilestone}
                  onChange={(e) => setProjMilestone(e.target.value)}
                  placeholder="Core schema & unit tests"
                  className={inputClass}
                />
              </div>
              <Button type="submit" className="w-full">
                Create project
              </Button>
            </form>
          </Card>
        </div>
      )}

      {tab === 'planner' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card padding="md" className="lg:col-span-2">
            <h2 className="font-heading text-base font-semibold mb-4">
              Fixed & Flexible Weekly Schedule
            </h2>
            <div className="divide-y divide-[var(--ex-border)]">
              {data.coding.weeklyPlanner.map((blk) => (
                <div
                  key={blk.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-center gap-3"
                >
                  <button
                    type="button"
                    onClick={() => toggleBlock(blk.id)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        blk.completed
                          ? 'bg-[var(--ex-primary)] border-[var(--ex-primary)] text-white'
                          : 'border-[var(--ex-border-strong)]'
                      }`}
                    >
                      {blk.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium ${
                          blk.completed ? 'line-through text-[var(--ex-ink-muted)]' : 'text-[var(--ex-ink)]'
                        }`}
                      >
                        {blk.day} · {blk.title}
                      </p>
                      <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                        {blk.scheduleType} · {blk.timeLabel} · {blk.hours} hrs
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label={`Edit ${blk.title}`}
                    onClick={() => openEditBlock(blk)}
                    className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-[var(--ex-ink-muted)] hover:text-[var(--ex-ink)] cursor-pointer shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${blk.title}`}
                    onClick={() => deletePlannerBlock(blk.id)}
                    className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-[var(--ex-ink-muted)] hover:text-[var(--ex-negative)] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </Card>

          <Card tone="sand" padding="md">
            <h2 className="font-heading text-base font-semibold mb-4">Schedule Block</h2>
            <form onSubmit={addPlannerBlock} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelClass} htmlFor="wb-day">
                    Day
                  </label>
                  <SelectField
                    id="wb-day"
                    value={blockDay}
                    onChange={(v) => setBlockDay(v as WeeklyCodingBlock['day'])}
                    options={DAYS.map((d) => ({ value: d, label: d }))}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="wb-type">
                    Schedule type
                  </label>
                  <SelectField
                    id="wb-type"
                    value={blockType}
                    onChange={(v) => setBlockType(v as 'Fixed' | 'Flexible')}
                    options={[
                      { value: 'Fixed', label: 'Fixed' },
                      { value: 'Flexible', label: 'Flexible' },
                    ]}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass} htmlFor="wb-title">
                  Session focus
                </label>
                <input
                  id="wb-title"
                  required
                  value={blockTitle}
                  onChange={(e) => setBlockTitle(e.target.value)}
                  placeholder="e.g., System Design Reading"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelClass} htmlFor="wb-time">
                    Time / Window
                  </label>
                  <input
                    id="wb-time"
                    value={blockTime}
                    onChange={(e) => setBlockTime(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="wb-hrs">
                    Hours
                  </label>
                  <input
                    id="wb-hrs"
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={blockHours}
                    onChange={(e) => setBlockHours(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
              <Button type="submit" className="w-full">
                Add to weekly plan
              </Button>
            </form>
          </Card>
        </div>
      )}

      {tab === 'analytics' && (
        <div className="space-y-5">
          {connectedAccountsList.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {connectedAccountsList.map((acc) => (
                <Card key={acc.platform} tone="sage" padding="md" className="space-y-1">
                  <p className="text-xs text-[var(--ex-ink-secondary)]">
                    {acc.platform} · @{acc.username}
                  </p>
                  <p className="font-heading text-2xl font-semibold tabular-nums">
                    {acc.totalSolved} solved
                  </p>
                  <p className="text-xs text-[var(--ex-ink-muted)] tabular-nums">
                    Current streak {acc.currentStreak}d · Best {acc.longestStreak}d
                  </p>
                </Card>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card tone="pale" padding="md" className="space-y-3">
              <h2 className="font-heading text-base font-semibold">Coding Hours (Past 7 Days)</h2>
              <p className="text-xs text-[var(--ex-ink-secondary)] tabular-nums">
                Total {weeklyHours.toFixed(1)} hours · Average {(weeklyHours / 7).toFixed(1)} hrs/day
              </p>
              <SimpleBarChart
                data={data.coding.dailyHours.map((d) => ({
                  label: d.date.slice(5),
                  value: d.hours,
                }))}
                accentColor="var(--chart-mint)"
                unit="h"
              />
            </Card>

            <Card padding="md" className="space-y-3">
              <h2 className="font-heading text-base font-semibold">
                {connectedAccountsList.length > 0
                  ? 'Solved Problems by Platform (Synced + Logged)'
                  : 'Practice Problems by Platform'}
              </h2>
              <p className="text-xs text-[var(--ex-ink-secondary)] tabular-nums">
                {data.coding.practiceRecords.filter((r) => r.status === 'Solved').length} manually
                logged · {connectedAccountsList.reduce((s, a) => s + a.totalSolved, 0)} synced via
                connected accounts
              </p>
              <SimpleBarChart
                data={[
                  {
                    label: 'LeetCode',
                    value:
                      data.coding.platformAccounts.LeetCode?.totalSolved ??
                      data.coding.practiceRecords.filter((r) => r.platform === 'LeetCode').length,
                    color: 'var(--chart-sand)',
                  },
                  {
                    label: 'Codeforces',
                    value:
                      data.coding.platformAccounts.Codeforces?.totalSolved ??
                      data.coding.practiceRecords.filter((r) => r.platform === 'Codeforces').length,
                    color: 'var(--chart-mist)',
                  },
                  {
                    label: 'HackerRank',
                    value:
                      data.coding.platformAccounts.HackerRank?.totalSolved ??
                      data.coding.practiceRecords.filter((r) => r.platform === 'HackerRank').length,
                    color: 'var(--chart-sage)',
                  },
                ]}
              />
            </Card>
          </div>
        </div>
      )}

      {tab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4">
            {data.coding.notes.map((n) => (
              <Card key={n.id} padding="md" className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-base font-semibold">{n.title}</h2>
                    <p className="text-xs text-[var(--ex-ink-muted)] mt-0.5 tabular-nums">
                      {n.language} · Updated {n.updatedAt}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {n.snippet && (
                      <Button variant="secondary" size="sm" onClick={() => copySnippet(n.snippet)}>
                        <Copy className="w-3.5 h-3.5" /> Copy
                      </Button>
                    )}
                    <button
                      type="button"
                      aria-label={`Delete ${n.title}`}
                      onClick={() => deleteCodingNote(n.id)}
                      className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[var(--ex-ink-muted)] hover:text-[var(--ex-negative)] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {n.summary && (
                  <p className="text-sm text-[var(--ex-ink-secondary)] leading-relaxed">{n.summary}</p>
                )}
                {n.snippet && (
                  <pre className="p-4 rounded-xl bg-[var(--ex-canvas)] border border-[var(--ex-border)] text-xs font-mono overflow-x-auto leading-relaxed text-[var(--ex-ink)]">
                    <code>{n.snippet}</code>
                  </pre>
                )}
              </Card>
            ))}
          </div>

          <Card tone="lavender" padding="md">
            <h2 className="font-heading text-base font-semibold mb-4">Add Coding Note</h2>
            <form onSubmit={addCodingNote} className="space-y-3">
              <div>
                <label className={labelClass} htmlFor="cn-title">
                  Title
                </label>
                <input
                  id="cn-title"
                  required
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="e.g., Binary Search Lower Bound"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="cn-lang">
                  Language
                </label>
                <input
                  id="cn-lang"
                  value={noteLang}
                  onChange={(e) => setNoteLang(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="cn-sum">
                  Key explanation
                </label>
                <textarea
                  id="cn-sum"
                  rows={2}
                  value={noteSummary}
                  onChange={(e) => setNoteSummary(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="cn-snip">
                  Code snippet
                </label>
                <textarea
                  id="cn-snip"
                  rows={4}
                  value={noteSnippet}
                  onChange={(e) => setNoteSnippet(e.target.value)}
                  placeholder="Paste clean reusable snippet"
                  className={`${inputClass} font-mono text-xs`}
                />
              </div>
              <Button type="submit" className="w-full">
                <Plus className="w-4 h-4" /> Save note
              </Button>
            </form>
          </Card>
        </div>
      )}

      <ModalSheet
        open={Boolean(editingBlockId)}
        onClose={() => setEditingBlockId(null)}
        title="Edit Weekly Block"
        subtitle="Update your scheduled coding block."
      >
        <form onSubmit={saveEditBlock} className="space-y-3.5">
          {editBlockError && (
            <p className="text-xs text-[var(--ex-negative)]">{editBlockError}</p>
          )}
          <div>
            <label className={labelClass} htmlFor="edit-wb-title">
              Title
            </label>
            <input
              id="edit-wb-title"
              type="text"
              required
              value={editBlockTitle}
              onChange={(e) => setEditBlockTitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className={labelClass} htmlFor="edit-wb-day">
                Day
              </label>
              <SelectField
                id="edit-wb-day"
                value={editBlockDay}
                onChange={(v) => setEditBlockDay(v as WeeklyCodingBlock['day'])}
                options={DAYS.map((d) => ({ value: d, label: d }))}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="edit-wb-type">
                Schedule type
              </label>
              <SelectField
                id="edit-wb-type"
                value={editBlockType}
                onChange={(v) => setEditBlockType(v as 'Fixed' | 'Flexible')}
                options={[
                  { value: 'Fixed', label: 'Fixed' },
                  { value: 'Flexible', label: 'Flexible' },
                ]}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className={labelClass} htmlFor="edit-wb-start">
                Start time
              </label>
              <input
                id="edit-wb-start"
                type="time"
                required
                value={editBlockStart}
                onChange={(e) => setEditBlockStart(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="edit-wb-end">
                End time
              </label>
              <input
                id="edit-wb-end"
                type="time"
                required
                value={editBlockEnd}
                onChange={(e) => setEditBlockEnd(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setEditingBlockId(null)}>
              Cancel
            </Button>
            <Button type="submit">Save changes</Button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
};
