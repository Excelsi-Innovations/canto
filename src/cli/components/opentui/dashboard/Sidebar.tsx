import React, { useState, useEffect } from 'react';
import { Box, Text } from '../primitives.js'; // Use OpenTUI wrappers
import type { Screen } from '../../../types.js';
import type { Theme } from '../../../../utils/preferences.js';
import { getCurrentQuote } from '../../../lib/branding.js';

interface SidebarProps {
  stats: {
    runningCount: number;
    stoppedCount: number;
    total: number;
  };
  selectedScreen: Screen;
  onNavigate: (screen: Screen) => void;
  theme: Theme;
  width?: number; // Added width prop for OpenTUI layout
}

export const Sidebar: React.FC<SidebarProps> = ({ stats, selectedScreen, theme, width = 28 }) => {
    const [quote, setQuote] = useState(getCurrentQuote());

    useEffect(() => {
      const interval = setInterval(() => {
        setQuote(getCurrentQuote());
      }, 30000);
      return () => clearInterval(interval);
    }, []);

    return (
      <Box
        flexDirection="column"
        width={width}
        flexShrink={0}
        borderStyle="rounded"
        borderColor={theme.colors.border}
        padding={1} // paddingX/Y not supported in OpenTUI primitive wrapper yet, generic padding
        height="100%"
      >
        {/* Compact Canto Logo - Centered */}
        <Box
          justifyContent="center"
          alignItems="center"
          marginBottom={1}
          flexGrow={0}
          flexShrink={0}
          width="100%" // Ensure centering works
        >
          <Box marginTop={1} alignItems="center" justifyContent="center">
            <Text dimColor color={theme.colors.muted}>
              The Dev Maestro
            </Text>
          </Box>
        </Box>

        {/* Stats Section with Pills */}
        <Box
          flexDirection="column"
          borderStyle="single"
          borderColor={theme.colors.border}
          padding={1}
          marginBottom={1}
        >
          <Box flexDirection="row" justifyContent="space-between" marginBottom={0} width="100%">
            <Text>Running</Text>
            <Text color={theme.colors.success} bold>
              {String(stats.runningCount)}
            </Text>
          </Box>
          <Box flexDirection="row" justifyContent="space-between" marginBottom={0} width="100%">
            <Text>Stopped</Text>
            <Text color={theme.colors.muted} bold>
              {String(stats.stoppedCount)}
            </Text>
          </Box>
          <Box
            marginTop={0}
            borderStyle="single"
            border={['bottom']}
            borderColor={theme.colors.border}
            width="100%"
            height={1}
          />
          <Box flexDirection="row" justifyContent="space-between" marginTop={0} width="100%">
            <Text>Total</Text>
            <Text color={theme.colors.info} bold>
              {String(stats.total)}
            </Text>
          </Box>
        </Box>

        {/* Navigation Menu */}
        <Box flexDirection="column" marginBottom={1} flexGrow={1}>
          <Box marginBottom={1}>
            <Text dimColor color={theme.colors.muted} underline>
              NAVIGATION
            </Text>
          </Box>

          <NavItem
            label="Dashboard"
            icon="🏠"
            hotkey="B"
            isActive={selectedScreen === 'dashboard'}
            theme={theme}
          />
          <NavItem
            label="Logs"
            icon="📄"
            hotkey="L"
            isActive={selectedScreen === 'logs'}
            theme={theme}
          />
          <NavItem
            label="History"
            icon="🕐"
            hotkey="I"
            isActive={selectedScreen === 'history'}
            theme={theme}
          />
          <NavItem
            label="Database"
            icon="🗄️"
            hotkey="M"
            isActive={selectedScreen === 'migrations'}
            theme={theme}
          />
          <NavItem
            label="Environment"
            icon="⚙️"
            hotkey="E"
            isActive={selectedScreen === 'env'}
            theme={theme}
          />
          <NavItem
            label="Commander"
            icon="👾"
            hotkey="C"
            isActive={selectedScreen === 'commander'}
            theme={theme}
          />
          <NavItem
            label="Help"
            icon="❓"
            hotkey="H"
            isActive={selectedScreen === 'help'}
            theme={theme}
          />
        </Box>

        {/* Footer - Hotkeys */}
        <Box
          marginTop={0}
          flexDirection="column"
          borderStyle="single"
          borderColor={theme.colors.border}
          padding={1}
        >
          <Text dimColor color={theme.colors.muted} underline>
            QUICK KEYS
          </Text>
          <Box marginTop={0} flexDirection="column">
            <Box flexDirection="row">
                <Text color={theme.colors.primary} bold>/</Text>
                <Text color={theme.colors.muted}> Search</Text>
            </Box>
            <Box flexDirection="row">
                <Text color={theme.colors.primary} bold>Space</Text>
                <Text color={theme.colors.muted}> Select</Text>
            </Box>
            <Box flexDirection="row">
                <Text color={theme.colors.primary} bold>Enter</Text>
                <Text color={theme.colors.muted}> Details</Text>
            </Box>
            <Box flexDirection="row">
                <Text color={theme.colors.primary} bold>M</Text>
                <Text color={theme.colors.muted}> Database</Text>
            </Box>
            <Box flexDirection="row">
                <Text color={theme.colors.error} bold>Q</Text>
                <Text color={theme.colors.muted}> Quit</Text>
            </Box>
          </Box>
        </Box>

        {/* Rotating Pessoa Quote */}
        <Box marginTop={1} marginBottom={0} flexDirection="column" alignItems="center" height={3} width="100%">
          <Text italic dimColor color={theme.colors.primary} wrap="word">
            {quote}
          </Text>
        </Box>
      </Box>
    );
};

const NavItem: React.FC<{
  label: string;
  icon: string;
  hotkey: string;
  isActive: boolean;
  theme: Theme;
}> = ({ label, icon, hotkey, isActive, theme }) => (
  <Box flexDirection="row" marginBottom={0} width="100%">
    <Text color={isActive ? theme.colors.primary : theme.colors.muted}>
      {isActive ? '▸ ' : '  '}
    </Text>
    <Box width={3}>
      <Text>{icon}</Text>
    </Box>
    <Text color={isActive ? theme.colors.primary : theme.colors.muted} bold={isActive}>
      {label}
    </Text>
    <Box flexGrow={1} />
    <Text color={theme.colors.muted} dimColor>
      {`[${hotkey}]`}
    </Text>
  </Box>
);
