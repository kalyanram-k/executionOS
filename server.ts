import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import authRouter from './backend/server/auth.js';
import workspaceRouter from './backend/server/workspace.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const USERNAME_REGEX = /^[a-zA-Z0-9._-]{1,40}$/;

interface SolvedProblemSummary {
  title: string;
  difficulty: string;
  topic: string;
  date: string;
}

interface PlatformProfilePayload {
  platform: 'LeetCode' | 'Codeforces' | 'HackerRank';
  username: string;
  totalSolved: number;
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  breakdown: { label: string; count: number }[];
  recentSolved: SolvedProblemSummary[];
  rankLabel?: string;
  syncedAt: string;
}

function toIsoDate(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
    d.getUTCDate()
  ).padStart(2, '0')}`;
}

function computeStreaksFromDateStrings(dateStrings: string[]): {
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
} {
  const uniqueDates = Array.from(new Set(dateStrings)).sort();
  if (uniqueDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, activeDays: 0 };
  }

  const dayMs = 24 * 60 * 60 * 1000;
  const timestamps = uniqueDates.map((d) => Date.parse(`${d}T00:00:00Z`)).filter((n) => !Number.isNaN(n));

  let longest = 1;
  let run = 1;
  for (let i = 1; i < timestamps.length; i++) {
    if (timestamps[i] - timestamps[i - 1] === dayMs) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  const todayStr = toIsoDate(Date.now());
  const yesterdayStr = toIsoDate(Date.now() - dayMs);
  const dateSet = new Set(uniqueDates);

  let current = 0;
  let cursor = dateSet.has(todayStr)
    ? Date.parse(`${todayStr}T00:00:00Z`)
    : dateSet.has(yesterdayStr)
    ? Date.parse(`${yesterdayStr}T00:00:00Z`)
    : -1;

  while (cursor > 0 && dateSet.has(toIsoDate(cursor))) {
    current += 1;
    cursor -= dayMs;
  }

  return { currentStreak: current, longestStreak: longest, activeDays: uniqueDates.length };
}

async function fetchWithTimeout(url: string, init?: RequestInit, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLeetCodeProfile(username: string): Promise<PlatformProfilePayload> {
  const query = `
    query userExecutionProfile($username: String!) {
      matchedUser(username: $username) {
        username
        profile { ranking }
        submitStatsGlobal {
          acSubmissionNum { difficulty count }
        }
        userCalendar {
          streak
          totalActiveDays
          submissionCalendar
        }
      }
      recentAcSubmissionList(username: $username, limit: 15) {
        title
        timestamp
      }
    }
  `;

  const res = await fetchWithTimeout('https://leetcode.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'EXECUTION-Productivity/1.0',
      Referer: 'https://leetcode.com',
    },
    body: JSON.stringify({ query, variables: { username } }),
  });

  if (!res.ok) {
    throw new Error(`LeetCode responded with status ${res.status}`);
  }

  const json = (await res.json()) as {
    data?: {
      matchedUser?: {
        username: string;
        profile?: { ranking?: number };
        submitStatsGlobal?: { acSubmissionNum?: { difficulty: string; count: number }[] };
        userCalendar?: { streak?: number; totalActiveDays?: number; submissionCalendar?: string };
      } | null;
      recentAcSubmissionList?: { title: string; timestamp: string }[];
    };
  };

  const user = json.data?.matchedUser;
  if (!user) {
    throw new Error(`LeetCode user "${username}" was not found.`);
  }

  const acNums = user.submitStatsGlobal?.acSubmissionNum || [];
  const allCount = acNums.find((x) => x.difficulty === 'All')?.count ?? 0;
  const easyCount = acNums.find((x) => x.difficulty === 'Easy')?.count ?? 0;
  const mediumCount = acNums.find((x) => x.difficulty === 'Medium')?.count ?? 0;
  const hardCount = acNums.find((x) => x.difficulty === 'Hard')?.count ?? 0;

  let calendarDates: string[] = [];
  if (user.userCalendar?.submissionCalendar) {
    try {
      const parsed = JSON.parse(user.userCalendar.submissionCalendar) as Record<string, number>;
      calendarDates = Object.entries(parsed)
        .filter(([, count]) => count > 0)
        .map(([sec]) => toIsoDate(Number(sec) * 1000));
    } catch {
      calendarDates = [];
    }
  }

  const computed = computeStreaksFromDateStrings(calendarDates);
  const currentStreak = user.userCalendar?.streak ?? computed.currentStreak;
  const longestStreak = Math.max(currentStreak, computed.longestStreak);
  const activeDays = user.userCalendar?.totalActiveDays ?? computed.activeDays;

  const recentSolved: SolvedProblemSummary[] = (json.data?.recentAcSubmissionList || []).map((item) => ({
    title: item.title,
    difficulty: 'Accepted',
    topic: 'LeetCode',
    date: toIsoDate(Number(item.timestamp) * 1000),
  }));

  return {
    platform: 'LeetCode',
    username: user.username,
    totalSolved: allCount,
    currentStreak,
    longestStreak,
    activeDays,
    breakdown: [
      { label: 'Easy', count: easyCount },
      { label: 'Medium', count: mediumCount },
      { label: 'Hard', count: hardCount },
    ],
    recentSolved,
    rankLabel: user.profile?.ranking ? `Rank #${user.profile.ranking.toLocaleString()}` : undefined,
    syncedAt: new Date().toISOString(),
  };
}

