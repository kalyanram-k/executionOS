import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiFetch, getAccessToken } from '../services/apiClient';

export interface SyncStatusSnapshot {
  state: 'idle' | 'syncing' | 'offline' | 'error';
  pendingCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
}
import {
  AppSection,
  CalendarEvent,
  CodingGoal,
  CodingNote,
  CodingPracticeRecord,
  CodingProject,
  CurrencyPair,
  DashboardWidgetId,
  DeletedRecord,
  DeletedRecordDomain,
  DeletedRecordKind,
  ExecutionWorkspaceData,
  GoalItem,
  LearningTopic,
  NoteItem,
  NutritionEntry,
  TaskItem,
  TradeJournalEntry,
  WeeklyCodingBlock,
  WeightEntry,
  WorkoutExercise,
  WorkoutLogEntry,
} from '../types/execution';
import {
  createEmptyWorkspaceData,
} from '../data/sampleData';
import { formatOffsetDate } from '../utils/date';

const STORAGE_KEY = 'execution_workspace_v1';
const DATA_MODE_KEY = 'execution_data_mode_v1';

export type DataSourceMode = 'sample' | 'custom';

interface ToastMessage {
  id: string;
  text: string;
}

export interface AddToBinInput {
  domain: DeletedRecordDomain;
  kind: DeletedRecordKind;
  itemLabel: string;
  title: string;
  summary: string;
  payload: unknown;
}

interface ExecutionContextValue {
  data: ExecutionWorkspaceData;
  dataMode: DataSourceMode;
  activeSection: AppSection;
  setActiveSection: (section: AppSection) => void;
  updateData: (updater: (prev: ExecutionWorkspaceData) => ExecutionWorkspaceData) => void;
  toggleWidgetVisibility: (id: DashboardWidgetId) => void;
  moveWidget: (id: DashboardWidgetId, direction: 'up' | 'down') => void;
  archiveToBin: (item: AddToBinInput) => void;
  restoreFromBin: (binId: string) => void;
  restoreAllFromBin: () => void;
  deletePermanentlyFromBin: (binId: string) => void;
  emptyBin: () => void;
  clearWorkspaceData: () => void;
  toast: ToastMessage | null;
  showToast: (text: string) => void;
  syncStatus: SyncStatusSnapshot;
  triggerSync: () => Promise<void>;
  isLoading: boolean;
  cloudError: string | null;
}

const ExecutionContext = createContext<ExecutionContextValue | null>(null);

function hydrateWorkspace(parsed: ExecutionWorkspaceData): ExecutionWorkspaceData {
  return {
    ...parsed,
    recycleBin: Array.isArray(parsed.recycleBin) ? parsed.recycleBin : [],
    coding: {
      ...parsed.coding,
      platformAccounts: parsed.coding?.platformAccounts || {},
    },
  };
}

function loadInitialData(): { data: ExecutionWorkspaceData; mode: DataSourceMode } {
  return { data: createEmptyWorkspaceData(), mode: 'custom' };
}

