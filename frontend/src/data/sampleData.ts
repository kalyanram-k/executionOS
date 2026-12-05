import { AppSection, DashboardWidgetConfig, ExecutionWorkspaceData } from '../types/execution';

/**
 * Date helper so sample preview records stay aligned with the user's current calendar week.
 */
export function formatOffsetDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const DEFAULT_DASHBOARD_WIDGETS: DashboardWidgetConfig[] = [
  {
    id: 'dailyFocus',
    label: 'Daily Focus & Top Three Priorities',
    description: 'Primary deep forest green focus anchor and today’s three essential outcomes.',
    visible: true,
  },
  {
    id: 'activityOverview',
    label: 'Gym, Coding & Trading Snapshot',
    description: 'Live daily progress across running rounds, coding hours, and active trading pair.',
    visible: true,
  },
  {
    id: 'pendingTasks',
    label: 'Pending Tasks & Deadlines',
    description: 'Upcoming tasks ordered by priority and due date.',
    visible: true,
  },
  {
    id: 'dailyActivityChart',
    label: 'Daily Activity & Coding Hours',
    description: 'Seven-day breakdown of coding hours and workout frequency.',
    visible: true,
  },
  {
    id: 'activeProjects',
    label: 'Active Coding Projects',
    description: 'Current software projects and milestone completion status.',
    visible: true,
  },
  {
    id: 'weeklyConsistency',
    label: 'Weekly Consistency Overview',
    description: 'Running rounds, workout sessions, and scheduled coding completion.',
    visible: true,
  },
  {
    id: 'tradingStats',
    label: 'Trading Statistics',
    description: 'Separate win rate and rule-following rate for the active strategy.',
    visible: true,
  },
];

/**
 * Clearly separated realistic sample preview dataset.
 * Users can inspect, edit, export, or switch to a clean empty workspace in Settings > Data.
 */
