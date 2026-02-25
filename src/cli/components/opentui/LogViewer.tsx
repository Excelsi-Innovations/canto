import React, { useState, useEffect } from 'react';
import { useKeyboard, useTerminalDimensions } from '@opentui/react';
import { copyToClipboard } from '../../utils/clipboard.js';
import { Box, Text } from './primitives.js';

interface LogViewerProps {
  lines: string[];
  // height/width handled by parent layout usually but can be passed
  height?: number | string;
  width?: number | string;
  scrollBoxHeight?: number;
  onBack?: () => void;
  onQuit?: () => void;
  onClear?: () => void;
  title?: string;
  subtitle?: string; // Added subtitle support
  borderColor?: string;
}

const LogViewer: React.FC<LogViewerProps> = ({
  lines,
  height = '100%',
  width = '100%',
  onBack,
  onQuit,
  onClear,
  title = 'LOGS VIEWER',
  subtitle,
  borderColor = 'gray',
}) => {
  // State
  const [scrollOffset, setScrollOffset] = useState(0);
  const [autoScroll, setAutoScroll] = useState(true);
  const [isCopyMode, setIsCopyMode] = useState(false);
  const [copyCount, setCopyCount] = useState('200');
  const [copyStatus, setCopyStatus] = useState<string | null>(null);

  // Dimensions needed for virtualization logic if we manually handle it,
  // or for passing to ScrollBox
  const { height: termHeight } = useTerminalDimensions();
  const viewerHeight = (typeof height === 'number' ? height : termHeight) - 4; // Approximate padding/header

  // Auto-scroll logic
  useEffect(() => {
    if (autoScroll && !isCopyMode) {
        // ScrollBox handles this differently usually, but let's assume manual control for now
        // to match Ink logic or we use <scrollbox> props.
        // For this pilot, manual virtualization (slicing lines) is safest to compare perf.
      const maxOffset = Math.max(0, lines.length - viewerHeight);
      setScrollOffset(maxOffset);
    }
  }, [lines.length, viewerHeight, autoScroll, isCopyMode]);

  // Clear status
  useEffect(() => {
    if (copyStatus) {
      const timer = setTimeout(() => setCopyStatus(null), 3000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [copyStatus]);

  // Keyboard Handling
  useKeyboard((key) => {
    // Copy Mode
    if (isCopyMode) {
      if (key.name === 'escape') {
        setIsCopyMode(false);
        setCopyCount('200');
        return;
      }
      if (key.name === 'return' || key.name === 'enter') {
        // Execution
         const count = parseInt(copyCount, 10);
        if (!isNaN(count) && count > 0) {
          const text = lines.slice(-count).join('\n');
          copyToClipboard(text)
            .then(() => setCopyStatus(`Copied last ${count} lines!`))
            .catch((err: unknown) => setCopyStatus(`Copy failed: ${String(err)}`));
        } else {
          setCopyStatus('Invalid number');
        }
        setIsCopyMode(false);
        return;
      }
      if (key.name === 'backspace') {
        setCopyCount(prev => prev.slice(0, -1));
        return;
      }
      // Number input
      if (/^\d$/.test(key.sequence)) {
        setCopyCount(prev => prev + key.sequence);
      }
      return;
    }

    // Normal Mode
    // Navigation
    if (key.name === 'up') {
        setScrollOffset(prev => {
            const next = Math.max(0, prev - 1);
            if (next !== prev) setAutoScroll(false);
            return next;
        });
    }
    if (key.name === 'down') {
        setScrollOffset(prev => {
            const max = Math.max(0, lines.length - viewerHeight);
            const next = Math.min(max, prev + 1);
            if (next >= max) setAutoScroll(true);
            return next;
        });
    }
    if (key.name === 'pageup') {
        setScrollOffset(prev => {
            const next = Math.max(0, prev - viewerHeight);
            if (next !== prev) setAutoScroll(false);
            return next;
        });
    }
    if (key.name === 'pagedown') {
         setScrollOffset(prev => {
            const max = Math.max(0, lines.length - viewerHeight);
            const next = Math.min(max, prev + viewerHeight);
            if (next >= max) setAutoScroll(true);
            return next;
        });
    }

    // Shortcuts
    if (key.sequence === 'g') {
        setScrollOffset(0);
        setAutoScroll(false);
    }
    if (key.sequence === 'G') {
         const max = Math.max(0, lines.length - viewerHeight);
         setScrollOffset(max);
         setAutoScroll(true);
    }
    if (key.sequence === 'c' || key.sequence === 'C') {
        setIsCopyMode(true);
        setCopyCount('200');
    }
    if (key.sequence === 'x' || key.sequence === 'X') {
        onClear?.();
        setCopyStatus('Logs cleared');
    }
    if (key.sequence === 'q' || key.sequence === 'Q') {
        onQuit?.();
    }
    if (key.sequence === 'b' || key.sequence === 'B' || key.name === 'escape') {
        onBack?.();
    }
  });

  // Rendering
  const displayLines = lines.slice(scrollOffset, scrollOffset + viewerHeight);

  // Cast generic width/height to any or string for stricter check avoidance if needed
  // Note: OpenTUI width='100%' is valid. 'auto' is valid. number is valid.
  // We need to cast our generic `string | number` to `any` because TS won't infer the specific union correctly.
  const containerWidth = width as any;
  const containerHeight = height as any;

  return (
    <Box
      flexDirection="column"
      width={containerWidth}
      height={containerHeight}
      borderStyle="rounded"
      borderColor={borderColor}
      padding={1} // paddingX={1} not strictly in standard props sometimes, using padding
    >
        {/* Header */}
        <Box
            borderStyle="single"
            border={['bottom']}
            borderColor={borderColor}
            marginBottom={1}
            width="100%"
            flexDirection="column" // Changed to column to stack title/subtitle
        >
            <Text bold color={borderColor === 'gray' ? 'white' : borderColor}>
                {title}
            </Text>
            {subtitle && (
                <Text dimColor color="gray">
                    {subtitle}
                </Text>
            )}
        </Box>

        {/* Content Area */}
        {isCopyMode ? (
             <Box flexDirection="column" alignItems="center" justifyContent="center" flexGrow={1}>
                <Text bold color="cyan">COPY LOGS</Text>
                <Text>How many lines to copy?</Text>
                <Box borderStyle="single" borderColor="cyan" padding={1} marginTop={1}>
                    <Text>{copyCount}_</Text>
                </Box>
                <Box marginTop={1}>
                    <Text dimColor>Enter to copy • Esc to cancel</Text>
                </Box>
             </Box>
        ) : (
            <Box flexDirection="column" flexGrow={1} overflow="hidden">
                {lines.length === 0 ? (
                    <Text dimColor>No logs available.</Text>
                ) : (
                    displayLines.map((line, i) => (
                        <LogLine key={scrollOffset + i} line={line} />
                    ))
                )}
            </Box>
        )}

        {/* Footer */}
        <Box borderStyle="single" borderColor="gray" marginTop={0} padding={0} width="100%">
             <Text dimColor>
                {autoScroll ? 'Following (Auto)' : 'Paused'} • {lines.length} lines • 'c' Copy • 'x' Clear
             </Text>
             {copyStatus && (
                 <Text bold color={copyStatus.includes('failed') ? 'red' : 'green'} marginLeft={2}>
                    {copyStatus}
                 </Text>
             )}
        </Box>
    </Box>
  );
};

// Helper for coloring
const LogLine: React.FC<{ line: string }> = ({ line }) => {
     const safeLine = line.replace(/\r/g, '');
     if (!safeLine.trim()) return <Text> </Text>;

     let color = undefined;
     if (/error|fail|fatal/i.test(safeLine)) color = 'red';
     else if (/warn/i.test(safeLine)) color = 'yellow';
     else if (/success|done/i.test(safeLine)) color = 'green';
     else if (/info|debug/i.test(safeLine)) color = 'cyan';

     return <Text color={color} wrap="word">{safeLine}</Text>;
};

export default LogViewer;