function restoreRecordIntoWorkspace(
  prev: ExecutionWorkspaceData,
  record: DeletedRecord
): ExecutionWorkspaceData {
  switch (record.kind) {
    case 'task':
      return { ...prev, tasks: [record.payload as TaskItem, ...prev.tasks] };
    case 'goal':
      return { ...prev, goals: [record.payload as GoalItem, ...prev.goals] };
    case 'gym_exercise':
      return {
        ...prev,
        gym: { ...prev.gym, exercises: [record.payload as WorkoutExercise, ...prev.gym.exercises] },
      };
    case 'gym_workout_log':
      return {
        ...prev,
        gym: {
          ...prev.gym,
          workoutLogs: [record.payload as WorkoutLogEntry, ...prev.gym.workoutLogs],
        },
      };
    case 'gym_nutrition':
      return {
        ...prev,
        gym: {
          ...prev.gym,
          nutritionEntries: [record.payload as NutritionEntry, ...prev.gym.nutritionEntries],
        },
      };
    case 'gym_weight':
      return {
        ...prev,
        gym: {
          ...prev.gym,
          weightEntries: [...prev.gym.weightEntries, record.payload as WeightEntry].sort((a, b) =>
            a.date.localeCompare(b.date)
          ),
        },
      };
    case 'coding_goal':
      return {
        ...prev,
        coding: { ...prev.coding, goals: [record.payload as CodingGoal, ...prev.coding.goals] },
      };
    case 'coding_topic':
      return {
        ...prev,
        coding: {
          ...prev.coding,
          learningTopics: [record.payload as LearningTopic, ...prev.coding.learningTopics],
        },
      };
    case 'coding_practice':
      return {
        ...prev,
        coding: {
          ...prev.coding,
          practiceRecords: [record.payload as CodingPracticeRecord, ...prev.coding.practiceRecords],
        },
      };
    case 'coding_project':
      return {
        ...prev,
        coding: {
          ...prev.coding,
          projects: [record.payload as CodingProject, ...prev.coding.projects],
        },
      };
    case 'coding_planner':
      return {
        ...prev,
        coding: {
          ...prev.coding,
          weeklyPlanner: [...prev.coding.weeklyPlanner, record.payload as WeeklyCodingBlock],
        },
      };
    case 'coding_note':
      return {
        ...prev,
        coding: { ...prev.coding, notes: [record.payload as CodingNote, ...prev.coding.notes] },
      };
    case 'trading_pair': {
      const pair = { ...(record.payload as CurrencyPair), active: prev.trading.pairs.length === 0 };
      return {
        ...prev,
        trading: { ...prev.trading, pairs: [...prev.trading.pairs, pair] },
      };
    }
    case 'trading_trade':
      return {
        ...prev,
        trading: {
          ...prev.trading,
          journal: [record.payload as TradeJournalEntry, ...prev.trading.journal],
        },
      };
    case 'calendar_event':
      return {
        ...prev,
        calendarEvents: [record.payload as CalendarEvent, ...prev.calendarEvents],
      };
    case 'notepad_note': {
      const restored = { ...(record.payload as NoteItem), trashed: false };
      const exists = prev.notepad.notes.some((n) => n.id === restored.id);
      return {
        ...prev,
        notepad: {
          ...prev.notepad,
          notes: exists
            ? prev.notepad.notes.map((n) => (n.id === restored.id ? restored : n))
            : [restored, ...prev.notepad.notes],
        },
      };
    }
    default:
      return prev;
  }
}

