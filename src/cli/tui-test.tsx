import React, { useState, useEffect } from 'react';
import { createRoot } from '@opentui/react';
import { createCliRenderer } from '@opentui/core';
import LogViewer from './components/opentui/LogViewer.js';

const App = () => {
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    let i = 0;
    const timer = setInterval(() => {
      i++;
      const types = ['INFO', 'WARN', 'ERROR', 'DEBUG', 'SUCCESS'];
      const type = types[Math.floor(Math.random() * types.length)];
      setLogs((prev) => [...prev, `[${new Date().toISOString()}] [${type}] Log line #${i} - This is a test log message ensuring virtualization works.`]);
    }, 100);
    return () => clearInterval(timer);
  }, []);

  return (
    <LogViewer
      lines={logs}
      title="OpenTUI LogViewer Pilot"
      borderColor="green"
      onQuit={() => process.exit(0)}
    />
  );
};

export async function runTuiTest() {
  const renderer = await createCliRenderer();
  createRoot(renderer).render(<App />);
}
