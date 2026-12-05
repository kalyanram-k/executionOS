/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppSection } from './types/execution';
import { ExecutionProvider, useExecution } from './context/ExecutionContext';
import { AppShell } from './components/layout/AppShell';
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
  return (
    <ExecutionProvider>
      <AppShell>
        <ActiveSectionRouter />
      </AppShell>
    </ExecutionProvider>
  );
}
