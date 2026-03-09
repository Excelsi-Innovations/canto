import React, { useMemo } from 'react';
import { Box, Text } from '../primitives.js';
import type { ModuleStatus } from '../../../types.js';
import { getAlertIcon, getAlertColor } from '../../../lib/resource-alerts.js';
import type { ModuleRestartState } from '../../../lib/auto-restart-manager.js';
import { getStatusConfig, getAutoRestartInfo, getModuleAlert } from './ModuleStatusUtils.js';
import type { Theme } from '../../../../utils/preferences.js';

interface ModuleRowProps {
  module: ModuleStatus;
  isSelected: boolean;
  searchQuery?: string;
  isFavorite?: boolean;
  autoRestartState?: ModuleRestartState | null;
  isChecked?: boolean;
  theme: Theme;
  width?: number | string;
}

/**
 * Highlights the search query within the module name (memoized)
 */
function useHighlightedText(text: string, query: string): React.ReactNode {
  return useMemo(() => {
    if (!query) {
      return <Text>{text}</Text>;
    }

    const lowerText = text.toLowerCase();
    const lowerQuery = query.toLowerCase();
    const index = lowerText.indexOf(lowerQuery);

    if (index === -1) {
      return <Text>{text}</Text>;
    }

    const before = text.substring(0, index);
    const match = text.substring(index, index + query.length);
    const after = text.substring(index + query.length);

    // return fragment so caller can embed the pieces without wrapping them in another Text
    return (
      <>
        <Text>{before}</Text>
        <Text color="cyan" bold>
          {match}
        </Text>
        <Text>{after}</Text>
      </>
    );
  }, [text, query]);
}

export const ModuleRow: React.FC<ModuleRowProps> = React.memo(
  ({
    module,
    isSelected,
    searchQuery,
    isFavorite = false,
    autoRestartState = null,
    isChecked = false,
    theme,
  }) => {
    // Enhanced status badges with colors using shared util
    const status = getStatusConfig(module.status, theme);

    const favoriteIcon = isFavorite ? '★' : '☆';
    const checkboxIcon = isChecked ? '☑' : '☐';
    const highlightedName = useHighlightedText(module.name, searchQuery ?? '');

    // Check for resource alerts using shared util
    const alert = getModuleAlert(module);

    // Format auto-restart info using shared util
    const autoRestartInfo = useMemo(() => getAutoRestartInfo(autoRestartState), [autoRestartState]);

    return (
      <Box marginBottom={1} flexDirection="column" overflow="hidden" minWidth={0}>
        <Box flexDirection="row" flexGrow={1} flexShrink={1} minWidth={0} overflow="hidden">
          <Box
            flexGrow={1}
            flexShrink={1}
            minWidth={0}
            overflow="hidden"
            backgroundColor={isSelected ? 'blue' : undefined}
          >
            <Text color={isSelected ? 'white' : undefined} wrap="none">
              {isSelected ? '❯ ' : '  '}
              <Text color={isChecked ? 'cyan' : 'gray'}>{checkboxIcon}</Text>{' '}
              <Text color={isFavorite ? 'yellow' : 'gray'}>{favoriteIcon}</Text>{' '}
              <Text color={status.color}>{status.icon}</Text> {highlightedName}
            </Text>
          </Box>

          {/* Type - flexible width */}
          <Box width={12} flexShrink={1} marginLeft={1} overflow="hidden">
            <Text wrap="none" color="gray">
              {module.type}
            </Text>
          </Box>

          {/* Status Text - explicit state */}
          <Box width={12} flexShrink={1} marginLeft={1} overflow="hidden">
            <Text
              wrap="none"
              color={
                module.status === 'RUNNING'
                  ? 'green'
                  : module.status === 'STOPPED'
                  ? 'gray'
                  : 'yellow'
              }
            >
              {autoRestartInfo?.isRestarting ? 'RESTARTING' : module.status}
            </Text>
          </Box>

          {/* Badges/Alerts - flexible width, shrinks first */}
          <Box width={18} flexShrink={2} justifyContent="flex-end" overflow="hidden" minWidth={0}>
            <Text wrap="none">
              {alert && (
                <Text color={getAlertColor(alert.level)}> {getAlertIcon(alert.level)}</Text>
              )}
              {autoRestartInfo && !autoRestartInfo.isRestarting && (
                <Text color="cyan"> 🔄{autoRestartInfo.secondsRemaining}s</Text>
              )}
              {autoRestartInfo?.isRestarting && <Text color="yellow"> ⟳</Text>}
            </Text>
          </Box>
        </Box>
      </Box>
    );
  },
  (prev, next) => {
    // replicate memo comparison from original
    const areEqual =
      prev.module.name === next.module.name &&
      prev.module.status === next.module.status &&
      prev.module.pid === next.module.pid &&
      prev.module.cpu === next.module.cpu &&
      prev.module.memory === next.module.memory &&
      prev.isSelected === next.isSelected &&
      prev.searchQuery === next.searchQuery &&
      prev.isFavorite === next.isFavorite &&
      prev.isChecked === next.isChecked &&
      prev.theme === next.theme;

    if (!areEqual) return false;

    const prevContainers = prev.module.containers ?? [];
    const nextContainers = next.module.containers ?? [];
    if (prevContainers.length !== nextContainers.length) return false;

    const prevRestart = prev.autoRestartState;
    const nextRestart = next.autoRestartState;
    if (prevRestart && nextRestart) {
      if (
        prevRestart.retryCount !== nextRestart.retryCount ||
        prevRestart.isRestarting !== nextRestart.isRestarting ||
        prevRestart.nextRetryAt?.getTime() !== nextRestart.nextRetryAt?.getTime()
      ) {
        return false;
      }
    } else if (prevRestart !== nextRestart) {
      return false;
    }

    return true;
  }
);

ModuleRow.displayName = 'ModuleRow';
