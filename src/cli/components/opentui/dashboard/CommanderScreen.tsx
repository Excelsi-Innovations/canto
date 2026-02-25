import React, { useState, useEffect, useMemo } from 'react';
import { useKeyboard, useTerminalDimensions } from '@opentui/react';
import { Box, Text } from '../primitives.js';
import { TaskScanner, type Task } from '../../../../lib/commander/scanner.js';
import { TaskRunner } from '../../../../lib/commander/runner.js';
import { ProcessManager } from '../../../../processes/manager.js';

interface CommanderScreenProps {
  onBack: () => void;
  onQuit: () => void;
  theme?: any;
  height?: number | string;
  width?: number | string;
}

export const CommanderScreen: React.FC<CommanderScreenProps> = ({
    onBack,
    onQuit,
    theme,
    height = '100%',
    width = '100%'
}) => {
    // State
    const [tasks, setTasks] = useState<Task[]>([]);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [runningTasks, setRunningTasks] = useState<Set<string>>(new Set());
    const [outputLines, setOutputLines] = useState<string[]>([]);
    const [scrollOffset, setScrollOffset] = useState(0);
    const [filter, setFilter] = useState('');
    const [taskListOffset, setTaskListOffset] = useState(0);
    const [isSearching, setIsSearching] = useState(false);

    const processManager = useMemo(() => ProcessManager.getInstance(), []);

    // Dimensions
    const { height: termHeight } = useTerminalDimensions();
    // Reserve space for header (3), filter (3), footer (3) -> ~9 lines
    // Viewport height logic:
    const viewportHeight = Math.max(5, termHeight - 12);

    // Dependencies
    const scanner = useMemo(() => new TaskScanner(), []);
    const runner = useMemo(() => new TaskRunner(processManager), [processManager]);

    // Load tasks
    useEffect(() => {
      const loadTasks = async () => {
        try {
          const foundTasks = await scanner.scan();
          setTasks(foundTasks);
        } catch {
          // Silently handle scan errors
        } finally {
          setLoading(false);
        }
      };
      loadTasks();
    }, [scanner]);

    const filteredTasks = useMemo(() => {
      return tasks.filter((t) => t.name.toLowerCase().includes(filter.toLowerCase()));
    }, [tasks, filter]);

    // Reset viewport on filter change
    useEffect(() => {
        setSelectedIndex(0);
        setTaskListOffset(0);
    }, [filter]);

    // Logs Subscription
    useEffect(() => {
        const task = filteredTasks[selectedIndex];
        if (!task) {
          setOutputLines([]);
          return;
        }

        // Load initial history
        const logs = processManager.getLogs(task.id);
        const fullLog = logs.join('');
        const lines = fullLog.split('\n');
        if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
        setOutputLines(lines.slice(-50)); // Keep more history?

        const unsubscribe = processManager.subscribe(task.id, (chunk) => {
          const newLines = chunk.split('\n');
          setOutputLines((prev) => {
             // Simple append logic
             return [...prev, ...newLines].slice(-50);
          });
        });

        return () => {
          unsubscribe();
        };
      }, [selectedIndex, filteredTasks, processManager]);

    // Keyboard Handling
    useKeyboard(async (key) => {
        // SEARCH MODE
        if (isSearching) {
            if (key.name === 'escape' || key.name === 'return' || key.name === 'enter') {
                setIsSearching(false);
                return;
            }
            if (key.name === 'backspace') {
                setFilter(prev => prev.slice(0, -1));
                return;
            }
            if (key.name.length === 1 && !key.ctrl && !key.meta) {
                 setFilter(prev => prev + key.name);
            }
            return;
        }

        // NORMAL MODE
        // Search Toggle
        if (key.sequence === '/') {
            setIsSearching(true);
            return;
        }

        // Quit
        if (key.name === 'q') {
            onQuit();
            return;
        }

        // Back
        if (key.name === 'b' || key.name === 'escape') {
            if (filter) {
                setFilter(''); // Clear filter first
                return;
            }
            onBack();
            return;
        }

        // Navigation (Task List)
        if (key.name === 'up' || key.name === 'k') {
            const newIndex = Math.max(0, selectedIndex - 1);
            setSelectedIndex(newIndex);
            if (newIndex < taskListOffset) {
                setTaskListOffset(newIndex);
            }
        }

        if (key.name === 'down' || key.name === 'j') {
            const newIndex = Math.min(filteredTasks.length - 1, selectedIndex + 1);
            setSelectedIndex(newIndex);
            // If we move past visible area?
            // We need to know visibleTaskCount for accurate scrolling logic.
            // Let's assume viewportHeight as valid count.
            if (newIndex >= taskListOffset + viewportHeight) {
                setTaskListOffset(newIndex - viewportHeight + 1);
            }
        }

        // Output Scrolling
        if (key.name === 'pageup') {
             setScrollOffset(prev => Math.min(Math.max(0, outputLines.length - 10), prev + 10));
        }
        if (key.name === 'pagedown') {
             setScrollOffset(prev => Math.max(0, prev - 10));
        }

        const selectedTask = filteredTasks[selectedIndex];

        // Stop Task
        if (key.name === 'x' || (key.name === 'c' && key.ctrl)) {
             if (selectedTask && runningTasks.has(selectedTask.id)) {
                 await runner.stop(selectedTask.id);
                 setRunningTasks(prev => {
                     const n = new Set(prev);
                     n.delete(selectedTask.id);
                     return n;
                 });
                 setOutputLines(prev => [...prev, '> Task stopped by user.']);
             }
        }

        // Run Task
        if (key.name === 'return' || key.name === 'enter') {
             if (selectedTask) {
                 try {
                     setRunningTasks(prev => new Set(prev).add(selectedTask.id));
                     setOutputLines(prev => [...prev, `> Starting task: ${selectedTask.name}...`]);
                     await runner.run(selectedTask);
                 } catch (error) {
                    const errorMessage = error instanceof Error ? error.message : String(error);
                    setOutputLines(prev => [...prev, `Error: ${errorMessage}`]);
                    setRunningTasks(prev => {
                        const n = new Set(prev);
                        n.delete(selectedTask.id);
                        return n;
                    });
                 }
             }
        }
    });

    const borderColor = theme?.colors?.primary || 'cyan';

    // Helper to render output lines
    const renderOutput = () => {
         const BUFFER_SIZE = viewportHeight + 5; // A bit more than visible
         const totalLines = outputLines.length;
         const end = Math.max(0, totalLines - scrollOffset);
         const start = Math.max(0, end - BUFFER_SIZE);
         const visibleLines = outputLines.slice(start, end);

         return visibleLines.map((line, i) => (
             <Text key={i} color="white">
                 {line}
             </Text>
         ));
    };

    return (
        <Box flexDirection="column" width={width} height={height} padding={1}>
             {/* Header */}
            <Box borderStyle="double" borderColor={borderColor} padding={1} marginBottom={1} width="100%">
                 <Text bold color={borderColor}>⚡ COMMANDER</Text>
            </Box>

             {/* Main Content */}
            <Box flexDirection="row" flexGrow={1} height={viewportHeight + 2}> {/* Explicit height for row container to aid flex */}

                 {/* Left Panel: Task List */}
                 <Box
                    flexDirection="column"
                    width="35%"
                    marginRight={1}
                    borderStyle="single"
                    borderColor="gray"
                 >
                     {/* Loading Indicator */}
                     {loading && (
                         <Box paddingX={1}>
                             <Text dimColor>Loading tasks...</Text>
                         </Box>
                     )}

                     {/* Search/Filter Bar */}
                     {!loading && filter && !isSearching && (
                         <Box borderStyle="single" borderColor="gray">
                             <Text>Filter: <Text bold color="cyan">{filter}</Text></Text>
                         </Box>
                     )}
                     {!loading && isSearching && (
                         <Box borderStyle="single" borderColor="cyan">
                             <Text>Search: <Text bold color="cyan">{filter}█</Text></Text>
                         </Box>
                     )}

                     {/* List */}
                     <Box flexDirection="column" padding={1} flexGrow={1}>
                         {filteredTasks.slice(taskListOffset, taskListOffset + viewportHeight).map((task, i) => {
                             const index = taskListOffset + i;
                             const isSelected = index === selectedIndex;
                             const isRunning = runningTasks.has(task.id);

                             return (
                                 <Box key={task.id} flexDirection="row">
                                     <Text>{isSelected ? '> ' : '  '}</Text>
                                     <Text color={isRunning ? 'green' : 'gray'}>{isRunning ? '● ' : '○ '}</Text>
                                     <Text color={isSelected ? 'cyan' : 'white'}>{task.name.slice(0, 24)}</Text>
                                 </Box>
                             );
                         })}
                     </Box>
                 </Box>

                 {/* Right Panel: Output */}
                 <Box
                    flexDirection="column"
                    flexGrow={1}
                    borderStyle="round"
                    borderColor="gray"
                    padding={1}
                 >
                     <Box flexDirection="row" justifyContent="space-between" marginBottom={1}>
                         <Text bold underline color="gray">Task Output</Text>
                         {scrollOffset > 0 && <Text color="cyan">Scrolling ({scrollOffset})</Text>}
                     </Box>
                     <Box flexDirection="column" flexGrow={1} overflow="hidden">
                         {renderOutput()}
                     </Box>
                 </Box>
            </Box>

            {/* Footer */}
            <Box marginTop={1} borderStyle="single" borderColor="gray" width="100%">
                 <Text dimColor>Enter: Run • /: Search • X: Stop • B/Esc: Back</Text>
            </Box>
        </Box>
    );
};