export function createSampleWorkspaceData(): ExecutionWorkspaceData {
  const today = formatOffsetDate(0);
  const yesterday = formatOffsetDate(-1);
  const twoDaysAgo = formatOffsetDate(-2);
  const threeDaysAgo = formatOffsetDate(-3);
  const fourDaysAgo = formatOffsetDate(-4);
  const fiveDaysAgo = formatOffsetDate(-5);
  const sixDaysAgo = formatOffsetDate(-6);
  const tomorrow = formatOffsetDate(1);
  const inTwoDays = formatOffsetDate(2);
  const inFourDays = formatOffsetDate(4);
  const inTenDays = formatOffsetDate(10);

  return {
    dailyFocus: 'Complete API state refactor cleanly and maintain full discipline on London session rules.',
    topPriorities: [
      { id: 'p-1', text: 'Finish TypeScript query caching module and unit tests', completed: true },
      { id: 'p-2', text: 'Complete 8 morning running rounds before evening pull workout', completed: false },
      { id: 'p-3', text: 'Review EUR/USD weekly structure and update trade journal', completed: false },
    ],
    dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS.map((w) => ({ ...w })),
    gym: {
      runningTargetRounds: 8,
      runningHistory: [
        { date: sixDaysAgo, completedRounds: 7, targetRounds: 8 },
        { date: fiveDaysAgo, completedRounds: 8, targetRounds: 8 },
        { date: fourDaysAgo, completedRounds: 6, targetRounds: 8 },
        { date: threeDaysAgo, completedRounds: 8, targetRounds: 8 },
        { date: twoDaysAgo, completedRounds: 8, targetRounds: 8 },
        { date: yesterday, completedRounds: 9, targetRounds: 8 },
        { date: today, completedRounds: 6, targetRounds: 8 },
      ],
      exercises: [
        { id: 'ex-1', bodyPart: 'Push', name: 'Incline Dumbbell Press', sets: 4, reps: 10, weightKg: 30, completed: true },
        { id: 'ex-2', bodyPart: 'Push', name: 'Overhead Barbell Press', sets: 3, reps: 8, weightKg: 47.5, completed: true },
        { id: 'ex-3', bodyPart: 'Push', name: 'Weighted Dips', sets: 3, reps: 12, weightKg: 10, completed: false },
        { id: 'ex-4', bodyPart: 'Pull', name: 'Weighted Pull-Ups', sets: 4, reps: 8, weightKg: 12.5, completed: false },
        { id: 'ex-5', bodyPart: 'Pull', name: 'Chest-Supported Row', sets: 4, reps: 10, weightKg: 60, completed: false },
        { id: 'ex-6', bodyPart: 'Legs', name: 'Back Squat', sets: 4, reps: 6, weightKg: 105, completed: true },
        { id: 'ex-7', bodyPart: 'Legs', name: 'Romanian Deadlift', sets: 3, reps: 10, weightKg: 85, completed: true },
        { id: 'ex-8', bodyPart: 'Core', name: 'Hanging Leg Raises', sets: 3, reps: 15, weightKg: 0, completed: false },
      ],
      workoutLogs: [
        {
          id: 'wl-1',
          date: yesterday,
          bodyPart: 'Legs',
          title: 'Lower Body Strength',
          exercisesCompleted: 5,
          totalSets: 18,
          notes: 'Strong depth on squats; steady tempo on RDL.',
        },
        {
          id: 'wl-2',
          date: threeDaysAgo,
          bodyPart: 'Pull',
          title: 'Back & Posterior Chain',
          exercisesCompleted: 6,
          totalSets: 20,
          notes: 'Clean form on all weighted pull-up sets.',
        },
        {
          id: 'wl-3',
          date: fiveDaysAgo,
          bodyPart: 'Push',
          title: 'Upper Push Focus',
          exercisesCompleted: 5,
          totalSets: 17,
          notes: 'Added 2.5 kg to overhead press.',
        },
      ],
      weightEntries: [
        { id: 'wt-1', date: formatOffsetDate(-28), weightKg: 76.4 },
        { id: 'wt-2', date: formatOffsetDate(-21), weightKg: 76.0 },
        { id: 'wt-3', date: formatOffsetDate(-14), weightKg: 75.7 },
        { id: 'wt-4', date: formatOffsetDate(-7), weightKg: 75.3 },
        { id: 'wt-5', date: twoDaysAgo, weightKg: 75.1 },
        { id: 'wt-6', date: today, weightKg: 74.9 },
      ],
      targetWeightKg: 73.5,
      nutritionTargets: {
        calories: 2350,
        protein: 165,
        carbs: 245,
        fats: 70,
        waterMl: 3000,
      },
      waterTodayMl: 2250,
      nutritionEntries: [
        {
          id: 'nu-1',
          date: today,
          mealName: 'Oats, Greek yogurt & berries',
          calories: 560,
          protein: 38,
          carbs: 72,
          fats: 12,
        },
        {
          id: 'nu-2',
          date: today,
          mealName: 'Grilled chicken bowl with jasmine rice',
          calories: 740,
          protein: 62,
          carbs: 84,
          fats: 16,
        },
        {
          id: 'nu-3',
          date: today,
          mealName: 'Whey isolate shake & banana',
          calories: 320,
          protein: 32,
          carbs: 38,
          fats: 4,
        },
      ],
    },
    coding: {
      goals: [
        {
          id: 'cg-1',
          title: 'Solve 150 medium graph & DP problems cleanly',
          targetDate: formatOffsetDate(45),
          progress: 68,
          category: 'Algorithms',
        },
        {
          id: 'cg-2',
          title: 'Ship Personal Ledger v1.0 mobile web release',
          targetDate: formatOffsetDate(18),
          progress: 75,
          category: 'Projects',
        },
        {
          id: 'cg-3',
          title: 'Complete Rust async networking fundamentals',
          targetDate: formatOffsetDate(60),
          progress: 35,
          category: 'Language Mastery',
        },
      ],
      learningTopics: [
        { id: 'lt-1', language: 'TypeScript', topic: 'Generic Type Inference & Conditional Types', status: 'Mastered', progress: 95, hoursLogged: 24 },
        { id: 'lt-2', language: 'Rust', topic: 'Ownership, Lifetimes & Tokio Tasks', status: 'In Progress', progress: 48, hoursLogged: 16.5 },
        { id: 'lt-3', language: 'SQL', topic: 'Query Planning & Composite Indexing', status: 'Review', progress: 82, hoursLogged: 14 },
        { id: 'lt-4', language: 'Go', topic: 'Concurrency Patterns & Context Cancellation', status: 'In Progress', progress: 60, hoursLogged: 19 },
        { id: 'lt-5', language: 'System Design', topic: 'Event Sourcing & Idempotent Consumers', status: 'Not Started', progress: 10, hoursLogged: 3 },
      ],
      practiceRecords: [
        { id: 'pr-1', platform: 'LeetCode', problemTitle: 'Course Schedule II', difficulty: 'Medium', topic: 'Topological Sort', status: 'Solved', date: today },
        { id: 'pr-2', platform: 'Codeforces', problemTitle: 'B. Balanced Tunnel (1237B)', difficulty: '1300', topic: 'Two Pointers', status: 'Solved', date: yesterday },
        { id: 'pr-3', platform: 'HackerRank', problemTitle: 'Balanced Brackets', difficulty: 'Medium', topic: 'Stacks', status: 'Solved', date: twoDaysAgo },
        { id: 'pr-4', platform: 'LeetCode', problemTitle: 'Minimum Window Substring', difficulty: 'Hard', topic: 'Sliding Window', status: 'Review', date: threeDaysAgo },
        { id: 'pr-5', platform: 'Codeforces', problemTitle: 'C. Good Subarrays (1398C)', difficulty: '1600', topic: 'Prefix Sums', status: 'Attempted', date: fourDaysAgo },
      ],
      projects: [
        {
          id: 'proj-1',
          name: 'Personal Finance Ledger',
          stack: 'React · TypeScript · SQLite',
          status: 'Active',
          targetDate: formatOffsetDate(18),
          milestones: [
            { id: 'm-1', title: 'Core transaction schema & CSV importer', completed: true },
            { id: 'm-2', title: 'Monthly cashflow breakdown charts', completed: true },
            { id: 'm-3', title: 'Recurring bill detection rules', completed: true },
            { id: 'm-4', title: 'Offline local export & verification tests', completed: false },
          ],
        },
        {
          id: 'proj-2',
          name: 'CLI Bookmark Indexer',
          stack: 'Rust · Tantivy',
          status: 'Active',
          targetDate: formatOffsetDate(32),
          milestones: [
            { id: 'm-5', title: 'Markdown parser and tag extractor', completed: true },
            { id: 'm-6', title: 'Fuzzy full-text search index', completed: false },
            { id: 'm-7', title: 'Terminal interactive picker', completed: false },
          ],
        },
      ],
      weeklyPlanner: [
        { id: 'wb-1', day: 'Mon', title: 'LeetCode Graph Drills', scheduleType: 'Fixed', timeLabel: '07:00 – 08:30', hours: 1.5, completed: true },
        { id: 'wb-2', day: 'Tue', title: 'Ledger App Feature Build', scheduleType: 'Fixed', timeLabel: '19:00 – 21:00', hours: 2, completed: true },
        { id: 'wb-3', day: 'Wed', title: 'Rust Ownership Reading', scheduleType: 'Flexible', timeLabel: 'Evening window', hours: 1.5, completed: true },
        { id: 'wb-4', day: 'Thu', title: 'Codeforces Virtual Set', scheduleType: 'Fixed', timeLabel: '19:30 – 21:30', hours: 2, completed: true },
        { id: 'wb-5', day: 'Fri', title: 'SQL Indexing Exercises', scheduleType: 'Flexible', timeLabel: 'Afternoon', hours: 1.5, completed: false },
        { id: 'wb-6', day: 'Sat', title: 'Deep Project Milestone Sprint', scheduleType: 'Fixed', timeLabel: '09:30 – 12:30', hours: 3, completed: false },
        { id: 'wb-7', day: 'Sun', title: 'Code Review & Notes Cleanup', scheduleType: 'Flexible', timeLabel: 'Anytime', hours: 1, completed: false },
      ],
      notes: [
        {
          id: 'cn-1',
          title: 'Kahn’s Algorithm Template (Topological Sort)',
          language: 'TypeScript',
          summary: 'Iterative BFS approach using in-degree counts to detect cycles cleanly.',
          snippet: `function topoSort(n: number, edges: [number, number][]): number[] {\n  const indeg = Array(n).fill(0);\n  const adj: number[][] = Array.from({ length: n }, () => []);\n  for (const [u, v] of edges) { adj[u].push(v); indeg[v]++; }\n  const q = indeg.map((d, i) => (d === 0 ? i : -1)).filter((i) => i !== -1);\n  const order: number[] = [];\n  while (q.length) {\n    const node = q.shift()!;\n    order.push(node);\n    for (const next of adj[node]) if (--indeg[next] === 0) q.push(next);\n  }\n  return order.length === n ? order : [];\n}`,
          updatedAt: today,
        },
        {
          id: 'cn-2',
          title: 'Composite Index Column Ordering Rule',
          language: 'SQL',
          summary: 'Place equality predicates first, followed by range filters and sort columns.',
          snippet: `CREATE INDEX idx_trades_pair_date\nON trade_journal (pair, trade_date DESC)\nWHERE rules_followed = true;`,
          updatedAt: twoDaysAgo,
        },
      ],
      dailyHours: [
        { date: sixDaysAgo, hours: 2.0 },
        { date: fiveDaysAgo, hours: 2.5 },
        { date: fourDaysAgo, hours: 1.5 },
        { date: threeDaysAgo, hours: 3.0 },
        { date: twoDaysAgo, hours: 2.0 },
        { date: yesterday, hours: 2.5 },
        { date: today, hours: 2.2 },
      ],
      platformAccounts: {},
    },
    trading: {
      pairs: [
        { id: 'pair-1', symbol: 'EUR/USD', session: 'London / NY Overlap', notes: 'Primary liquidity focus, tight spreads.', active: true },
        { id: 'pair-2', symbol: 'GBP/USD', session: 'London Open', notes: 'Watch higher volatility around UK CPI.', active: false },
        { id: 'pair-3', symbol: 'USD/JPY', session: 'Tokyo / NY', notes: 'Respects H4 trend structure cleanly.', active: false },
        { id: 'pair-4', symbol: 'XAU/USD', session: 'NY Session', notes: 'Only trade after clean sweep + displacement.', active: false },
      ],
      strategies: [
        {
          id: 'strat-1',
          name: 'London Structure Pullback',
          timeframe: 'H1 Bias · M15 Entry',
          session: '08:00 – 11:30 GMT',
          rules: [
            'Confirm higher-timeframe (H4/H1) directional structure before session open',
            'Wait for liquidity sweep of prior Asian session high or low',
            'Enter only on M15 close confirming structure shift',
            'Set fixed stop loss beyond swing invalidation and target configured RR (1:2)',
            'Move stop to breakeven (Risk-free) once price reaches +1R cleanly',
          ],
          active: true,
        },
        {
          id: 'strat-2',
          name: 'NY Continuation Break',
          timeframe: 'H4 Bias · M15 Entry',
          session: '13:30 – 16:00 GMT',
          rules: [
            'Align with London impulse direction',
            'Avoid entries 15 minutes before high-impact USD news',
            'Maintain strict 1:2 minimum risk-to-reward',
          ],
          active: false,
        },
      ],
      journal: [
        {
          id: 'tr-1',
          date: today,
          pair: 'EUR/USD',
          direction: 'Buy',
          rr: '1:2',
          result: 'Win',
          rulesFollowed: true,
          notes: 'Clean sweep of Asian low at 08:15 GMT followed by M15 displacement. Full target reached smoothly.',
        },
        {
          id: 'tr-2',
          date: yesterday,
          pair: 'EUR/USD',
          direction: 'Sell',
          rr: '1:2',
          result: 'Risk-free',
          rulesFollowed: true,
          notes: 'Reached +1.2R, moved stop to breakeven per rule 5, closed flat during NY open consolidation.',
        },
        {
          id: 'tr-3',
          date: twoDaysAgo,
          pair: 'EUR/USD',
          direction: 'Buy',
          rr: '1:2',
          result: 'Loss',
          rulesFollowed: true,
          notes: 'Valid setup with all criteria met. Stopped cleanly; no hesitation or revenge entry.',
        },
        {
          id: 'tr-4',
          date: fourDaysAgo,
          pair: 'EUR/USD',
          direction: 'Sell',
          rr: '1:2',
          result: 'Win',
          rulesFollowed: true,
          notes: 'Patience paid off waiting for candle close below internal low.',
        },
        {
          id: 'tr-5',
          date: fiveDaysAgo,
          pair: 'GBP/USD',
          direction: 'Buy',
          rr: '1:2',
          result: 'Loss',
          rulesFollowed: false,
          notes: 'Entered early before M15 close completed. Lesson: wait for full bar close.',
        },
        {
          id: 'tr-6',
          date: sixDaysAgo,
          pair: 'EUR/USD',
          direction: 'Buy',
          rr: '1:2',
          result: 'Win',
          rulesFollowed: true,
          notes: 'Textbook London continuation along H1 bullish order flow.',
        },
      ],
      settings: {
        defaultRR: '1:2',
        requireChecklistBeforeLog: true,
        showRiskFreeInBreakdown: true,
        showPairComparison: true,
        showCumulativeR: true,
      },
    },
    notepad: {
      folders: ['General', 'Reading', 'Ideas', 'Personal', 'Reviews'],
      notes: [
        {
          id: 'n-1',
          title: 'Weekly Operating Principles',
          content: 'Protect the first 90 minutes of every morning for high-leverage coding or deep reading before opening messages. Keep execution calm, measured, and documented.',
          folder: 'Personal',
          tags: ['principles', 'routine'],
          pinned: true,
          archived: false,
          trashed: false,
          checklist: [
            { id: 'c-1', text: 'Plan top three priorities the night before', checked: true },
            { id: 'c-2', text: 'Log all gym nutrition manually before dinner', checked: false },
            { id: 'c-3', text: 'Review trading checklist prior to London open', checked: true },
          ],
          updatedAt: today,
        },
        {
          id: 'n-2',
          title: 'Designing Calm Interfaces — Book Notes',
          content: 'Restraint creates clarity. Every extra border, metric badge, or notification steals attention from the actual work at hand. Prefer typography, generous spacing, and consistent grids.',
          folder: 'Reading',
          tags: ['design', 'craft'],
          pinned: true,
          archived: false,
          trashed: false,
          checklist: [],
          updatedAt: yesterday,
        },
        {
          id: 'n-3',
          title: 'Retry Backoff Helper Snippet',
          content: 'Reusable exponential backoff utility with jitter for local CLI sync scripts.',
          folder: 'Ideas',
          tags: ['typescript', 'snippet'],
          pinned: false,
          archived: false,
          trashed: false,
          checklist: [],
          codeSnippet: {
            language: 'TypeScript',
            code: `export async function retryWithBackoff<T>(fn: () => Promise<T>, tries = 3): Promise<T> {\n  let delay = 250;\n  for (let i = 0; i < tries; i++) {\n    try { return await fn(); } catch (err) {\n      if (i === tries - 1) throw err;\n      await new Promise((r) => setTimeout(r, delay));\n      delay *= 2;\n    }\n  }\n  throw new Error('Unreachable');\n}`,
          },
          updatedAt: twoDaysAgo,
        },
        {
          id: 'n-4',
          title: 'Q3 Travel Packing List',
          content: 'Minimalist carry-on checklist kept for reference.',
          folder: 'General',
          tags: ['travel'],
          pinned: false,
          archived: true,
          trashed: false,
          checklist: [
            { id: 'c-4', text: 'Running shoes & light shorts', checked: true },
            { id: 'c-5', text: 'USB-C travel adapter', checked: true },
          ],
          updatedAt: formatOffsetDate(-18),
        },
      ],
      dailyJournals: [
        {
          id: 'dj-1',
          date: today,
          intention: 'Stay focused on one task at a time; complete evening pull workout without rushing.',
          reflection: 'Morning coding block felt calm and uninterrupted. Followed trading rules precisely.',
          gratitude: 'Consistent energy levels and quiet morning focus.',
        },
        {
          id: 'dj-2',
          date: yesterday,
          intention: 'Finish lower body strength session and resolve the sliding window edge case.',
          reflection: 'Hit all 9 running rounds and wrapped up leg day cleanly.',
          gratitude: 'Good sleep quality and clear weather for running.',
        },
      ],
    },
    tasks: [
      {
        id: 't-1',
        title: 'Finalize offline export tests for Personal Ledger',
        description: 'Verify CSV and JSON export integrity across empty and populated datasets.',
        priority: 'High',
        status: 'In Progress',
        category: 'Coding',
        deadline: today,
        reminder: '16:00',
        recurrence: 'None',
        subtasks: [
          { id: 'st-1', title: 'Write CSV escaping test cases', completed: true },
          { id: 'st-2', title: 'Verify large dataset performance', completed: false },
        ],
      },
      {
        id: 't-2',
        title: 'Prepare evening pull session & warm-up mobility',
        description: 'Weighted pull-ups, chest-supported rows, and rear delt work.',
        priority: 'Medium',
        status: 'To Do',
        category: 'Gym',
        deadline: today,
        reminder: '17:30',
        recurrence: 'Weekly',
        subtasks: [
          { id: 'st-3', title: 'Pack lifting straps and water bottle', completed: true },
          { id: 'st-4', title: 'Log completed sets immediately after workout', completed: false },
        ],
      },
      {
        id: 't-3',
        title: 'Complete weekly EUR/USD chart markup',
        description: 'Mark H4 swing points, Asian ranges, and review rule adherence from the past 5 sessions.',
        priority: 'High',
        status: 'To Do',
        category: 'Trading',
        deadline: tomorrow,
        reminder: '09:00',
        recurrence: 'Weekly',
        subtasks: [],
      },
      {
        id: 't-4',
        title: 'Order groceries & restock lean protein staples',
        description: 'Greek yogurt, oats, chicken breast, berries, olive oil.',
        priority: 'Low',
        status: 'To Do',
        category: 'Personal',
        deadline: inTwoDays,
        recurrence: 'Weekly',
        subtasks: [],
      },
      {
        id: 't-5',
        title: 'Review monthly utility bills & savings transfer',
        description: 'Confirm automated transfer and reconcile monthly spreadsheet.',
        priority: 'Medium',
        status: 'Done',
        category: 'Personal',
        deadline: yesterday,
        recurrence: 'Monthly',
        subtasks: [
          { id: 'st-5', title: 'Check electricity & internet statements', completed: true },
        ],
      },
      {
        id: 't-6',
        title: 'Morning hydration & daily journal check-in',
        description: 'Write daily intention and log first 500 ml of water.',
        priority: 'Medium',
        status: 'Done',
        category: 'Personal',
        deadline: today,
        reminder: '07:15',
        recurrence: 'Daily',
        subtasks: [],
      },
    ],
    goals: [
      {
        id: 'g-1',
        title: 'Reach 73.5 kg lean body weight with consistent running',
        description: 'Maintain 8 daily running rounds, 4 strength workouts weekly, and accurate manual nutrition tracking.',
        horizon: 'Short-term',
        category: 'Fitness',
        targetDate: formatOffsetDate(42),
        progress: 67,
        completed: false,
        milestones: [
          { id: 'gm-1', title: 'Complete 21 consecutive days of nutrition logging', dueDate: formatOffsetDate(-5), completed: true },
          { id: 'gm-2', title: 'Drop below 75.0 kg weekly average', dueDate: today, completed: true },
          { id: 'gm-3', title: 'Sustain 8+ running rounds 6 days a week for a month', dueDate: formatOffsetDate(30), completed: false },
        ],
        progressHistory: [
          { id: 'gp-1', date: formatOffsetDate(-21), percentage: 30, note: 'Established consistent morning rounds and protein target.' },
          { id: 'gp-2', date: formatOffsetDate(-7), percentage: 52, note: 'Down 1.1 kg while maintaining squat strength.' },
          { id: 'gp-3', date: today, percentage: 67, note: 'Crossed 74.9 kg milestone smoothly.' },
        ],
        reviews: [
          {
            id: 'gr-1',
            date: formatOffsetDate(-7),
            summary: 'Energy remains steady with 2350 kcal daily target.',
            adjustments: 'Keep water intake above 2.8 L on heavy leg days.',
          },
        ],
      },
      {
        id: 'g-2',
        title: 'Build and launch 2 focused personal software tools',
        description: 'Ship Personal Finance Ledger and CLI Bookmark Indexer with clean documentation and tests.',
        horizon: 'Medium-term',
        category: 'Coding',
        targetDate: formatOffsetDate(95),
        progress: 50,
        completed: false,
        milestones: [
          { id: 'gm-4', title: 'Complete Ledger core UI and CSV import', dueDate: formatOffsetDate(-10), completed: true },
          { id: 'gm-5', title: 'Finish Ledger v1.0 release checklist', dueDate: formatOffsetDate(18), completed: false },
          { id: 'gm-6', title: 'Publish Rust CLI Bookmark Indexer binary', dueDate: formatOffsetDate(65), completed: false },
        ],
        progressHistory: [
          { id: 'gp-4', date: formatOffsetDate(-14), percentage: 35, note: 'Completed SQLite storage layer.' },
          { id: 'gp-5', date: yesterday, percentage: 50, note: 'Three of four Ledger milestones finished.' },
        ],
        reviews: [
          {
            id: 'gr-2',
            date: formatOffsetDate(-3),
            summary: 'Fixed evening coding blocks doubled shipping speed.',
            adjustments: 'Keep Saturday morning reserved strictly for project milestones.',
          },
        ],
      },
      {
        id: 'g-3',
        title: 'Achieve 90%+ trading rule adherence over 100 logged trades',
        description: 'Focus exclusively on one active currency pair and one structured London pullback strategy with 1:2 RR.',
        horizon: 'Long-term',
        category: 'Trading',
        targetDate: formatOffsetDate(210),
        progress: 40,
        completed: false,
        milestones: [
          { id: 'gm-7', title: 'Finalize single strategy checklist', dueDate: formatOffsetDate(-30), completed: true },
          { id: 'gm-8', title: 'Complete first 40 disciplined journal entries', dueDate: formatOffsetDate(14), completed: false },
          { id: 'gm-9', title: 'Complete 100 trades with >= 90% rule adherence', dueDate: formatOffsetDate(210), completed: false },
        ],
        progressHistory: [
          { id: 'gp-6', date: formatOffsetDate(-15), percentage: 25, note: 'Eliminated multi-pair switching completely.' },
          { id: 'gp-7', date: today, percentage: 40, note: 'Rule-following rate currently above 83%.' },
        ],
        reviews: [],
      },
      {
        id: 'g-4',
        title: 'Complete TypeScript Architecture Handbook',
        description: 'Read cover to cover and implement every utility type exercise from scratch.',
        horizon: 'Short-term',
        category: 'Coding',
        targetDate: formatOffsetDate(-12),
        progress: 100,
        completed: true,
        completedDate: formatOffsetDate(-14),
        milestones: [
          { id: 'gm-10', title: 'Finish chapters 1–6 exercises', dueDate: formatOffsetDate(-28), completed: true },
          { id: 'gm-11', title: 'Complete conditional & mapped types capstone', dueDate: formatOffsetDate(-14), completed: true },
        ],
        progressHistory: [
          { id: 'gp-8', date: formatOffsetDate(-14), percentage: 100, note: 'Finished all exercises and archived summary notes.' },
        ],
        reviews: [
          {
            id: 'gr-3',
            date: formatOffsetDate(-14),
            summary: 'Dramatically improved type safety across React hooks.',
            adjustments: 'Apply strict generics in the Ledger codebase.',
          },
        ],
      },
    ],
    calendarEvents: [
      {
        id: 'ev-1',
        title: 'Weekly Planning & Calm Reset',
        date: inTwoDays,
        time: '18:00',
        type: 'Event',
        notes: 'Review upcoming week goals, workouts, and coding blocks.',
      },
      {
        id: 'ev-2',
        title: 'London Session Open — EUR/USD Prep',
        date: tomorrow,
        time: '07:45',
        type: 'Reminder',
        notes: 'Mark Asian high/low and verify economic calendar.',
      },
      {
        id: 'ev-3',
        title: 'Dentist Checkup',
        date: inFourDays,
        time: '10:30',
        type: 'Event',
        notes: 'Downtown clinic, bring health card.',
      },
      {
        id: 'ev-4',
        title: 'Monthly Trading Journal Audit',
        date: inTenDays,
        time: '19:00',
        type: 'Reminder',
        notes: 'Export CSV and inspect rule-following trends.',
      },
    ],
    recycleBin: [
      {
        id: 'bin-sample-1',
        domain: 'Tasks',
        kind: 'task',
        itemLabel: 'Task',
        title: 'Compare standing desk cable trays',
        summary: 'Personal · Low priority · Due ' + yesterday,
        deletedAt: today,
        payload: {
          id: 't-restorable-1',
          title: 'Compare standing desk cable trays',
          description: 'Optional desk tidy-up item saved in Recycle Bin for restoration preview.',
          priority: 'Low',
          status: 'To Do',
          category: 'Personal',
          deadline: yesterday,
          recurrence: 'None',
          subtasks: [],
        },
      },
    ],
    settings: {
      profile: {
        name: 'Arjun',
        role: 'Software Engineer & Disciplined Trader',
        focusMotto: 'Calm consistency compounds faster than intensity.',
        timezone: 'Local System Time',
      },
      appearance: {
        theme: 'light',
        accent: 'forest',
        compactDensity: false,
      },
      notifications: {
        taskReminders: true,
        runningTargetAlert: true,
        codingSessionAlert: true,
        tradingReviewAlert: true,
        dailyJournalPrompt: true,
        quietHours: '22:00 – 06:30',
      },
      security: {
        pinLockEnabled: false,
        sessionTimeoutMins: 30,
        blurTradingNumbers: false,
      },
      general: {
        startOfWeek: 'Monday',
        weightUnit: 'kg',
        defaultLanding: AppSection.Dashboard,
      },
    },
  };
}

