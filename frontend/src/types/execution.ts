export enum AppSection {
  Dashboard = 'dashboard',
  Tasks = 'tasks',
  Goals = 'goals',
  Calendar = 'calendar',
  More = 'more',
  Gym = 'gym',
  Coding = 'coding',
  Trading = 'trading',
  Notepad = 'notepad',
  Analytics = 'analytics',
  Bin = 'bin',
  Settings = 'settings',
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type AccentPreset = 'forest' | 'pine' | 'moss' | 'slate';

export type DashboardWidgetId =
  | 'dailyFocus'
  | 'activityOverview'
  | 'pendingTasks'
  | 'activeProjects'
  | 'dailyActivityChart'
  | 'weeklyConsistency'
  | 'tradingStats';

export interface DashboardWidgetConfig {
  id: DashboardWidgetId;
  label: string;
  description: string;
  visible: boolean;
}

export interface PriorityItem {
  id: string;
  text: string;
  completed: boolean;
}

// --- GYM ---
export type BodyPartCategory = 'Push' | 'Pull' | 'Legs' | 'Core' | 'Upper' | 'Full Body';

export interface RunningDayRecord {
  date: string; // YYYY-MM-DD
  completedRounds: number;
  targetRounds: number;
}

export interface WorkoutExercise {
  id: string;
  bodyPart: BodyPartCategory;
  name: string;
  sets: number;
  reps: number;
  weightKg: number;
  completed: boolean;
}

export interface WorkoutLogEntry {
  id: string;
  date: string;
  bodyPart: BodyPartCategory;
  title: string;
  exercisesCompleted: number;
  totalSets: number;
  notes: string;
}

export interface WeightEntry {
  id: string;
  date: string;
  weightKg: number;
}

export interface NutritionEntry {
  id: string;
  date: string;
  mealName: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export interface GymState {
  runningTargetRounds: number;
  runningHistory: RunningDayRecord[];
  exercises: WorkoutExercise[];
  workoutLogs: WorkoutLogEntry[];
  weightEntries: WeightEntry[];
  targetWeightKg: number;
  nutritionTargets: {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
    waterMl: number;
  };
  waterTodayMl: number;
  nutritionEntries: NutritionEntry[];
}

// --- CODING ---
export type LearningStatus = 'Not Started' | 'In Progress' | 'Review' | 'Mastered';
export type PracticePlatform = 'LeetCode' | 'HackerRank' | 'Codeforces';

export interface CodingGoal {
  id: string;
  title: string;
  targetDate: string;
  progress: number;
  category: string;
}

export interface LearningTopic {
  id: string;
  language: string;
  topic: string;
  status: LearningStatus;
  progress: number;
  hoursLogged: number;
}

export interface CodingPracticeRecord {
  id: string;
  platform: PracticePlatform;
  problemTitle: string;
  difficulty: string;
  topic: string;
  status: 'Solved' | 'Attempted' | 'Review';
  date: string;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface CodingProject {
  id: string;
  name: string;
  stack: string;
  status: 'Active' | 'Paused' | 'Completed';
  targetDate: string;
  milestones: ProjectMilestone[];
}

export interface WeeklyCodingBlock {
  id: string;
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  title: string;
  scheduleType: 'Fixed' | 'Flexible';
  timeLabel: string;
  hours: number;
  completed: boolean;
}

export interface CodingNote {
  id: string;
  title: string;
  language: string;
  summary: string;
  snippet: string;
  updatedAt: string;
}

export interface CodingDailyHours {
  date: string;
  hours: number;
}

export interface PlatformSolvedProblem {
  title: string;
  difficulty: string;
  topic: string;
  date: string;
}

export interface ConnectedPlatformAccount {
  platform: PracticePlatform;
  username: string;
  totalSolved: number;
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  breakdown: { label: string; count: number }[];
  recentSolved: PlatformSolvedProblem[];
  rankLabel?: string;
  syncedAt: string;
}

export interface CodingState {
  goals: CodingGoal[];
  learningTopics: LearningTopic[];
  practiceRecords: CodingPracticeRecord[];
  projects: CodingProject[];
  weeklyPlanner: WeeklyCodingBlock[];
  notes: CodingNote[];
  dailyHours: CodingDailyHours[];
  platformAccounts: Partial<Record<PracticePlatform, ConnectedPlatformAccount>>;
}

// --- TRADING ---
export type TradeDirection = 'Buy' | 'Sell';
export type TradeResult = 'Win' | 'Loss' | 'Risk-free';

export interface CurrencyPair {
  id: string;
  symbol: string;
  session: string;
  notes: string;
  active: boolean;
}

export interface TradingStrategy {
  id: string;
  name: string;
  timeframe: string;
  session: string;
  rules: string[];
  active: boolean;
}

export interface TradeJournalEntry {
  id: string;
  date: string;
  pair: string;
  direction: TradeDirection;
  rr: string; // e.g. '1:2'
  result: TradeResult;
  rulesFollowed: boolean;
  notes: string;
}

export interface TradingSettings {
  defaultRR: string;
  requireChecklistBeforeLog: boolean;
  showRiskFreeInBreakdown: boolean;
  showPairComparison: boolean;
  showCumulativeR: boolean;
}

export interface TradingState {
  pairs: CurrencyPair[];
  strategies: TradingStrategy[];
  journal: TradeJournalEntry[];
  settings: TradingSettings;
}

// --- NOTEPAD ---
export interface NoteChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  folder: string;
  tags: string[];
  pinned: boolean;
  archived: boolean;
  trashed: boolean;
  checklist: NoteChecklistItem[];
  codeSnippet?: {
    language: string;
    code: string;
  };
  updatedAt: string;
}

export interface DailyJournalEntry {
  id: string;
  date: string;
  intention: string;
  reflection: string;
  gratitude: string;
}

export interface NotepadState {
  folders: string[];
  notes: NoteItem[];
  dailyJournals: DailyJournalEntry[];
}

// --- TASKS ---
export type TaskPriority = 'High' | 'Medium' | 'Low';
export type TaskStatus = 'To Do' | 'In Progress' | 'Done';
export type TaskRecurrence = 'None' | 'Daily' | 'Weekly' | 'Monthly';
export type TaskCategory = 'Personal' | 'Work' | 'Gym' | 'Coding' | 'Trading';

export interface TaskSubtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  category: TaskCategory;
  deadline: string; // YYYY-MM-DD
  reminder?: string;
  recurrence: TaskRecurrence;
  subtasks: TaskSubtask[];
}

// --- GOALS ---
export type GoalHorizon = 'Short-term' | 'Medium-term' | 'Long-term';

export interface GoalMilestone {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
}

export interface GoalProgressLog {
  id: string;
  date: string;
  percentage: number;
  note: string;
}

export interface GoalReview {
  id: string;
  date: string;
  summary: string;
  adjustments: string;
}

export interface GoalItem {
  id: string;
  title: string;
  description: string;
  horizon: GoalHorizon;
  category: string;
  targetDate: string;
  progress: number;
  completed: boolean;
  completedDate?: string;
  milestones: GoalMilestone[];
  progressHistory: GoalProgressLog[];
  reviews: GoalReview[];
}

// --- CALENDAR ---
export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string;
  type: 'Event' | 'Reminder';
  notes: string;
}

