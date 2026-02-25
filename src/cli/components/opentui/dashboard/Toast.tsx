import React from 'react';
import { Box, Text } from '../primitives.js';

export interface ToastData {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

interface ToastProps {
  toast: ToastData;
}

export const Toast: React.FC<ToastProps> = ({ toast }) => {
  const config = {
    success: { color: 'green', icon: '✓', border: 'green' },
    error: { color: 'red', icon: '✗', border: 'red' },
    warning: { color: 'yellow', icon: '⚠', border: 'yellow' },
    info: { color: 'cyan', icon: 'ℹ', border: 'cyan' },
  } as const;

  const { color, icon, border } = config[toast.type];

  return (
    <Box borderStyle="round" borderColor={border} paddingX={1} flexShrink={1} minWidth={0}>
      <Text color={color} bold>
        {icon}
      </Text>
      <Box marginLeft={1} flexShrink={1} minWidth={0}>
        <Text wrap="word">{toast.message}</Text>
      </Box>
    </Box>
  );
};
