
import { existsSync, readFileSync, watch } from 'fs';
import { resolve } from 'path';
import type { ChildProcessWithoutNullStreams } from 'child_process';
import { spawn } from 'child_process';
import React, { useState, useEffect } from 'react';
import { createRoot } from '@opentui/react';
import { createCliRenderer } from '@opentui/core';
import { loadConfig } from '../../config/parser.js';
import { errorBox } from '../utils/format.js';
import { ProcessManager } from '../../processes/manager.js';
import { ModuleOrchestrator } from '../../modules/index.js';
import { DockerExecutor } from '../../modules/docker.js';
import { getContainerLogsCommand } from '../../utils/docker.js';
import LogViewer from '../components/opentui/LogViewer.js';

interface LogsOptions {
  follow?: boolean;
  lines?: string;
}

interface LogsAppProps {
    initialLines: string[];
    logFile?: string;
    dockerCmd?: string[];
}

// Wrapper component to handle data fetching
const LogsApp: React.FC<LogsAppProps> = ({
    initialLines,
    logFile,
    dockerCmd
}) => {
    const [lines, setLines] = useState<string[]>(initialLines);

    useEffect(() => {
        // File Watcher Mode
        if (logFile) {
            const currentLogFile = logFile;
            // Initial read to make sure we have content if it wasn't passed or updated
            try {
                if (existsSync(currentLogFile)) {
                   const content = readFileSync(currentLogFile, 'utf-8');
                   setLines(content.split('\n').slice(-2000));
                }
            } catch (e) {
                // ignore
            }

            // Watch format: fs.watch(filename, listener)
            const watcher = watch(currentLogFile, (eventType) => {
                if (eventType === 'change') {
                    try {
                        const content = readFileSync(currentLogFile, 'utf-8');
                        setLines(content.split('\n').slice(-2000));
                    } catch (e) {
                         // ignore read errors during write
                    }
                }
            });
            return () => watcher.close();
        }

        // Docker Stream Mode
        if (dockerCmd && dockerCmd.length > 0) {
            const [cmd, ...args] = dockerCmd;
            if (!cmd) return; // Should not happen due to length check
            // Spawn with piped stdio to capture output
            const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] }) as unknown as ChildProcessWithoutNullStreams;

            const handleData = (data: Buffer) => {
                 const newLines = data.toString().split('\n');
                 setLines(prev => {
                     const combined = [...prev, ...newLines];
                     return combined.slice(-2000);
                 });
            };

            child.stdout.on('data', handleData);
            child.stderr.on('data', handleData);

            return () => {
                child.kill();
            };
        }
        return undefined;
    }, [logFile, dockerCmd]);

    return (
        <LogViewer
            lines={lines}
            title={logFile ? `LOGS: ${logFile}` : `DOCKER LOGS`}
            borderColor="green"
            onQuit={() => process.exit(0)}
        />
    );
};

export async function logsCommand(target: string, _options: LogsOptions): Promise<void> {
  try {
    const config = await loadConfig();
    const [moduleName, containerName] = target.includes(':') ? target.split(':') : [target, null];

    let logLines: string[] = [];
    let logFile: string | undefined;
    let dockerCmd: string[] | undefined;

    // 1. Docker Mode
    if (containerName) {
        const processManager = ProcessManager.getInstance();
        const orchestrator = new ModuleOrchestrator(processManager);
        const dockerExecutor = new DockerExecutor(processManager);
        await dockerExecutor.initialize();
        orchestrator.load(config);

        const module = orchestrator.getModule(moduleName);
        if (module?.type !== 'docker') {
             console.error('Invalid docker module');
             process.exit(1);
        }

        const services = await dockerExecutor.getServices(module);
        const service = services.find(s => s.container?.name === containerName || s.name === containerName);

        if (!service?.container) {
             console.error('Container not found');
             process.exit(1);
        }

         // Construct command
         const rawCmd = getContainerLogsCommand(service.container.name, 100, true);
         dockerCmd = rawCmd.split(' ');
    }
    // 2. Local File Mode
    else {
        // Canto default logs location depends on config.
        // We look in ./tmp/logs by default or whatever is in dev.config.yaml
        const logsDir = config.global?.logsDir ?? './tmp'; // Fixed default to ./tmp based on user feedback

        // Try exact match or with .log extension
        const potentialUserPath = resolve(logsDir, moduleName);
        const potentialLogPath = resolve(logsDir, `${moduleName}.log`);

        if (existsSync(potentialUserPath)) {
            logFile = potentialUserPath;
        } else if (existsSync(potentialLogPath)) {
            logFile = potentialLogPath;
        } else {
             console.log(errorBox('Log file not found', `Checked:\n${potentialUserPath}\n${potentialLogPath}`));
             process.exit(1);
        }

        // Initial read
        const content = readFileSync(logFile, 'utf-8');
        logLines = content.split('\n').slice(-100);
    }

    // Launch TUI
    const renderer = await createCliRenderer();
    createRoot(renderer).render(
        <LogsApp
            initialLines={logLines}
            logFile={!dockerCmd ? logFile : undefined}
            dockerCmd={dockerCmd}
        />
    );

  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}
