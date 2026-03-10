import React, { useState, useEffect, useMemo } from 'react';
import { createRoot, useTerminalDimensions } from '@opentui/react';
import Fuse, { type FuseResult } from 'fuse.js';
import type { ModuleStatus } from '../types.js';
import { createCliRenderer } from '@opentui/core';
import { Box, Text } from '../components/opentui/primitives.js';
import { ProcessManager } from '../../processes/manager.js';
import { createBar } from '../../utils/resources/index.js';
import { Toast } from '../components/opentui/dashboard/Toast.js';
import { useDashboardData } from '../hooks/useDashboardData.js';
import { useDashboardInput } from '../hooks/useDashboardInput.js';
import { loadConfig } from '../../config/parser.js';

// OpenTUI Components
import { Sidebar } from '../components/opentui/dashboard/Sidebar.js';
import { ModernHeader } from '../components/opentui/dashboard/ModernHeader.js';
import { ModuleRow } from '../components/opentui/dashboard/ModuleRow.js';
import { LogsScreen } from '../components/opentui/dashboard/LogsScreen.js';
import { HistoryScreen } from '../components/opentui/dashboard/HistoryScreen.js';
import { HelpScreen } from '../components/opentui/dashboard/HelpScreen.js';
import { EnvScreen } from '../components/opentui/dashboard/EnvScreen.js';
import { CommanderScreen } from '../components/opentui/dashboard/CommanderScreen.js';
import { DataHubScreen } from '../components/opentui/dashboard/DataHubScreen.js';
import type { Screen } from '../types.js';

import { type Config } from '../../config/schema.js';
import { ModuleDetailsScreen } from '../components/opentui/dashboard/ModuleDetailsScreen.js';
import { ModuleDetailsPane } from '../components/opentui/dashboard/ModuleDetailsPane.js';
import { SplashScreen } from '../components/opentui/dashboard/SplashScreen.js';

interface DashboardTuiAppProps {
    config: Config;
}