async function fetchCodeforcesProfile(username: string): Promise<PlatformProfilePayload> {
  const encoded = encodeURIComponent(username);
  const [infoRes, statusRes] = await Promise.all([
    fetchWithTimeout(`https://codeforces.com/api/user.info?handles=${encoded}`),
    fetchWithTimeout(`https://codeforces.com/api/user.status?handle=${encoded}&from=1&count=1000`),
  ]);

  if (!infoRes.ok) {
    throw new Error(`Codeforces user "${username}" could not be loaded.`);
  }

  const infoJson = (await infoRes.json()) as {
    status: string;
    comment?: string;
    result?: { handle: string; rating?: number; rank?: string }[];
  };
  if (infoJson.status !== 'OK' || !infoJson.result?.[0]) {
    throw new Error(infoJson.comment || `Codeforces user "${username}" was not found.`);
  }

  const statusJson = statusRes.ok
    ? ((await statusRes.json()) as {
        status: string;
        result?: {
          verdict?: string;
          creationTimeSeconds: number;
          problem: {
            contestId?: number;
            index?: string;
            name: string;
            rating?: number;
            tags?: string[];
          };
        }[];
      })
    : { status: 'FAILED', result: [] };

  const okSubs = (statusJson.result || []).filter((s) => s.verdict === 'OK');
  const uniqueMap = new Map<
    string,
    { title: string; difficulty: string; topic: string; date: string; rating: number }
  >();
  const activeDates: string[] = [];

  for (const sub of okSubs) {
    const dateStr = toIsoDate(sub.creationTimeSeconds * 1000);
    activeDates.push(dateStr);
    const key = `${sub.problem.contestId ?? 'x'}-${sub.problem.index ?? sub.problem.name}`;
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, {
        title: `${sub.problem.index ? `${sub.problem.index}. ` : ''}${sub.problem.name}`,
        difficulty: sub.problem.rating ? String(sub.problem.rating) : 'Unrated',
        topic: sub.problem.tags?.[0] || 'Algorithms',
        date: dateStr,
        rating: sub.problem.rating || 0,
      });
    }
  }

  const solvedList = Array.from(uniqueMap.values());
  const under1200 = solvedList.filter((p) => p.rating > 0 && p.rating < 1200).length;
  const mid1200_1600 = solvedList.filter((p) => p.rating >= 1200 && p.rating <= 1600).length;
  const above1600 = solvedList.filter((p) => p.rating > 1600).length;
  const streaks = computeStreaksFromDateStrings(activeDates);
  const profile = infoJson.result[0];

  return {
    platform: 'Codeforces',
    username: profile.handle,
    totalSolved: solvedList.length,
    currentStreak: streaks.currentStreak,
    longestStreak: streaks.longestStreak,
    activeDays: streaks.activeDays,
    breakdown: [
      { label: '< 1200', count: under1200 },
      { label: '1200–1600', count: mid1200_1600 },
      { label: '> 1600', count: above1600 },
    ],
    recentSolved: solvedList.slice(0, 15).map(({ title, difficulty, topic, date }) => ({
      title,
      difficulty,
      topic,
      date,
    })),
    rankLabel: profile.rating
      ? `${profile.rank || 'Rated'} (${profile.rating})`
      : profile.rank || 'Unrated',
    syncedAt: new Date().toISOString(),
  };
}

