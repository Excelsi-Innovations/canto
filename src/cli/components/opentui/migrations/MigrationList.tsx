import React from 'react';
import { Box, Text } from '../primitives.js';
import { StatusBadge } from './StatusBadge.js';

interface MigrationListProps {
  migrations: any[]; // Using any to avoid importing types for now, or import correctly
  selectedIndex: number;
  theme: any;
}

export const MigrationList: React.FC<MigrationListProps> = ({
  migrations,
  selectedIndex,
  theme,
}) => {
    // OpenTUI viewport logic handled by parent or simple slice here?
    // Let's use simple slice logic similar to original

    const VIEWPORT_HEIGHT = 10;
    let start = 0;
    if (selectedIndex >= VIEWPORT_HEIGHT) {
        start = selectedIndex - VIEWPORT_HEIGHT + 1;
    }
    const end = Math.min(start + VIEWPORT_HEIGHT, migrations.length);
    const visibleItems = migrations.slice(start, end);

    const borderColor = theme?.colors?.border || 'gray';

    return (
        <Box
            flexDirection="column"
            borderStyle="single"
            borderColor={borderColor}
            padding={1}
            height={VIEWPORT_HEIGHT + 2}
        >
            {visibleItems.length === 0 ? (
                <Text dimColor>No migrations found.</Text>
            ) : (
                visibleItems.map((migration, index) => {
                    const absoluteIndex = start + index;
                    const isSelected = absoluteIndex === selectedIndex;

                    return (
                        <Box key={migration.id} flexDirection="row">
                             <Text>{isSelected ? '> ' : '  '}</Text>
                             <Box width={12}>
                                 <StatusBadge status={migration.status} theme={theme} />
                             </Box>
                             <Box marginLeft={1}>
                                 <Text color={isSelected ? 'cyan' : 'white'}>
                                     {migration.id}
                                 </Text>
                             </Box>
                        </Box>
                    );
                })
            )}
        </Box>
    );
};
