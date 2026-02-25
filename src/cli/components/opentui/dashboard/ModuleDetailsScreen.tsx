import React, { useState, useEffect, useRef } from 'react';
import { Box, Text } from '../primitives.js';
import type { ModuleStatus } from '../../../types.js';
import type { Module } from '../../../../config/schema.js';
import { LogTailer } from '../../../lib/log-tailer.js';
import { existsSync } from 'fs';
import { join } from 'path';
import LogViewer from '../LogViewer.js';
import { formatMemory, formatUptime } from '../../../../utils/resources/index.js';

interface ModuleDetailsScreenProps {
  module: ModuleStatus;
  moduleConfig: Module | null;
  onBack: () => void;
  onQuit: () => void;
  height?: number | string;
  width?: number | string;
  theme?: any;
}

export const ModuleDetailsScreen: React.FC<ModuleDetailsScreenProps> = ({
  module,
  moduleConfig,
  onBack,
  onQuit,
  height = '100%',
  width = '100%',
  theme,
}) => {
  const [logTailer] = useState(() => new LogTailer(50));
  const [logLines, setLogLines] = useState<string[]>([]);
  const latestLines = useRef<string[]>([]);
  const updateTimeout = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!module?.name) {
      setLogLines(['No module selected']);
      return;
    }

    const logPath = join(process.cwd(), 'tmp', 'logs', `${module.name}.log`);
    setLogLines([]);

    // OpenTUI logic - we can just start tailing.
    // Ideally check if file exists, but LogTailer handles some logic.
    if (!existsSync(logPath)) {
        setLogLines([`Log file not found: ${logPath}`]);
        // Don't return, maybe it gets created?
        // LogTailer watches file, so it might handle it?
        // Original code returned here. Let's keep consistency.
        if (!existsSync(logPath)) return;
    }

    logTailer.start(logPath);

    const unsubscribe = logTailer.subscribe((lines) => {
      latestLines.current = lines;
      // Throttle updates
      if (!updateTimeout.current) {
        updateTimeout.current = setTimeout(() => {
          setLogLines(latestLines.current);
          updateTimeout.current = null;
        }, 100);
      }
    });

    return () => {
      unsubscribe();
      if (updateTimeout.current) {
        clearTimeout(updateTimeout.current);
        updateTimeout.current = null;
      }
      logTailer.stop();
    };
  }, [module?.name, logTailer]);

  // LogViewer handles navigation (Arrows, PgUp/Down) internally?
  // We need to pass focus or handle global keys here too?
  // LogViewer in OpenTUI uses useKeyboard.
  // IMPORTANT: Nested useKeyboard might conflict if not careful,
  // but OpenTUI usually allows bubbling or priority?
  // Actually, LogViewer consumes keys.
  // We should rely on LogViewer for log navigation.
  // But we need to handle 'b' for Back.
  // LogViewer accepts onBack.

  const borderColor = theme?.colors?.primary || 'cyan';

  if (!module) {
      return (
          <Box flexDirection="column" padding={1}>
              <Text color="red">No module data available.</Text>
              <Text>Press 'b' to go back.</Text>
          </Box>
      );
  }

  return (
    <Box flexDirection="column" width={width} height={height} padding={1}>
      {/* Header */}
      <Box borderStyle="double" borderColor={borderColor} padding={1} marginBottom={1} width="100%">
        <Text bold color={borderColor}>
          📋 MODULE DETAILS: {module.name}
        </Text>
      </Box>

      {/* Content Container - Flex row or column? Column for details + logs below */}
      <Box flexDirection="column" flexGrow={1}>

          {/* Top Section: Info & Config side by side? Or stacked? */}
          {/* Let's stack for simplicity as TUI width can be limited */}

          {/* Basic Info */}
          <Box borderStyle="round" borderColor="gray" padding={1} marginBottom={1} flexDirection="column">
             <Text bold color="yellow">Basic Information</Text>
             <Box flexDirection="row" marginTop={1}>
                 <Box flexDirection="column" marginRight={4}>
                     <Text><Text bold>Type:</Text> {module.type}</Text>
                     <Text>
                         <Text bold>Status:</Text>{' '}
                         <Text color={module.status === 'RUNNING' ? 'green' : module.status === 'ERROR' ? 'red' : 'gray'}>
                             {module.status}
                         </Text>
                     </Text>
                 </Box>
                 <Box flexDirection="column">
                     {module.pid && <Text><Text bold>PID:</Text> {module.pid}</Text>}
                     {module.uptime !== undefined && <Text><Text bold>Uptime:</Text> {formatUptime(module.uptime)}</Text>}
                 </Box>
                 <Box flexDirection="column" marginLeft={4}>
                     {module.cpu !== undefined && <Text><Text bold>CPU:</Text> {module.cpu.toFixed(1)}%</Text>}
                     {module.memory !== undefined && <Text><Text bold>RAM:</Text> {formatMemory(module.memory / (1024 * 1024))}</Text>}
                 </Box>
             </Box>
          </Box>

          {/* Configuration (Collapsible? Or just show logic) */}
          {moduleConfig && (
            <Box borderStyle="round" borderColor="gray" padding={1} marginBottom={1} flexDirection="column">
               <Text bold color="yellow">Configuration</Text>
               <Box marginTop={1} flexDirection="column">
                   {moduleConfig.type === 'workspace' && (
                       <>
                           <Text><Text bold>Path:</Text> {moduleConfig.path}</Text>
                           <Text><Text bold>Dev:</Text> {moduleConfig.run?.dev || 'N/A'}</Text>
                       </>
                   )}
                   {moduleConfig.type === 'docker' && (
                       <Text><Text bold>Compose:</Text> {moduleConfig.composeFile}</Text>
                   )}
                   {/* Add more fields as needed */}
               </Box>
            </Box>
          )}

           {/* Logs */}
           <Box flexGrow={1} borderStyle="single" borderColor="gray" flexDirection="column">
               <LogViewer
                   lines={logLines}
                   height="100%"
                   width="100%"
                   title={`Real-time Logs (${module.name})`}
                   borderColor="gray"
                   onBack={onBack}
                   onQuit={onQuit}
                   onClear={() => logTailer.clear()}
               />
           </Box>
      </Box>

      {/* Footer */}
      <Box marginTop={1} borderStyle="single" borderColor="gray" width="100%">
         <Text dimColor>Press 'b' or ESC to go back • 'q' to quit • ↑↓ to scroll logs</Text>
      </Box>
    </Box>
  );
};
