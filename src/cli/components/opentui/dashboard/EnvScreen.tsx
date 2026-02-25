import React, { useState, useEffect } from 'react';
import { useKeyboard } from '@opentui/react';
import { Box, Text } from '../primitives.js';
import { readdirSync, readFileSync, statSync, existsSync } from 'fs';
import { join } from 'path';
import { diffEnvFiles } from '../../../../utils/env-diff.js';

interface EnvFile {
  name: string;
  path: string;
  size: number;
  isValid: boolean;
  missingKeys: string[];
}

interface EnvScreenProps {
    onBack: () => void;
    onQuit: () => void;
    height?: number | string;
    width?: number | string;
    theme?: any;
}

export const EnvScreen: React.FC<EnvScreenProps> = ({
    onBack,
    onQuit,
    height = '100%',
    width = '100%',
    theme
}) => {
  const [envFiles, setEnvFiles] = useState<EnvFile[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [viewedFileContent, setViewedFileContent] = useState<string | null>(null);
  const [scrollOffset, setScrollOffset] = useState(0);
  const MAX_LINES = 15; // Limit viewport

  // Load .env files on mount
  useEffect(() => {
    try {
      const cwd = process.cwd();
      const files = readdirSync(cwd)
        .filter((f) => f.startsWith('.env') && statSync(join(cwd, f)).isFile())
        .map((f) => {
          const path = join(cwd, f);
          const examplePath = join(cwd, '.env.example');
          let isValid = true;
          let missingKeys: string[] = [];

          if (existsSync(examplePath)) {
            const diff = diffEnvFiles(path, examplePath);
            ({ missingKeys } = diff);
            isValid = missingKeys.length === 0;
          }

          return {
            name: f,
            path,
            size: statSync(path).size,
            isValid,
            missingKeys,
          };
        });
      setEnvFiles(files);
    } catch {
      // Silently handle env scan errors
    }
  }, []);

  useKeyboard((key) => {
    if (viewedFileContent !== null) {
      // View Mode
      if (key.name === 'b' || key.name === 'escape' || key.name === 'backspace') {
        setViewedFileContent(null);
        setScrollOffset(0);
      } else if (key.name === 'up') {
        setScrollOffset((prev) => Math.max(0, prev - 1));
      } else if (key.name === 'down') {
        const lines = viewedFileContent.split('\n').length;
        setScrollOffset((prev) => (prev + MAX_LINES < lines ? prev + 1 : prev));
      }
      return;
    }

    // List Mode
    if (key.name === 'q') {
      onQuit();
    } else if (key.name === 'b' || key.name === 'escape') {
      onBack();
    } else if (key.name === 'up') {
      setSelectedIndex((prev) => Math.max(0, prev - 1));
    } else if (key.name === 'down') {
      setSelectedIndex((prev) => Math.min(envFiles.length - 1, prev + 1));
    } else if (key.name === 'return' || key.name === 'enter') {
      if (envFiles[selectedIndex]) {
        try {
          // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
          const content = readFileSync(envFiles[selectedIndex]!.path, 'utf-8');
          setViewedFileContent(content);
          setScrollOffset(0);
        } catch (err) {
            const errorMsg = err instanceof Error ? err.message : String(err);
          setViewedFileContent(`Error reading file: ${errorMsg}`);
        }
      }
    }
  });

  const borderColor = theme?.colors?.primary || 'cyan';

  if (viewedFileContent !== null) {
    const allLines = viewedFileContent.split(/\r?\n/);
    const visibleLines = allLines.slice(scrollOffset, scrollOffset + MAX_LINES);
    const totalLines = allLines.length;

    return (
      <Box flexDirection="column" padding={1} width={width} height={height}>
        <Box borderStyle="double" borderColor="magenta" padding={1} marginBottom={1} width="100%">
          <Text bold color="magenta">
            📄 VIEWING: {envFiles[selectedIndex]?.name} ({totalLines} lines)
          </Text>
        </Box>
        <Box
          borderStyle="round"
          borderColor="gray"
          padding={1}
          flexDirection="column"
          flexGrow={1}
        >
          {visibleLines.length === 0 ? (
            <Text dimColor>File is empty</Text>
          ) : (
            visibleLines.map((line, i) => {
              // Better parsing: find first equals sign
              const eqIndex = line.indexOf('=');
              if (eqIndex > 0 && !line.trim().startsWith('#')) {
                const keyStr = line.substring(0, eqIndex);
                const val = line.substring(eqIndex + 1);
                return (
                  <Text key={i + scrollOffset}>
                    <Text color="cyan">{keyStr}</Text>
                    <Text>=</Text>
                    <Text color="green">{val}</Text>
                  </Text>
                );
              }
              // Comments or empty lines
              return (
                <Text key={i + scrollOffset} dimColor>
                  {line || ' '}
                </Text>
              );
            })
          )}
        </Box>
        <Box marginTop={0} width="100%">
          <Text dimColor>Scroll: ↑↓ • Back: 'b'</Text>
          <Box marginLeft={1}>
             <Text dimColor>
                {Math.min(scrollOffset + MAX_LINES, totalLines)}/{totalLines}
             </Text>
          </Box>
        </Box>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" padding={1} width={width} height={height}>
      <Box
        borderStyle="double"
        borderColor={borderColor}
        padding={1}
        marginBottom={1}
        width="100%"
      >
        <Text bold color={borderColor}>
          🔧 ENVIRONMENT VARIABLES
        </Text>
      </Box>

      <Box borderStyle="round" borderColor="gray" padding={1} flexDirection="column" flexGrow={1}>
        <Text color="yellow" bold>
          Detected Environment Files:
        </Text>
        <Box marginTop={1} flexDirection="column">
          {envFiles.length === 0 ? (
            <Text dimColor>No .env files found in current directory.</Text>
          ) : (
            envFiles.map((file, index) => (
              <Box key={file.name} flexDirection="row">
                <Text color={index === selectedIndex ? 'magenta' : 'white'}>
                  {index === selectedIndex ? '> ' : '  '}
                </Text>

                <Box marginRight={1}>
                  {file.isValid ? <Text color="green">✓</Text> : <Text color="yellow">⚠</Text>}
                </Box>

                <Text color={index === selectedIndex ? 'magenta' : 'white'}>{file.name}</Text>

                {!file.isValid && (
                  <Box marginLeft={1}>
                    <Text dimColor color="yellow">
                      ({file.missingKeys.length} missing)
                    </Text>
                  </Box>
                )}

                <Box flexGrow={1} />
                <Text dimColor>{file.size} bytes</Text>
              </Box>
            ))
          )}
        </Box>
      </Box>

      <Box marginTop={1} width="100%" borderStyle="single" borderColor="gray">
        <Text dimColor>Use ↑↓ to navigate • Enter to view content • 'b' to back • 'q' to quit</Text>
      </Box>
    </Box>
  );
};