const DashboardTuiApp = ({ config }: DashboardTuiAppProps) => {
    const { width, height } = useTerminalDimensions();
    const SIDEBAR_WIDTH = 28;

    // Data Hook (Reused from Ink Dashboard)
    const data = useDashboardData();
    const {
        modules,
        loading,
        error,
        isProcessing,
        systemResources,
        toasts,
        bulkOperationProgress,
        prefsManager,
        resourceHistory,
        autoRestartManager,
        gitBranch,
        cwdName,
        nodeVersion,
        theme,
        // triggerUpdate, executeModuleAction, executeBulkAction are used by the input hook
    } = data;

    // View State
    const [selectedScreen, setSelectedScreen] = useState<Screen>('dashboard');
    const [selectedModule, setSelectedModule] = useState(0);
    const [scrollOffset, setScrollOffset] = useState(0);
    const VISIBLE_ROWS = 6;

    const [searchMode, setSearchMode] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
    const [lastKey, setLastKey] = useState<string | null>(null);
    const [confirmAction, setConfirmAction] = useState<{
      action: 'stop' | 'restart' | 'bulk-start' | 'bulk-stop' | 'bulk-restart';
      moduleName?: string;
      moduleNames?: string[];
    } | null>(null);
    const [selectedModules, setSelectedModules] = useState<Set<string>>(new Set());
    const [showQuitConfirm, setShowQuitConfirm] = useState(false);

    // Debounce search query for fuzzy filtering
    useEffect(() => {
      const h = setTimeout(() => setDebouncedSearchQuery(searchQuery), 150);
      return () => clearTimeout(h);
    }, [searchQuery]);

    // Derive filtered and sorted modules from preferences
    const filteredModules = useMemo(() => {
      if (!debouncedSearchQuery) return modules;
      const fuse = new Fuse(modules, {
        keys: ['name', 'type'],
        threshold: 0.4,
        ignoreLocation: true,
      });
      const results = fuse.search(debouncedSearchQuery);
      return results.map((r: FuseResult<ModuleStatus>) => r.item);
    }, [modules, debouncedSearchQuery]);

    const sortedModules = useMemo(() => {
      return [...filteredModules].sort((a, b) => {
        const aFav = prefsManager.isFavorite(a.name);
        const bFav = prefsManager.isFavorite(b.name);
        if (aFav && !bFav) return -1;
        if (!aFav && bFav) return 1;
        return a.name.localeCompare(b.name);
      });
    }, [filteredModules, prefsManager]);

    // stats computed inline where needed (Sidebar already derives from modules)
    // const stats = useMemo(() => {
    //   const runningCount = modules.filter((m) => m.status === 'RUNNING').length;
    //   const stoppedCount = modules.filter((m) => m.status === 'STOPPED').length;
    //   return { runningCount, stoppedCount, total: modules.length };
    // }, [modules]);

    const selectedModuleStatus = sortedModules[selectedModule];
    const moduleConfig = selectedModuleStatus
      ? config.modules.find((m) => m.name === selectedModuleStatus.name) || null
      : null;

    // Keyboard handling extracted to hook for clarity
    useDashboardInput({
      screen: selectedScreen,
      setScreen: setSelectedScreen,
      searchMode,
      setSearchMode,
      searchQuery,
      setSearchQuery,
      selectedModule,
      setSelectedModule,
      sortedModules,
      confirmAction,
      setConfirmAction,
      selectedModules,
      setSelectedModules,
      lastKey,
      setLastKey,
      handleExit: () => process.exit(0),
      data,
      showQuitConfirm,
      setShowQuitConfirm,
    });

    // maintain scroll offset so selected item is visible
    useEffect(() => {
      if (selectedModule < scrollOffset) {
        setScrollOffset(selectedModule);
      } else if (selectedModule >= scrollOffset + VISIBLE_ROWS) {
        setScrollOffset(selectedModule - VISIBLE_ROWS + 1);
      }
    }, [selectedModule, scrollOffset, VISIBLE_ROWS]);

    // early return for loading or quit confirm or error
    if (loading) {
      return <SplashScreen theme={theme} />;
    }
    if (showQuitConfirm) {
      return (
        <Box flexGrow={1} flexDirection="column" alignItems="center" justifyContent="center">
          <Box
            borderStyle="double"
            borderColor="red"
            paddingX={2}
            paddingY={1}
            flexDirection="column"
            alignItems="center"
          >
            <Text bold color="red">
              ⚠️ Quit Canto?
            </Text>
            <Text>Are you sure you want to exit?</Text>
            <Box marginTop={1}>
              <Text bold color={theme.colors.success}>
                [Y] Yes{' '}
              </Text>
              <Text bold color={theme.colors.error}>
                [N] No
              </Text>
            </Box>
          </Box>
        </Box>
      );
    }
    if (error) {
      return (
        <Box padding={1} borderStyle="round" borderColor="red">
          <Text color="red">Error: {error}</Text>
        </Box>
      );
    }

    return (
        <Box width={width} height={height} flexDirection="row" backgroundColor={theme.colors.background}>
            <Sidebar
                 stats={{
                     runningCount: modules.filter(m => m.status === 'RUNNING').length,
                     stoppedCount: modules.filter(m => m.status === 'STOPPED').length,
                     total: modules.length
                 }}
                 selectedScreen={selectedScreen || 'dashboard'} // Ensure string
                 onNavigate={setSelectedScreen}
                 theme={theme}
                 width={SIDEBAR_WIDTH}
             />

            <Box flexDirection="column" flexGrow={1} marginLeft={1}>
                {selectedScreen === 'dashboard' ? (
                    <>
                        <ModernHeader
                            systemResources={systemResources}
                            resourceHistory={resourceHistory}
                            isProcessing={isProcessing}
                            theme={theme}
                        />

                        {/* Search Bar Info (Overlay?) */}
                        {searchMode && (
                            <Box
                                borderStyle="round"
                                borderColor={theme.colors.primary}
                                padding={1}
                                marginBottom={1}
                            >
                                <Text>
                                    <Text color={theme.colors.primary}>🔍 Search: </Text>
                                    <Text bold>{searchQuery}</Text>
                                    <Text color={theme.colors.primary}>_</Text>
                                    <Text dimColor> (ESC to clear)</Text>
                                </Text>
                            </Box>
                        )}

                        {/* Header showing module count and selection */}
                        <Box marginBottom={1}>
                            <Text bold color={theme.colors.warning}>
                                📦 {sortedModules.length} Module{sortedModules.length !== 1 ? 's' : ''}
                                {selectedModules.size > 0 && (
                                    <Text color={theme.colors.info}> • {selectedModules.size} selected</Text>
                                )}
                            </Text>
                        </Box>

                        {/* Modules */}
                        <Box
                            borderStyle="round"
                            borderColor={theme.colors.border}
                            paddingX={1}
                            paddingY={0}
                            marginBottom={1}
                            flexDirection="column"
                            flexGrow={1}
                            flexShrink={1}
                            overflow="hidden"
                            minWidth={0}
                        >
                            {sortedModules.length === 0 ? (
                                <Box
                                    flexGrow={1}
                                    justifyContent="center"
                                    alignItems="center"
                                    flexDirection="column"
                                >
                                    <Text dimColor>No modules match "{searchQuery}"</Text>
                                    <Text dimColor>Check your dev.config.yaml or clear search.</Text>
                                </Box>
                            ) : (
                                <Box
                                    flexDirection="column"
                                    flexGrow={1}
                                    flexShrink={1}
                                    overflow="hidden"
                                    minWidth={0}
                                >
                                    {sortedModules
                                        .slice(scrollOffset, scrollOffset + VISIBLE_ROWS)
                                        .map((module, index) => (
                                            <ModuleRow
                                                key={module.name}
                                                module={module}
                                                isSelected={index + scrollOffset === selectedModule}
                                                searchQuery={searchQuery}
                                                isFavorite={prefsManager.isFavorite(module.name)}
                                                isChecked={selectedModules.has(module.name)}
                                                autoRestartState={autoRestartManager.getState(module.name)}
                                                theme={theme}
                                            />
                                        ))}
                                    {sortedModules.length > VISIBLE_ROWS && (
                                        <Box marginTop={1} justifyContent="center">
                                            <Text dimColor>
                                                Scroll:{' '}
                                                {Math.round(
                                                    (scrollOffset / (sortedModules.length - VISIBLE_ROWS)) * 100
                                                )}% ({scrollOffset + 1}-{Math.min(sortedModules.length, scrollOffset + VISIBLE_ROWS)} of {sortedModules.length})
                                            </Text>
                                        </Box>
                                    )}
                                </Box>
                            )}
                        </Box>

                        {/* Module Details Pane (Fixed Layout to prevent list flicker) */}
                        <ModuleDetailsPane module={sortedModules[selectedModule]} theme={theme} />

                        {/* Unified Status Bar */}
                        <Box
                            borderStyle="round"
                            borderColor={theme.colors.border}
                            paddingX={1}
                            marginBottom={1}
                        >
                            {selectedModules.size > 0 ? (
                                <Box justifyContent="space-between" width="100%">
                                    <Box>
                                        <Text bold color={theme.colors.info}>
                                            {selectedModules.size} selected
                                        </Text>
                                        <Text> </Text>
                                        <Text backgroundColor={theme.colors.success} color="black" bold>{' [S] Start '}</Text>
                                        <Text> </Text>
                                        <Text backgroundColor={theme.colors.error} color="black" bold>{' [X] Stop '}</Text>
                                        <Text> </Text>
                                        <Text backgroundColor={theme.colors.warning} color="black" bold>{' [R] Restart '}</Text>
                                        <Text> </Text>
                                        <Text backgroundColor={theme.colors.muted} color="black">{' [Esc] Clear '}</Text>
                                    </Box>
                                </Box>
                            ) : (
                                <Box justifyContent="space-between" width="100%">
                                    <Box>
                                        <Text backgroundColor={theme.colors.border} color={theme.colors.primary}>{' [↕] '}</Text>
                                        <Text color={theme.colors.muted}> Nav </Text>
                                        <Text backgroundColor={theme.colors.border} color={theme.colors.success}>{' [↵] '}</Text>
                                        <Text color={theme.colors.muted}> Open </Text>
                                        <Text backgroundColor={theme.colors.border} color={theme.colors.warning}>{' [/] '}</Text>
                                        <Text color={theme.colors.muted}> Search </Text>
                                        <Text backgroundColor={theme.colors.border} color={theme.colors.info}>{' [F] '}</Text>
                                        <Text color={theme.colors.muted}> Fav </Text>
                                        <Text backgroundColor={theme.colors.border} color={theme.colors.primary}>{' [T] '}</Text>
                                        <Text color={theme.colors.muted}> Theme</Text>
                                    </Box>
                                    <Box>
                                        <Text dimColor color={theme.colors.muted}>
                                            {nodeVersion}
                                            {cwdName ? ` │ ${cwdName}` : ''}
                                            {gitBranch ? ` │ ${gitBranch}` : ''}
                                        </Text>
                                    </Box>
                                </Box>
                            )}
                        </Box>

                        {/* Toast Notifications */}
                        {toasts.length > 0 && (
                            <Box flexDirection="column">
                                {toasts.map((toast) => (
                                    <Box key={toast.id} marginBottom={0}>
                                        <Toast toast={toast} />
                                    </Box>
                                ))}
                            </Box>
                        )}

                        {/* Confirmation Modal - Bottom Position */}
                        {confirmAction && (
                            <Box
                                position="absolute"
                                width="100%"
                                height="100%"
                                flexDirection="column"
                                justifyContent="flex-end"
                                alignItems="center"
                            >
                                <Box
                                    width="100%"
                                    height={8}
                                    borderStyle="double"
                                    borderColor="yellow"
                                    flexDirection="column"
                                    alignItems="center"
                                    justifyContent="center"
                                    backgroundColor={theme.colors.background}
                                >
                                    <Text bold color="yellow">
                                        ⚠️ Confirm Action
                                    </Text>
                                    <Box marginTop={0}>
                                        {confirmAction.action.startsWith('bulk-') ? (
                                            <Text>
                                                Are you sure you want to{' '}
                                                <Text bold color={confirmAction.action.includes('stop') ? 'red' : 'green'}>
                                                    {confirmAction.action.replace('bulk-', '')}
                                                </Text>{' '}
                                                <Text bold color="cyan">
                                                    ALL {confirmAction.moduleNames?.length ?? 0} selected modules
                                                </Text>
                                                ?
                                            </Text>
                                        ) : (
                                            <Text>
                                                Are you sure you want to{' '}
                                                <Text bold color={confirmAction.action === 'stop' ? 'red' : 'green'}>
                                                    {confirmAction.action}
                                                </Text>{' '}
                                                <Text bold color="cyan">
                                                    {confirmAction.moduleName}
                                                </Text>
                                                ?
                                            </Text>
                                        )}
                                    </Box>
                                    <Box marginTop={1}>
                                        <Text dimColor>
                                            <Text color="green" bold>
                                                [Y]
                                            </Text>{' '}
                                            Confirm •{' '}
                                            <Text color="red" bold>
                                                [N]
                                            </Text>{' '}
                                            Cancel
                                        </Text>
                                    </Box>
                                </Box>
                            </Box>
                        )}

                        {/* Bulk Progress */}
                        {bulkOperationProgress && (
                            <Box borderStyle="double" borderColor="cyan" padding={2} marginTop={1}>
                                <Box flexDirection="column">
                                    <Text bold color="cyan">
                                        🔄 {bulkOperationProgress.operation}ing modules...
                                    </Text>
                                    <Box marginTop={1}>
                                        <Text>
                                            Progress: {bulkOperationProgress.completed}/{bulkOperationProgress.total}
                                        </Text>
                                    </Box>
                                    <Box marginTop={1}>
                                        <Text dimColor>
                                            {createBar(bulkOperationProgress.completed, bulkOperationProgress.total, 30)}
                                        </Text>
                                    </Box>
                                </Box>
                            </Box>
                        )}
                    </>
                ) : selectedScreen === 'logs' ? (
                     <LogsScreen
                         modules={modules}
                         initialModuleIndex={selectedModule}
                         onBack={() => setSelectedScreen('dashboard')}
                         height="100%"
                         width="100%"
                     />
                ) : selectedScreen === 'history' ? (
                     <HistoryScreen
                         onBack={() => setSelectedScreen('dashboard')}
                         theme={theme}
                     />
                ) : selectedScreen === 'module-details' ? (
                     selectedModuleStatus ? (
                         <ModuleDetailsScreen
                             module={selectedModuleStatus}
                             moduleConfig={moduleConfig}
                             onBack={() => setSelectedScreen('dashboard')}
                             onQuit={() => process.exit(0)}
                             theme={theme}
                         />
                     ) : (
                         <Box>
                             <Text color="red">No module selected.</Text>
                             <Text>Press 'b' to go back.</Text>
                         </Box>
                     )
                ) : selectedScreen === 'help' ? (
                    <HelpScreen
                        onBack={() => setSelectedScreen('dashboard')}
                        onQuit={() => process.exit(0)}
                        theme={theme}
                    />
                ) : selectedScreen === 'env' ? (
                    <EnvScreen
                        onBack={() => setSelectedScreen('dashboard')}
                        onQuit={() => process.exit(0)}
                        theme={theme}
                    />
                ) : selectedScreen === 'commander' ? (
                    <CommanderScreen
                        onBack={() => setSelectedScreen('dashboard')}
                        onQuit={() => process.exit(0)}
                        theme={theme}
                    />
                ) : selectedScreen === 'datahub' ? (
                    <DataHubScreen
                        onBack={() => setSelectedScreen('dashboard')}
                        onQuit={() => process.exit(0)}
                        theme={theme}
                    />
                ) : (
                    <Box flexDirection="column" flexGrow={1} alignItems="center" justifyContent="center">
                        <Text color="yellow">Screen '{selectedScreen}' not yet implemented in OpenTUI.</Text>
                        <Text>Press 'Ctrl+B' or navigate to Dashboard.</Text>
                    </Box>
                )}
            </Box>
        </Box>
    );
};

export async function dashboardTuiCommand(): Promise<void> {
    try {
        // Setup ProcessManager
        const processManager = ProcessManager.getInstance();
        const config = await loadConfig(); // Ensure config is loaded

        // Initialize renderer
        const renderer = await createCliRenderer();
        const root = createRoot(renderer);

        // Render
        root.render(<DashboardTuiApp config={config} />);

        // Handle cleanup
        const cleanup = async () => {
             try {
                root.unmount(); // Unmount React tree
                // renderer.clear(); // Clear screen not available on CliRenderer?
                process.stdout.write('\x1Bc'); // Manual clear if needed or just rely on exit
             } catch (e) {
                // Ignore cleanup errors
             }
             await processManager.stopAll();
             process.exit(0);
        };

        process.on('SIGINT', cleanup);
        process.on('SIGTERM', cleanup);

        // Keep alive
        await new Promise(() => {});

    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}