export const ExecutionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = loadInitialData();
  const [data, setData] = useState<ExecutionWorkspaceData>(initial.data);
  const [dataMode, setDataMode] = useState<DataSourceMode>(initial.mode);
  const [activeSection, setActiveSectionState] = useState<AppSection>(
    initial.data.settings.general.defaultLanding || AppSection.Dashboard
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatusSnapshot>({
    state: 'idle',
    pendingCount: 0,
    lastSyncedAt: null,
    lastError: null,
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [cloudError, setCloudError] = useState<string | null>(null);

  useEffect(() => {
    // Hydrate from Supabase cloud API when authenticated
    void (async () => {
      try {
        const token = await getAccessToken();
        if (token) {
          setIsLoading(true);
          setCloudError(null);
          const res = await apiFetch('/api/workspace');
          if (!res.ok) {
            throw new Error(`Failed to load workspace (${res.status})`);
          }
          const cloud = await res.json();
          setData((prev) =>
            hydrateWorkspace({
              ...prev,
              tasks: cloud.tasks ?? [],
              goals: cloud.goals ?? [],
              calendarEvents: cloud.calendarEvents ?? [],
              gym: {
                ...prev.gym,
                exercises: cloud.workoutExercises ?? [],
                workoutLogs: cloud.workoutLogs ?? [],
                weightEntries: cloud.weightEntries ?? [],
                nutritionEntries: cloud.nutritionEntries ?? [],
              },
              coding: {
                ...prev.coding,
                goals: cloud.codingGoals ?? [],
                learningTopics: cloud.learningTopics ?? [],
                practiceRecords: cloud.codingPractices ?? [],
                projects: cloud.codingProjects ?? [],
                weeklyPlanner: cloud.weeklyCodingBlocks ?? [],
                notes: cloud.codingNotes ?? [],
              },
              trading: {
                ...prev.trading,
                pairs: cloud.tradingPairs ?? [],
                strategies: cloud.tradingStrategies ?? [],
                journal: cloud.tradeJournal ?? [],
              },
              notepad: {
                ...prev.notepad,
                notes: cloud.notes ?? [],
              },
              dashboardWidgets:
                Array.isArray(cloud.settings?.dashboardWidgets) && cloud.settings.dashboardWidgets.length > 0
                  ? cloud.settings.dashboardWidgets
                  : prev.dashboardWidgets,
              settings: {
                ...prev.settings,
                ...(cloud.settings?.preferences ?? {}),
              },
            })
          );
          setDataMode('custom');
        }
      } catch (err) {
        setCloudError(err instanceof Error ? err.message : 'Failed to load cloud workspace');
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const showToast = useCallback((text: string) => {
    const id = String(Date.now());
    setToast({ id, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3000);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const { theme, accent } = data.settings.appearance;
    root.setAttribute('data-accent', accent);

    const applyTheme = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark = theme === 'dark' || (theme === 'system' && prefersDark);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();
    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', applyTheme);
      return () => mq.removeEventListener('change', applyTheme);
    }
  }, [data.settings.appearance]);

  const triggerSync = useCallback(async () => {
    setSyncStatus((prev) => ({ ...prev, lastSyncedAt: new Date().toISOString() }));
  }, []);

  const setActiveSection = useCallback((section: AppSection) => {
    setActiveSectionState(section);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const persistDiff = useCallback(
    async (prev: ExecutionWorkspaceData, next: ExecutionWorkspaceData) => {
      const token = await getAccessToken();
      if (!token) {
        const msg = 'Sign in required to save changes to Supabase.';
        setCloudError(msg);
        showToast(msg);
        return;
      }

      const syncCollection = async <T extends { id: string }>(
        entityType: string,
        oldList: T[],
        newList: T[]
      ) => {
        const oldMap = new Map(oldList.map((item) => [item.id, item]));
        const newMap = new Map(newList.map((item) => [item.id, item]));

        for (const item of newList) {
          const prevItem = oldMap.get(item.id);
          if (!prevItem || JSON.stringify(prevItem) !== JSON.stringify(item)) {
            const res = await apiFetch(`/api/workspace/${entityType}`, {
              method: 'POST',
              body: JSON.stringify({ id: item.id, payload: item }),
            });
            if (!res.ok) {
              throw new Error(`Failed to save ${entityType} (${res.status})`);
            }
          }
        }

        for (const oldItem of oldList) {
          if (!newMap.has(oldItem.id)) {
            const res = await apiFetch(`/api/workspace/${entityType}/${encodeURIComponent(oldItem.id)}`, {
              method: 'DELETE',
            });
            if (!res.ok && res.status !== 404) {
              throw new Error(`Failed to delete ${entityType} (${res.status})`);
            }
          }
        }
      };

      try {
        setCloudError(null);
        await syncCollection('task', prev.tasks, next.tasks);
        await syncCollection('goal', prev.goals, next.goals);
        await syncCollection('calendarEvent', prev.calendarEvents, next.calendarEvents);
        await syncCollection('workoutExercise', prev.gym.exercises, next.gym.exercises);
        await syncCollection('workoutLog', prev.gym.workoutLogs, next.gym.workoutLogs);
        await syncCollection('weightEntry', prev.gym.weightEntries, next.gym.weightEntries);
        await syncCollection('nutritionEntry', prev.gym.nutritionEntries, next.gym.nutritionEntries);
        await syncCollection('codingGoal', prev.coding.goals, next.coding.goals);
        await syncCollection('learningTopic', prev.coding.learningTopics, next.coding.learningTopics);
        await syncCollection('codingPractice', prev.coding.practiceRecords, next.coding.practiceRecords);
        await syncCollection('codingProject', prev.coding.projects, next.coding.projects);
        await syncCollection('weeklyCodingBlock', prev.coding.weeklyPlanner, next.coding.weeklyPlanner);
        await syncCollection('codingNote', prev.coding.notes, next.coding.notes);
        await syncCollection('tradingPair', prev.trading.pairs, next.trading.pairs);
        await syncCollection('tradingStrategy', prev.trading.strategies, next.trading.strategies);
        await syncCollection('tradeJournalEntry', prev.trading.journal, next.trading.journal);
        await syncCollection('note', prev.notepad.notes, next.notepad.notes);

        if (
          JSON.stringify(prev.dashboardWidgets) !== JSON.stringify(next.dashboardWidgets) ||
          JSON.stringify(prev.settings) !== JSON.stringify(next.settings)
        ) {
          const res = await apiFetch('/api/workspace/settings', {
            method: 'PUT',
            body: JSON.stringify({
              dashboardWidgets: next.dashboardWidgets,
              preferences: next.settings,
            }),
          });
          if (!res.ok) {
            throw new Error(`Failed to save settings (${res.status})`);
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Cloud save failed';
        setCloudError(msg);
        showToast(msg);
      }
    },
    [showToast]
  );

  const updateData = useCallback(
    (updater: (prev: ExecutionWorkspaceData) => ExecutionWorkspaceData) => {
      setData((prev) => {
        const next = updater(prev);
        void persistDiff(prev, next);
        return next;
      });
    },
    [persistDiff]
  );

  const toggleWidgetVisibility = useCallback(
    (id: DashboardWidgetId) => {
      updateData((prev) => ({
        ...prev,
        dashboardWidgets: prev.dashboardWidgets.map((w) =>
          w.id === id ? { ...w, visible: !w.visible } : w
        ),
      }));
    },
    [updateData]
  );

  const moveWidget = useCallback(
    (id: DashboardWidgetId, direction: 'up' | 'down') => {
      updateData((prev) => {
        const list = [...prev.dashboardWidgets];
        const idx = list.findIndex((w) => w.id === id);
        if (idx === -1) return prev;
        const target = direction === 'up' ? idx - 1 : idx + 1;
        if (target < 0 || target >= list.length) return prev;
        const temp = list[idx];
        list[idx] = list[target];
        list[target] = temp;
        return { ...prev, dashboardWidgets: list };
      });
    },
    [updateData]
  );

  const archiveToBin = useCallback(
    (item: AddToBinInput) => {
      const record: DeletedRecord = {
        id: `bin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ...item,
        deletedAt: formatOffsetDate(0),
      };
      setData((prev) => ({
        ...prev,
        recycleBin: [record, ...prev.recycleBin],
      }));
      showToast(`${item.itemLabel} moved to Bin`);
    },
    [showToast]
  );

  const restoreFromBin = useCallback(
    (binId: string) => {
      let restoredTitle = 'Item';
      updateData((prev) => {
        const target = prev.recycleBin.find((r) => r.id === binId);
        if (!target) return prev;
        restoredTitle = target.itemLabel;
        const nextWorkspace = restoreRecordIntoWorkspace(prev, target);
        return {
          ...nextWorkspace,
          recycleBin: nextWorkspace.recycleBin.filter((r) => r.id !== binId),
        };
      });
      showToast(`${restoredTitle} restored`);
    },
    [updateData, showToast]
  );

  const restoreAllFromBin = useCallback(() => {
    updateData((prev) => {
      if (prev.recycleBin.length === 0) return prev;
      let acc = prev;
      for (const rec of [...prev.recycleBin].reverse()) {
        acc = restoreRecordIntoWorkspace(acc, rec);
      }
      return { ...acc, recycleBin: [] };
    });
    showToast('All deleted items restored');
  }, [updateData, showToast]);

  const deletePermanentlyFromBin = useCallback(
    (binId: string) => {
      setData((prev) => ({
        ...prev,
        recycleBin: prev.recycleBin.filter((r) => r.id !== binId),
      }));
      showToast('Permanently deleted');
    },
    [showToast]
  );

  const emptyBin = useCallback(() => {
    updateData((prev) => ({
      ...prev,
      recycleBin: [],
      notepad: {
        ...prev.notepad,
        notes: prev.notepad.notes.filter((n) => !n.trashed),
      },
    }));
    showToast('Recycle Bin emptied');
  }, [updateData, showToast]);

  const clearWorkspaceData = useCallback(() => {
    const blank = createEmptyWorkspaceData();
    setData(blank);
    setDataMode('custom');
    showToast('Workspace cleared for your own records');
  }, [showToast]);

  return (
    <ExecutionContext.Provider
      value={{
        data,
        dataMode,
        activeSection,
        setActiveSection,
        updateData,
        toggleWidgetVisibility,
        moveWidget,
        archiveToBin,
        restoreFromBin,
        restoreAllFromBin,
        deletePermanentlyFromBin,
        emptyBin,
        clearWorkspaceData,
        toast,
        showToast,
        syncStatus,
        triggerSync,
        isLoading,
        cloudError,
      }}
    >
      {children}
    </ExecutionContext.Provider>
  );
};

export function useExecution(): ExecutionContextValue {
  const ctx = useContext(ExecutionContext);
  if (!ctx) throw new Error('useExecution must be used inside ExecutionProvider');
  return ctx;
}
