import type { ModuleStatus } from '../../../types.js';
import type { ModuleRestartState } from '../../../lib/auto-restart-manager.js';
import { checkResourceAlerts, type ResourceAlert } from '../../../lib/resource-alerts.js';
import type { Theme } from '../../../../utils/preferences.js';

// This utility was originally shared by the Ink dashboard; since the entire
// "dashboard" folder was removed during the OpenTUI migration we now keep a
// minimal copy here alongside the OpenTUI components.  It contains a couple of
// helpers used by ModuleRow and a few other screens.

export interface StatusConfig {
  color: string;
  icon: string;
}

export function getStatusConfig(status: ModuleStatus['status'], theme: Theme): StatusConfig {
  // Some of the original logic used hardcoded ink color names; we conservatively
  // keep the same names so only the component rendering has to adapt to theme.
  switch (status) {
    case 'RUNNING':
      return { color: 'green', icon: '▶' };
    case 'STOPPED':
      return { color: 'gray', icon: '■' };
    case 'STARTING':
      return { color: 'yellow', icon: '…' };
    case 'STOPPING':
      return { color: 'yellow', icon: '…' };
    case 'ERROR':
      return { color: 'red', icon: '✗' };
    default:
      return { color: theme.colors.muted || 'gray', icon: '?' };
  }
}

/**
 * Given the restart state (possibly null) return a simplified object that
 * consumers can render.  The original implementation lived in the dashboard
 * folder; here we recreate the same shape lazily.
 */
export function getAutoRestartInfo(
  state: ModuleRestartState | null
): { isRestarting: boolean; secondsRemaining?: number } | null {
  if (!state) return null;

  const info: { isRestarting: boolean; secondsRemaining?: number } = {
    isRestarting: state.isRestarting,
  };

  if (state.nextRetryAt) {
    const ms = state.nextRetryAt.getTime() - Date.now();
    info.secondsRemaining = ms > 0 ? Math.ceil(ms / 1000) : 0;
  }

  return info;
}

/**
 * Evaluate resource alerts for a module and return a single alert (highest
 * priority) or null if none.
 */
export function getModuleAlert(module: ModuleStatus): ResourceAlert | null {
  const alerts = checkResourceAlerts(module);
  if (alerts.length === 0) return null;
  // prefer critical over warning
  const critical = alerts.find(a => a.level === 'critical');
  if (critical) return critical;
  // TypeScript wants us to guard against undefined even though we checked
  return alerts[0] ?? null;
}
