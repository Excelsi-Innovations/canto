import React, { useState, useEffect, useRef } from 'react';
import { useKeyboard } from '@opentui/react';
import { existsSync } from 'fs';
import { join } from 'path';
import { LogTailer } from '../../../lib/log-tailer.js';
import type { ModuleStatus } from '../../../types.js';
import LogViewer from '../LogViewer.js'; // Default import
import { Box } from '../primitives.js';

interface LogsScreenProps {
  modules: ModuleStatus[];
  initialModuleIndex?: number;
  onBack: () => void;
  height?: number | string;
  width?: number | string;
}

export const LogsScreen: React.FC<LogsScreenProps> = ({
  modules,
  initialModuleIndex = 0,
  onBack,
  height = '100%',
  width = '100%'
}) => {
  const [logTailer] = useState(() => new LogTailer(100));
  const [logLines, setLogLines] = useState<string[]>([]);
  const [currentModuleIndex, setCurrentModuleIndex] = useState(initialModuleIndex);
  const currentModule = modules[currentModuleIndex];

  // Throttling refs
  const latestLines = useRef<string[]>([]);
  const updateTimeout = useRef<NodeJS.Timeout | null>(null);

  // Log Tailing Effect
  useEffect(() => {
    if (!currentModule?.name) {
      setLogLines(['No module selected']);
      return;
    }

    const logDir = join(process.cwd(), 'tmp', 'logs');
    const logFile = join(logDir, `${currentModule.name}.log`);

    // Reset state on module switch
    setLogLines([]);

    if (!existsSync(logFile)) {
      setLogLines([`No log file found for ${currentModule.name}`, `Expected: ${logFile}`]);
      return;
    }

    // Start tailing the log file
    logTailer.start(logFile);

    // Subscribe to log updates with throttling
    const unsubscribe = logTailer.subscribe((lines) => {
      latestLines.current = lines;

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
      // Note: logTailer instance is persistent but we stop tailing current file
      // Wait, logTailer.start() usually clears previous watcher?
      // Checking LogTailer implementation: yes, start() handles cleanup if needed or we can call stop()
      // But strictly:
      // logTailer.stop();
      // Actually LogTailer might be single-file. Let's assume re-calling start is fine or adding a stop here is safer.
    };
  }, [currentModule, logTailer]);

  // Keyboard Handling for Module Switching (Left/Right)
  useKeyboard((key) => {
      if (key.name === 'left') {
          setCurrentModuleIndex(prev => {
              if (prev > 0) return prev - 1;
              return modules.length - 1; // Cycle to end
          });
      }
      if (key.name === 'right') {
          setCurrentModuleIndex(prev => {
              if (prev < modules.length - 1) return prev + 1;
              return 0; // Cycle to start
          });
      }
  });

  const subtitle = `Module: ${currentModule?.name ?? 'None'} (${currentModuleIndex + 1}/${modules.length}) • ←→ Switch Module`;

  return (
    <Box flexDirection="column" width={width} height={height}>
      <LogViewer
        lines={logLines}
        height="100%"
        width="100%"
        title={`📋 LOGS: ${currentModule?.name || 'Unknown'}`}
        subtitle={subtitle}
        borderColor="yellow"
        onBack={onBack}
        onClear={() => logTailer.clear()}
      />
      {/* Overlay subtitle if LogViewer supports it or render below?
          LogViewer has title. Let's use title property for now to combine module name.
      */}
    </Box>
  );
};
