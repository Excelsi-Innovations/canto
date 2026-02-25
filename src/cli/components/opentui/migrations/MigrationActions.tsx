import React from 'react';
import { Box, Text } from '../primitives.js';

interface MigrationActionsProps {
  canRollback: boolean;
  canReset: boolean;
  theme: any;
}

export const MigrationActions: React.FC<MigrationActionsProps> = ({
  canRollback,
  canReset,
  theme,
}) => {
    const borderColor = theme?.colors?.border || 'gray';

    return (
        <Box
            marginTop={1}
            flexDirection="row"
            borderStyle="round"
            borderColor={borderColor}
            padding={1}
        >
             <Box marginRight={2} flexDirection="row">
                 <Text bold color="cyan">A</Text>
                 <Text> Apply Pending</Text>
             </Box>
             <Box marginRight={2} flexDirection="row">
                 <Text bold color="cyan">R</Text>
                 <Text> Refresh</Text>
             </Box>

             {canRollback && (
                 <Box marginRight={2} flexDirection="row">
                     <Text bold color="yellow">U</Text>
                     <Text> Undo Last</Text>
                 </Box>
             )}

             {canReset && (
                 <Box marginRight={2} flexDirection="row">
                     <Text bold color="red">X</Text>
                     <Text> Reset DB</Text>
                 </Box>
             )}

             <Box flexDirection="row">
                 <Text dimColor>↑/↓ Select • Enter Details</Text>
             </Box>
        </Box>
    );
};