// --- SETTINGS ---
export interface AppSettings {
  profile: {
    name: string;
    role: string;
    focusMotto: string;
    timezone: string;
  };
  appearance: {
    theme: ThemeMode;
    accent: AccentPreset;
    compactDensity: boolean;
  };
  notifications: {
    taskReminders: boolean;
    runningTargetAlert: boolean;
    codingSessionAlert: boolean;
    tradingReviewAlert: boolean;
    dailyJournalPrompt: boolean;
    quietHours: string;
  };
  security: {
    pinLockEnabled: boolean;
    sessionTimeoutMins: number;
    blurTradingNumbers: boolean;
  };
  general: {
    startOfWeek: 'Monday' | 'Sunday';
    weightUnit: 'kg' | 'lb';
    defaultLanding: AppSection;
  };
}

export type DeletedRecordDomain =
  | 'Tasks'
  | 'Goals'
  | 'Gym'
  | 'Coding'
  | 'Trading'
  | 'Calendar'
  | 'Notepad';

export type DeletedRecordKind =
  | 'task'
  | 'goal'
  | 'gym_exercise'
  | 'gym_workout_log'
  | 'gym_nutrition'
  | 'gym_weight'
  | 'coding_goal'
  | 'coding_topic'
  | 'coding_practice'
  | 'coding_project'
  | 'coding_planner'
  | 'coding_note'
  | 'trading_pair'
  | 'trading_trade'
  | 'calendar_event'
  | 'notepad_note';

export interface DeletedRecord {
  id: string;
  domain: DeletedRecordDomain;
  kind: DeletedRecordKind;
  itemLabel: string;
  title: string;
  summary: string;
  deletedAt: string;
  payload: unknown;
}

export interface ExecutionWorkspaceData {
  dailyFocus: string;
  topPriorities: PriorityItem[];
  dashboardWidgets: DashboardWidgetConfig[];
  gym: GymState;
  coding: CodingState;
  trading: TradingState;
  notepad: NotepadState;
  tasks: TaskItem[];
  goals: GoalItem[];
  calendarEvents: CalendarEvent[];
  recycleBin: DeletedRecord[];
  settings: AppSettings;
}
