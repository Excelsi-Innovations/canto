import { existsSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { diffEnvFiles } from '../../utils/env-diff.js';
import { icons, colors } from '../utils/display.js';
import React, { useState } from 'react';
import { Box, Text } from '../components/opentui/primitives.js';
import { useKeyboard, createRoot } from '@opentui/react';
import { createCliRenderer } from '@opentui/core';
import { loadConfig } from '../../config/parser.js';

export interface EnvCommandOptions {
  check?: boolean;
  fix?: boolean;
}

// Simple interactive prompt component mapped to OpenTUI
const EnvPrompt = ({
  missingKeys,
  onComplete,
}: {
  missingKeys: string[];
  onComplete: (values: Record<string, string>) => void;
}) => {
  const [index, setIndex] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({});
  const [currentValue, setCurrentValue] = useState('');

  const currentKey = missingKeys[index] ?? '';

  useKeyboard((key) => {
    // Escape to cancel (optional, though onComplete handles truth)
    if (key.name === 'escape') {
      process.exit(1);
    }

    if (key.name === 'return' || key.name === 'enter') {
      if (!currentKey) return;
      const newValues = { ...values, [currentKey]: currentValue };
      setValues(newValues);
      setCurrentValue('');

      if (index < missingKeys.length - 1) {
        setIndex(index + 1);
      } else {
        onComplete(newValues);
      }
      return;
    }

    if (key.name === 'backspace') {
      setCurrentValue((prev) => prev.slice(0, -1));
      return;
    }

    // Capture standard printable characters (rudimentary text input)
    if (key.name?.length === 1 && !key.ctrl && !key.meta) {
      setCurrentValue((prev) => prev + key.name);
    } else if (key.sequence?.length === 1 && !key.ctrl && !key.meta) {
      // fallback for shift keys
      setCurrentValue((prev) => prev + key.sequence);
    }
  });

  return (
    <Box flexDirection="column" padding={1}>
      <Box flexDirection="row">
        <Text>Enter value for </Text>
        <Text color="cyan">{currentKey}</Text>
        <Text>:</Text>
      </Box>
      <Box borderStyle="round" borderColor="blue" padding={1} marginTop={1}>
        <Text>{`${currentValue}_`}</Text>
      </Box>
      <Box marginTop={1}>
        <Text
          dimColor
        >{`(${String(index + 1)}/${String(missingKeys.length)}) Press Enter to confirm • Esc to cancel`}</Text>
      </Box>
    </Box>
  );
};

export async function envCommand(options: EnvCommandOptions): Promise<void> {
  const cwd = process.cwd();
  const envPath = join(cwd, '.env');
  const examplePath = join(cwd, '.env.example');

  // Smart Setup: Env Check
  if (options.check || options.fix) {
    if (!existsSync(examplePath)) {
      console.log(`${icons.warning} No .env.example found. Cannot check for missing variables.`);
      return;
    }

    const diff = diffEnvFiles(envPath, examplePath);

    if (diff.missingKeys.length === 0) {
      console.log(`${colors.success(icons.success)} Environment variables match .env.example`);
      return;
    }

    console.log(
      `${icons.warning} ${colors.yellow(`Missing ${diff.missingKeys.length} environment variables:`)}`
    );
    diff.missingKeys.forEach((key) => {
      console.log(`  ${colors.error(icons.bullet)} ${key}`);
    });

    if (options.fix) {
      console.log('');

      // Setup OpenTUI Environment
      const renderer = await createCliRenderer();
      const root = createRoot(renderer);

      const onComplete = (values: Record<string, string>) => {
        let content = '\n# Added by Canto\n';
        Object.entries(values).forEach(([key, val]) => {
          content += `${key}=${val}\n`;
        });

        appendFileSync(envPath, content);

        // Cleanup TUI and return to standard stdout
        root.unmount();
        process.stdout.write('\x1Bc'); // manual clear

        console.log(
          `\n${colors.success(icons.success)} Added ${Object.keys(values).length} variables to .env`
        );
        process.exit(0);
      };

      root.render(<EnvPrompt missingKeys={diff.missingKeys} onComplete={onComplete} />);

      // Wait forever (React handles exit in onComplete/useKeyboard)
      await new Promise(() => {});
    } else {
      console.log(`\nRun ${colors.cyan('canto env --fix')} to interactively add them.`);
      process.exit(1);
    }
  } else {
    // Default behavior: List environment variables from config
    const config = await loadConfig();
    console.log(`${icons.info} ${colors.bold('Environment Variables')}\n`);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    config.modules.forEach((mod: any) => {
      if (mod.env && Object.keys(mod.env).length > 0) {
        console.log(`${colors.cyan(icons.bullet)} ${colors.bold(mod.name)}`);
        Object.entries(mod.env).forEach(([k, v]) => {
          console.log(`  ${k}=${v}`);
        });
        console.log('');
      }
    });

    // Also run a passive check
    if (existsSync(examplePath)) {
      const diff = diffEnvFiles(envPath, examplePath);
      if (diff.missingKeys.length > 0) {
        console.log(
          `${icons.warning} ${colors.yellow(`Note: You have ${diff.missingKeys.length} missing variables defined in .env.example`)}`
        );
        console.log(`Run ${colors.cyan('canto env --fix')} to fix them.\n`);
      }
    }
  }
}