async function fetchHackerRankProfile(username: string): Promise<PlatformProfilePayload> {
  const encoded = encodeURIComponent(username);
  const headers = {
    'User-Agent': 'Mozilla/5.0 (compatible; EXECUTION-App/1.0)',
    Accept: 'application/json',
  };

  const [badgesRes, historyRes, scoresRes] = await Promise.all([
    fetchWithTimeout(`https://www.hackerrank.com/rest/hackers/${encoded}/badges`, { headers }),
    fetchWithTimeout(`https://www.hackerrank.com/rest/hackers/${encoded}/submission_histories`, {
      headers,
    }),
    fetchWithTimeout(`https://www.hackerrank.com/rest/hackers/${encoded}/scores_elo`, { headers }),
  ]);

  if (!badgesRes.ok && !historyRes.ok && !scoresRes.ok) {
    throw new Error(`HackerRank user "${username}" was not found or profile is private.`);
  }

  let badges: { badge_name?: string; solved?: number; stars?: number }[] = [];
  if (badgesRes.ok) {
    try {
      const bJson = (await badgesRes.json()) as {
        models?: { badge_name?: string; solved?: number; stars?: number }[];
      };
      badges = bJson.models || [];
    } catch {
      badges = [];
    }
  }

  let historyDates: string[] = [];
  let totalSubmissions = 0;
  if (historyRes.ok) {
    try {
      const hJson = (await historyRes.json()) as Record<string, string | number>;
      for (const [dateStr, countVal] of Object.entries(hJson)) {
        const count = Number(countVal);
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr) && count > 0) {
          historyDates.push(dateStr);
          totalSubmissions += count;
        }
      }
    } catch {
      historyDates = [];
    }
  }

  let tracks: { name?: string; practice?: { score?: number } }[] = [];
  if (scoresRes.ok) {
    try {
      const sJson = (await scoresRes.json()) as { name?: string; practice?: { score?: number } }[];
      if (Array.isArray(sJson)) tracks = sJson;
    } catch {
      tracks = [];
    }
  }

  const solvedFromBadges = badges.reduce((sum, b) => sum + (b.solved || 0), 0);
  const totalSolved = solvedFromBadges > 0 ? solvedFromBadges : totalSubmissions;
  const streaks = computeStreaksFromDateStrings(historyDates);

  const breakdown = badges
    .filter((b) => (b.solved || 0) > 0)
    .slice(0, 4)
    .map((b) => ({
      label: b.badge_name || 'Track',
      count: b.solved || 0,
    }));

  const recentSolved: SolvedProblemSummary[] = historyDates
    .sort((a, b) => b.localeCompare(a))
    .slice(0, 10)
    .map((d) => ({
      title: 'HackerRank practice session',
      difficulty: 'Verified',
      topic: breakdown[0]?.label || tracks[0]?.name || 'Practice',
      date: d,
    }));

  const topTrack = tracks.find((t) => (t.practice?.score || 0) > 0);

  return {
    platform: 'HackerRank',
    username,
    totalSolved,
    currentStreak: streaks.currentStreak,
    longestStreak: streaks.longestStreak,
    activeDays: streaks.activeDays,
    breakdown:
      breakdown.length > 0
        ? breakdown
        : [{ label: 'Active Days', count: streaks.activeDays }],
    recentSolved,
    rankLabel: topTrack?.name ? `Top track: ${topTrack.name}` : undefined,
    syncedAt: new Date().toISOString(),
  };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  const normalizeOrigin = (value?: string): string =>
    (value || '')
      .trim()
      .replace(/^['"]|['"]$/g, '')
      .replace(/\/+$/, '');

  const allowedOrigins = new Set(
    [
      'http://localhost:3000',
      'http://localhost:5173',
      'capacitor://localhost',
      'http://localhost',
      ...(process.env.CORS_ORIGIN || '').split(','),
      process.env.RENDER_EXTERNAL_URL,
    ]
      .map(normalizeOrigin)
      .filter(Boolean)
  );

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (allowedOrigins.has(normalizeOrigin(origin))) return cb(null, true);
        return cb(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));

  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 50, standardHeaders: true, legacyHeaders: false });
  const apiLimiter = rateLimit({ windowMs: 60 * 1000, max: 200, standardHeaders: true, legacyHeaders: false });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authLimiter, authRouter);
  app.use('/api/workspace', apiLimiter, workspaceRouter);

  app.get('/api/coding/platform-profile', async (req, res) => {
    const platform = String(req.query.platform || '');
    const username = String(req.query.username || '').trim();

    if (platform !== 'LeetCode' && platform !== 'Codeforces' && platform !== 'HackerRank') {
      res.status(400).json({ error: 'Unsupported platform. Choose LeetCode, Codeforces, or HackerRank.' });
      return;
    }

    if (!USERNAME_REGEX.test(username)) {
      res.status(400).json({
        error: 'Enter a valid username (letters, numbers, dots, hyphens, or underscores).',
      });
      return;
    }

    try {
      const payload =
        platform === 'LeetCode'
          ? await fetchLeetCodeProfile(username)
          : platform === 'Codeforces'
          ? await fetchCodeforcesProfile(username)
          : await fetchHackerRankProfile(username);
      res.json(payload);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : `Could not reach ${platform} right now. Please verify the username and try again.`;
      res.status(502).json({ error: message });
    }
  });

  const ROOT_SOURCE_ALLOWLIST = [
    '.env.example',
    '.gitignore',
    'index.html',
    'metadata.json',
    'package.json',
    'server.ts',
    'tsconfig.json',
    'vite.config.ts',
  ];

  const crcTable = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      table[i] = c >>> 0;
    }
    return table;
  })();

  const crc32 = (buf: Buffer): number => {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  };

  const buildZipArchive = (files: { name: string; content: Buffer }[]): Buffer => {
    const localParts: Buffer[] = [];
    const centralParts: Buffer[] = [];
    let offset = 0;

    for (const file of files) {
      const nameBuf = Buffer.from(file.name, 'utf8');
      const compressed = zlib.deflateRawSync(file.content);
      const crc = crc32(file.content);

      const localHeader = Buffer.alloc(30);
      localHeader.writeUInt32LE(0x04034b50, 0);
      localHeader.writeUInt16LE(20, 4);
      localHeader.writeUInt16LE(0x0800, 6);
      localHeader.writeUInt16LE(8, 8);
      localHeader.writeUInt16LE(0, 10);
      localHeader.writeUInt16LE(0, 12);
      localHeader.writeUInt32LE(crc, 14);
      localHeader.writeUInt32LE(compressed.length, 18);
      localHeader.writeUInt32LE(file.content.length, 22);
      localHeader.writeUInt16LE(nameBuf.length, 26);
      localHeader.writeUInt16LE(0, 28);

      localParts.push(localHeader, nameBuf, compressed);

      const centralHeader = Buffer.alloc(46);
      centralHeader.writeUInt32LE(0x02014b50, 0);
      centralHeader.writeUInt16LE(20, 4);
      centralHeader.writeUInt16LE(20, 6);
      centralHeader.writeUInt16LE(0x0800, 8);
      centralHeader.writeUInt16LE(8, 10);
      centralHeader.writeUInt16LE(0, 12);
      centralHeader.writeUInt16LE(0, 14);
      centralHeader.writeUInt32LE(crc, 16);
      centralHeader.writeUInt32LE(compressed.length, 20);
      centralHeader.writeUInt32LE(file.content.length, 24);
      centralHeader.writeUInt16LE(nameBuf.length, 28);
      centralHeader.writeUInt16LE(0, 30);
      centralHeader.writeUInt16LE(0, 32);
      centralHeader.writeUInt16LE(0, 34);
      centralHeader.writeUInt16LE(0, 36);
      centralHeader.writeUInt32LE(0, 38);
      centralHeader.writeUInt32LE(offset, 42);

      centralParts.push(centralHeader, nameBuf);
      offset += localHeader.length + nameBuf.length + compressed.length;
    }

    const centralBuf = Buffer.concat(centralParts);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(files.length, 8);
    eocd.writeUInt16LE(files.length, 10);
    eocd.writeUInt32LE(centralBuf.length, 12);
    eocd.writeUInt32LE(offset, 16);
    eocd.writeUInt16LE(0, 20);

    return Buffer.concat([...localParts, centralBuf, eocd]);
  };

  app.get('/api/export-source', (_req, res) => {
    try {
      const files: { name: string; content: Buffer }[] = [];
      const baseDir = path.resolve(__dirname);

      for (const rel of ROOT_SOURCE_ALLOWLIST) {
        const full = path.resolve(baseDir, rel);
        if (full.startsWith(baseDir + path.sep) && fs.existsSync(full) && fs.statSync(full).isFile()) {
          files.push({ name: `execution-app/${rel}`, content: fs.readFileSync(full) });
        }
      }

      const srcRoot = path.resolve(baseDir, 'src');
      const walkSrc = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.resolve(dir, entry.name);
          if (!full.startsWith(srcRoot + path.sep)) continue;
          if (entry.isDirectory()) {
            walkSrc(full);
          } else if (entry.isFile() && /\.(ts|tsx|css|json)$/.test(entry.name)) {
            const relPosix = path.relative(baseDir, full).split(path.sep).join('/');
            files.push({ name: `execution-app/${relPosix}`, content: fs.readFileSync(full) });
          }
        }
      };

      if (fs.existsSync(srcRoot)) {
        walkSrc(srcRoot);
      }

      const zipBuf = buildZipArchive(files);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="execution-app-source.zip"');
      res.send(zipBuf);
    } catch {
      res.status(500).json({ error: 'Could not package source folder.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      root: path.resolve(__dirname, 'frontend'),
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'frontend', 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EXECUTION server running on http://localhost:${PORT}`);
  });
}

startServer();
