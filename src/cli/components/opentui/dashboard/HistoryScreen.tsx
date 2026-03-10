import React, { useState } from 'react';
import { useKeyboard } from '@opentui/react';
import { Box, Text } from '../primitives.js'; // Adjust path as needed
import { getPreferencesManager } from '../../../../utils/preferences-manager.js';

interface HistoryScreenProps {
  onBack: () => void;
  height?: number | string;
  width?: number | string;
  theme?: any;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  onBack,
  height = '100%',
  width = '100%',
  theme,
}) => {
  const prefsManager = getPreferencesManager();
  const [history, setHistory] = useState(() => prefsManager.getHistory(20));

  useKeyboard((key) => {
    if (key.name === 'b' || key.name === 'escape') {
      onBack();
    }
    if (key.name === 'r') {
      setHistory(prefsManager.getHistory(20));
    }
  });

  const formatTimestamp = (date: Date | string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const borderColor = theme?.colors?.primary || 'blue'; // Fallback

  return (
    <Box flexDirection="column" width={width} height={height} padding={1}>
      {/* Header */}
      <Box borderStyle="double" borderColor={borderColor} padding={1} marginBottom={1} width="100%">
        <Box flexDirection="column" flexGrow={1}>
          <Text bold color={borderColor}>
            📜 COMMAND HISTORY
          </Text>
          <Box marginTop={1}>
            <Text dimColor>Last 20 commands • Press [r] to refresh</Text>
          </Box>
        </Box>
      </Box>

      {/* Content */}
      <Box
        borderStyle="round"
        borderColor="gray"
        padding={1}
        flexDirection="column"
        flexGrow={1}
        overflow="hidden"
      >
        {history.length === 0 ? (
          <Text dimColor>No command history yet</Text>
        ) : (
          history.map((entry, index) => (
            <Box key={index} marginBottom={0}>
              <Text>
                <span color={entry.success ? 'green' : 'red'}>{entry.success ? '✓' : '✗'}</span>{' '}
                <strong>{entry.command}</strong>
                {entry.module ? <span color="gray">{` (${entry.module})`}</span> : null}
                <span color="gray">{` • ${formatTimestamp(entry.timestamp)}`}</span>
              </Text>
            </Box>
          ))
        )}
      </Box>

      {/* Footer */}
      <Box borderStyle="single" borderColor="gray" padding={1} marginTop={0} width="100%">
        <Text dimColor>Press 'b' or ESC to go back • Press 'r' to refresh</Text>
      </Box>
    </Box>
  );
};
