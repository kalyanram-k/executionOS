import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { localStore } from '../services/localStore';
import { syncEngine, type SyncStatusSnapshot } from '../services/syncEngine';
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
  createSampleWorkspaceData,
  formatOffsetDate,
} from '../data/sampleData';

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
  resetToSampleData: () => void;
  clearWorkspaceData: () => void;
  toast: ToastMessage | null;
  showToast: (text: string) => void;
  syncStatus: SyncStatusSnapshot;
  triggerSync: () => Promise<void>;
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
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const savedMode = localStorage.getItem(DATA_MODE_KEY) as DataSourceMode | null;
    if (raw) {
      const parsed = JSON.parse(raw) as ExecutionWorkspaceData;
      if (parsed && parsed.gym && parsed.coding && parsed.trading && parsed.settings) {
        return { data: hydrateWorkspace(parsed), mode: savedMode || 'sample' };
      }
    }
  } catch {
    // Fallback cleanly to sample preview data
  }
  return { data: createSampleWorkspaceData(), mode: 'sample' };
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

  useEffect(() => {
    const unsubscribe = syncEngine.subscribe(setSyncStatus);
    void syncEngine.start();

    // Hydrate from IndexedDB (Web) or SQLite (Android)
    void (async () => {
      try {
        const stored = await localStore.getItem<ExecutionWorkspaceData>(STORAGE_KEY);
        const storedMode = await localStore.getItem<DataSourceMode>(DATA_MODE_KEY);
        if (stored && stored.gym && stored.coding && stored.trading && stored.settings) {
          setData(hydrateWorkspace(stored));
          if (storedMode) setDataMode(storedMode);
        }
      } catch {
        // Keep initial state on read error
      }
    })();

    return () => {
      unsubscribe();
    };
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

  useEffect(() => {
    void localStore.setItem(STORAGE_KEY, data);
    void localStore.setItem(DATA_MODE_KEY, dataMode);
  }, [data, dataMode]);

  const triggerSync = useCallback(async () => {
    await syncEngine.syncNow();
  }, []);

  const setActiveSection = useCallback((section: AppSection) => {
    setActiveSectionState(section);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const updateData = useCallback(
    (updater: (prev: ExecutionWorkspaceData) => ExecutionWorkspaceData) => {
      setData((prev) => updater(prev));
    },
    []
  );

  const toggleWidgetVisibility = useCallback((id: DashboardWidgetId) => {
    setData((prev) => ({
      ...prev,
      dashboardWidgets: prev.dashboardWidgets.map((w) =>
        w.id === id ? { ...w, visible: !w.visible } : w
      ),
    }));
  }, []);

  const moveWidget = useCallback((id: DashboardWidgetId, direction: 'up' | 'down') => {
    setData((prev) => {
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
  }, []);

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
      setData((prev) => {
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
    [showToast]
  );

  const restoreAllFromBin = useCallback(() => {
    setData((prev) => {
      if (prev.recycleBin.length === 0) return prev;
      let acc = prev;
      for (const rec of [...prev.recycleBin].reverse()) {
        acc = restoreRecordIntoWorkspace(acc, rec);
      }
      return { ...acc, recycleBin: [] };
    });
    showToast('All deleted items restored');
  }, [showToast]);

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
    setData((prev) => ({
      ...prev,
      recycleBin: [],
      notepad: {
        ...prev.notepad,
        notes: prev.notepad.notes.filter((n) => !n.trashed),
      },
    }));
    showToast('Recycle Bin emptied');
  }, [showToast]);

  const resetToSampleData = useCallback(() => {
    const fresh = createSampleWorkspaceData();
    setData(fresh);
    setDataMode('sample');
    showToast('Sample preview data restored');
  }, [showToast]);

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
        resetToSampleData,
        clearWorkspaceData,
        toast,
        showToast,
        syncStatus,
        triggerSync,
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
