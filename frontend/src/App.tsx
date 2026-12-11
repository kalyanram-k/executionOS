/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { AppSection } from './types/execution';
import { ExecutionProvider, useExecution } from './context/ExecutionContext';
import { AppShell } from './components/layout/AppShell';
import { getAccessToken } from './services/apiClient';
import { AuthScreen } from './screens/AuthScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { TasksScreen } from './screens/TasksScreen';
import { GoalsScreen } from './screens/GoalsScreen';
import { CalendarScreen } from './screens/CalendarScreen';
import { MoreScreen } from './screens/MoreScreen';
import { GymScreen } from './screens/GymScreen';
import { CodingScreen } from './screens/CodingScreen';
import { TradingScreen } from './screens/TradingScreen';
import { NotepadScreen } from './screens/NotepadScreen';
import { AnalyticsScreen } from './screens/AnalyticsScreen';
import { BinScreen } from './screens/BinScreen';
import { SettingsScreen } from './screens/SettingsScreen';

const ActiveSectionRouter: React.FC = () => {
  const { activeSection } = useExecution();

  switch (activeSection) {
    case AppSection.Dashboard:
      return <DashboardScreen />;
    case AppSection.Tasks:
      return <TasksScreen />;
    case AppSection.Goals:
      return <GoalsScreen />;
    case AppSection.Calendar:
      return <CalendarScreen />;
    case AppSection.More:
      return <MoreScreen />;
    case AppSection.Gym:
      return <GymScreen />;
    case AppSection.Coding:
      return <CodingScreen />;
    case AppSection.Trading:
      return <TradingScreen />;
    case AppSection.Notepad:
      return <NotepadScreen />;
    case AppSection.Analytics:
      return <AnalyticsScreen />;
    case AppSection.Bin:
      return <BinScreen />;
    case AppSection.Settings:
      return <SettingsScreen />;
    default:
      return <DashboardScreen />;
  }
};

export default function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [authVersion, setAuthVersion] = useState(0);

  useEffect(() => {
    let active = true;
    void (async () => {
      const token = await getAccessToken();
      if (!active) return;
      setAuthenticated(Boolean(token));
      setAuthChecked(true);
    })();
    const handleLogout = () => {
      setAuthenticated(false);
    };
    window.addEventListener('exec-logout', handleLogout);
    return () => {
      active = false;
      window.removeEventListener('exec-logout', handleLogout);
    };
  }, []);

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[var(--ex-bg)] text-[var(--ex-ink-muted)] flex items-center justify-center text-sm">
        Loading EXECUTION.OS...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <AuthScreen
        onAuthSuccess={() => {
          setAuthenticated(true);
          setAuthVersion((v) => v + 1);
        }}
      />
    );
  }

  return (
    <ExecutionProvider key={authVersion}>
      <AppShell>
        <ActiveSectionRouter />
      </AppShell>
    </ExecutionProvider>
  );
}
