import React from 'react';
import { Text } from '../primitives.js';

interface StatusBadgeProps {
  status: 'applied' | 'pending' | 'failed';
  theme: any;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, theme: _theme }) => {
  let color = 'gray';
  let text = 'UNKNOWN';

  switch (status) {
    case 'applied':
      color = 'green';
      text = 'APPLIED';
      break;
    case 'pending':
      color = 'yellow';
      text = 'PENDING';
      break;
    case 'failed':
      color = 'red';
      text = 'FAILED';
      break;
  }

  // Adjust to use theme if available/needed, but generic colors work well for status

  return (
    <Text color={color} bold>
      [{text}]
    </Text>
  );
};
