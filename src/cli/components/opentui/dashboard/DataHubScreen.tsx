import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useKeyboard } from '@opentui/react';
import { Box, Text } from '../primitives.js';
import { MigrationService } from '../../../../lib/migrations/service.js';
import { type Migration } from '../../../../lib/migrations/types.js';
import { type IMigrationDriver } from '../../../../lib/migrations/driver.interface.js';
import { MigrationList } from '../migrations/MigrationList.js';
import { MigrationActions } from '../migrations/MigrationActions.js';
import { exec } from 'child_process';
import { promisify } from 'util';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

const execAsync = promisify(exec);

interface DataHubScreenProps {
  onBack: () => void;
  onQuit: () => void;
  theme?: any;
  height?: number | string;
  width?: number | string;
}

type Tab = 'migrations' | 'seeds' | 'ops';

interface SeedScript {
  name: string;
  command: string;
}

export const DataHubScreen: React.FC<DataHubScreenProps> = ({
    onBack,
    onQuit,
    theme,
    height = '100%',
    width = '100%'
}) => {
  const cwd = process.cwd();
  const [activeTab, setActiveTab] = useState<Tab>('migrations');
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string>('Initializing...');
  const [error, setError] = useState<string | null>(null);

  // Migrations State
  const [driver, setDriver] = useState<IMigrationDriver | null>(null);
  const [migrations, setMigrations] = useState<Migration[]>([]);
  const [migrationIndex, setMigrationIndex] = useState(0);

  // Seeds State
  const [seeds, setSeeds] = useState<SeedScript[]>([]);
  const [seedIndex, setSeedIndex] = useState(0);

  // Ops State
  const [opsIndex, setOpsIndex] = useState(0);
  const OPS = useMemo(() => [
    { label: 'Reset Database (Dangerous)', command: 'npm run db:migrate:reset', confirm: true },
    { label: 'Prisma Studio', command: 'npm run db:studio', confirm: false },
    { label: 'Generate Client', command: 'npm run db:generate', confirm: false },
    { label: 'Push Schema', command: 'npm run db:push', confirm: false },
  ], []);

  const service = useMemo(() => MigrationService.getInstance(), []);

  const loadMigrations = useCallback(async () => {
    setLoading(true);
    setStatusMessage('Loading migration status...');
    setError(null);
    try {
      let activeDriver = service.getActiveDriver();
      activeDriver ??= await service.detect(cwd);
      setDriver(activeDriver);

      if (activeDriver) {
        const list = await service.getStatus(cwd);
        setMigrations(list);
        setMigrationIndex(Math.max(0, list.length - 1));
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
    } finally {
      setLoading(false);
      setStatusMessage('');
    }
  }, [cwd, service]);

  const loadSeeds = useCallback(async () => {
    setLoading(true);
    setStatusMessage('Scanning for seeds...');
    try {
      let targetPackageJson = join(cwd, 'package.json');
      const backendPackageJson = join(cwd, 'apps', 'backend', 'package.json');

      if (existsSync(backendPackageJson)) {
        targetPackageJson = backendPackageJson;
      }

      if (existsSync(targetPackageJson)) {
        const pkg = JSON.parse(readFileSync(targetPackageJson, 'utf-8'));
        const scripts = pkg.scripts ?? {};
        const seedScripts: SeedScript[] = [];

        for (const [key, value] of Object.entries(scripts)) {
          if (key.includes('seed')) {
            seedScripts.push({ name: key, command: value as string });
          }
        }
        setSeeds(seedScripts);
      }
    } catch (err) {
      setError(`Failed to load seeds: ${String(err)}`);
    } finally {
      setLoading(false);
      setStatusMessage('');
    }
  }, [cwd]);

  useEffect(() => {
    if (activeTab === 'migrations') loadMigrations();
    if (activeTab === 'seeds') loadSeeds();
    if (activeTab === 'ops') setLoading(false);
  }, [activeTab, loadMigrations, loadSeeds]);

  useKeyboard(async (key) => {
    if (loading) return;

    // Tab Switching
    if (key.name === '1') setActiveTab('migrations');
    if (key.name === '2') setActiveTab('seeds');
    if (key.name === '3') setActiveTab('ops');

    // Back / Quit
    if (key.name === 'b' || key.name === 'escape') {
      onBack();
      return;
    }
    if (key.name === 'q') {
       onQuit();
       return;
    }

    // Refresh
    if (key.name === 'r') {
      if (activeTab === 'migrations') loadMigrations();
      if (activeTab === 'seeds') loadSeeds();
      return;
    }

    // Tab Specific Logic
    if (activeTab === 'migrations') {
      if (key.name === 'up') setMigrationIndex(Math.max(0, migrationIndex - 1));
      if (key.name === 'down') setMigrationIndex(Math.min(migrations.length - 1, migrationIndex + 1));

      // Apply
      if (key.name === 'a') {
        if (!driver) return;
        setLoading(true);
        setStatusMessage('Applying migrations...');
        try {
          await service.apply(cwd);
          await loadMigrations();
          setStatusMessage('Applied!');
        } catch (err) {
          setError(String(err));
          setLoading(false);
        }
      }
    }

    if (activeTab === 'seeds') {
      if (key.name === 'up') setSeedIndex(Math.max(0, seedIndex - 1));
      if (key.name === 'down') setSeedIndex(Math.min(seeds.length - 1, seedIndex + 1));

      // Run Seed
      if (key.name === 'return' || key.name === 'enter') {
        const seed = seeds[seedIndex];
        if (seed) {
          setLoading(true);
          setStatusMessage(`Running seed: ${seed.name}...`);
          try {
            const backendPath = join(cwd, 'apps', 'backend');
            const execCwd = existsSync(backendPath) ? backendPath : cwd;

            await execAsync(`npm run ${seed.name}`, { cwd: execCwd });
            setStatusMessage(`Seed ${seed.name} completed!`);
          } catch (err) {
            setError(`Seed failed: ${err}`);
          } finally {
            setLoading(false);
          }
        }
      }
    }

    if (activeTab === 'ops') {
      if (key.name === 'up') setOpsIndex(Math.max(0, opsIndex - 1));
      if (key.name === 'down') setOpsIndex(Math.min(OPS.length - 1, opsIndex + 1));

      // Run Op
      if (key.name === 'return' || key.name === 'enter') {
        const op = OPS[opsIndex];
        if (op) {
          setLoading(true);
          setStatusMessage(`Running: ${op.label}...`);
          try {
            const backendPath = join(cwd, 'apps', 'backend');
            const execCwd = existsSync(backendPath) ? backendPath : cwd;

            if (op.command.includes('studio')) {
              const { spawn } = await import('child_process');
              const child = spawn('npm', ['run', 'db:studio'], {
                cwd: execCwd,
                detached: true,
                stdio: 'ignore',
              });
              child.unref();
              setStatusMessage('Prisma Studio launched in background!');
              setLoading(false);
              return;
            }

            await execAsync(op.command, { cwd: execCwd });
            setStatusMessage(`Operation ${op.label} completed!`);
          } catch (err) {
            setError(`Op failed: ${err}`);
          } finally {
            setLoading(false);
          }
        }
      }
    }
  });

  const borderColor = theme?.colors?.primary || 'cyan';

  const renderTabs = () => (
    <Box borderStyle="double" borderColor={borderColor} padding={1} marginBottom={1} width="100%">
      <Text bold color={borderColor}>DATA HUB</Text>
      <Box marginLeft={2} flexDirection="row">
        <Text color={activeTab === 'migrations' ? 'cyan' : 'gray'} bold={activeTab === 'migrations'}> [1] Migrations </Text>
        <Text color="gray">│</Text>
        <Text color={activeTab === 'seeds' ? 'cyan' : 'gray'} bold={activeTab === 'seeds'}> [2] Seeds </Text>
        <Text color="gray">│</Text>
        <Text color={activeTab === 'ops' ? 'cyan' : 'gray'} bold={activeTab === 'ops'}> [3] Operations </Text>
      </Box>
    </Box>
  );

  if (loading) {
    return (
      <Box flexDirection="column" padding={1} width={width} height={height}>
        {renderTabs()}
        <Text color="cyan">
           ⠋ {statusMessage}
        </Text>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" padding={1} width={width} height={height}>
      {renderTabs()}

      {error && (
        <Box borderStyle="single" borderColor="red" marginBottom={1}>
          <Text color="red">ERROR: {error}</Text>
        </Box>
      )}

      {statusMessage && (
        <Box marginBottom={1}>
          <Text color="green">✓ {statusMessage}</Text>
        </Box>
      )}

      {activeTab === 'migrations' && (
        <Box flexDirection="column" flexGrow={1}>
          {driver ? (
            <>
              <Text bold>Migrations ({driver.label})</Text>
              <MigrationList migrations={migrations} selectedIndex={migrationIndex} theme={theme} />
              <MigrationActions
                canRollback={driver.capabilities.canRollback}
                canReset={driver.capabilities.canReset}
                theme={theme}
              />
            </>
          ) : (
            <Text color="yellow">No migration driver detected.</Text>
          )}
        </Box>
      )}

      {activeTab === 'seeds' && (
        <Box flexDirection="column" flexGrow={1}>
          <Box marginBottom={1}>
            <Text bold>Available Seeds (Enter to Run)</Text>
          </Box>
          <Box flexDirection="column" borderStyle="single" borderColor="gray" padding={1}>
              {seeds.map((seed, idx) => (
                <Box key={seed.name} flexDirection="row">
                   <Text color={idx === seedIndex ? 'cyan' : 'gray'}>
                      {idx === seedIndex ? '> ' : '  '}
                   </Text>
                   <Text color={idx === seedIndex ? 'cyan' : 'white'}>
                       {seed.name}
                   </Text>
                   <Box marginLeft={1}>
                       <Text dimColor>({seed.command})</Text>
                   </Box>
                </Box>
              ))}
              {seeds.length === 0 && <Text dimColor>No seed scripts found in package.json</Text>}
          </Box>
        </Box>
      )}

      {activeTab === 'ops' && (
        <Box flexDirection="column" flexGrow={1}>
          <Box marginBottom={1}>
            <Text bold>Database Operations (Enter to Run)</Text>
          </Box>
          <Box flexDirection="column" borderStyle="single" borderColor="gray" padding={1}>
              {OPS.map((op, idx) => (
                <Box key={op.label} flexDirection="row">
                    <Text color={idx === opsIndex ? 'cyan' : 'gray'}>
                      {idx === opsIndex ? '> ' : '  '}
                    </Text>
                    <Text color={idx === opsIndex ? 'cyan' : 'white'}>
                        {op.label}
                    </Text>
                    <Box marginLeft={1}>
                       <Text dimColor>({op.command})</Text>
                    </Box>
                </Box>
              ))}
          </Box>
        </Box>
      )}

      <Box marginTop={1} borderStyle="single" borderColor="gray" width="100%">
        <Text dimColor>
          Press 1-3 to switch tabs • 'b' to back • Arrows to navigate • Enter to select
        </Text>
      </Box>
    </Box>
  );
};