/**
 * Clean blank workspace for users who want to clear preview data and start fresh.
 */
export function createEmptyWorkspaceData(): ExecutionWorkspaceData {
  const today = formatOffsetDate(0);
  return {
    dailyFocus: 'Define your single calm intention for today.',
    topPriorities: [
      { id: 'empty-p1', text: 'Add your first priority for today', completed: false },
    ],
    dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS.map((w) => ({ ...w })),
    gym: {
      runningTargetRounds: 6,
      runningHistory: [{ date: today, completedRounds: 0, targetRounds: 6 }],
      exercises: [],
      workoutLogs: [],
      weightEntries: [],
      targetWeightKg: 72,
      nutritionTargets: { calories: 2200, protein: 150, carbs: 220, fats: 65, waterMl: 2500 },
      waterTodayMl: 0,
      nutritionEntries: [],
    },
    coding: {
      goals: [],
      learningTopics: [],
      practiceRecords: [],
      projects: [],
      weeklyPlanner: [],
      notes: [],
      dailyHours: [{ date: today, hours: 0 }],
      platformAccounts: {},
    },
    trading: {
      pairs: [
        { id: 'base-pair', symbol: 'EUR/USD', session: 'London / NY', notes: 'Default active pair', active: true },
      ],
      strategies: [
        {
          id: 'base-strat',
          name: 'Primary Strategy',
          timeframe: 'H1 / M15',
          session: 'London Open',
          rules: ['Confirm higher-timeframe direction', 'Maintain 1:2 minimum RR'],
          active: true,
        },
      ],
      journal: [],
      settings: {
        defaultRR: '1:2',
        requireChecklistBeforeLog: true,
        showRiskFreeInBreakdown: true,
        showPairComparison: true,
        showCumulativeR: true,
      },
    },
    notepad: {
      folders: ['General', 'Personal', 'Ideas'],
      notes: [],
      dailyJournals: [],
    },
    tasks: [],
    goals: [],
    calendarEvents: [],
    recycleBin: [],
    settings: {
      profile: {
        name: 'Member',
        role: 'Personal Workspace',
        focusMotto: 'Clarity through consistent daily execution.',
        timezone: 'Local System Time',
      },
      appearance: {
        theme: 'light',
        accent: 'forest',
        compactDensity: false,
      },
      notifications: {
        taskReminders: true,
        runningTargetAlert: false,
        codingSessionAlert: false,
        tradingReviewAlert: false,
        dailyJournalPrompt: true,
        quietHours: '22:00 – 06:30',
      },
      security: {
        pinLockEnabled: false,
        sessionTimeoutMins: 30,
        blurTradingNumbers: false,
      },
      general: {
        startOfWeek: 'Monday',
        weightUnit: 'kg',
        defaultLanding: AppSection.Dashboard,
      },
    },
  };
}
