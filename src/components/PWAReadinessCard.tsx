import {useEffect, useState} from 'react';
import {
  CheckCircle2,
  CircleAlert,
  Database,
  HardDrive,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {Button} from '@/src/components/ui/button';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/src/components/ui/card';
import {useOnlineStatus} from '@/src/hooks/useOnlineStatus';
import {usePWAInstall} from '@/src/hooks/usePWAInstall';
import type {WorkerState} from '@/src/hooks/useServiceWorker';

interface CheckRow {
  label: string;
  detail: string;
  value: string;
  ok: boolean;
  icon: typeof Wifi;
}

export function PWAReadinessCard({
  workerState,
  offlineReady,
  needsRefresh,
  lastChecked,
  onCheckUpdates,
  onApplyUpdate,
}: {
  workerState: WorkerState;
  offlineReady: boolean;
  needsRefresh: boolean;
  lastChecked: string | null;
  onCheckUpdates: () => void;
  onApplyUpdate: () => void;
}) {
  const isOnline = useOnlineStatus();
  const {isInstalled, isInstallable} = usePWAInstall();
  const [cacheCount, setCacheCount] = useState<number | null>(null);
  const [storageReady, setStorageReady] = useState(true);

  useEffect(() => {
    try {
      const probe = '__hellopwa_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      setStorageReady(true);
    } catch {
      setStorageReady(false);
    }

    if ('caches' in window) {
      caches
        .keys()
        .then((keys) => setCacheCount(keys.length))
        .catch(() => setCacheCount(0));
    } else {
      setCacheCount(0);
    }
  }, [offlineReady, workerState]);

  const swLabel =
    workerState === 'active'
      ? 'Active'
      : workerState === 'unsupported'
        ? 'Not supported'
        : workerState === 'unavailable'
          ? 'Unavailable here'
          : 'Registering';

  const rows: CheckRow[] = [
    {
      label: 'Connectivity',
      detail: 'Live browser network status',
      value: isOnline ? 'Online' : 'Offline',
      ok: isOnline,
      icon: isOnline ? Wifi : WifiOff,
    },
    {
      label: 'Service worker',
      detail: offlineReady ? 'Core assets cached for offline launch' : 'Handles offline caching and updates',
      value: swLabel,
      ok: workerState === 'active',
      icon: ShieldCheck,
    },
    {
      label: 'Cache storage',
      detail: 'Browser Cache API stores static bundles and fonts',
      value: cacheCount === null ? 'Checking' : `${cacheCount} ${cacheCount === 1 ? 'bucket' : 'buckets'}`,
      ok: cacheCount !== null && cacheCount > 0,
      icon: HardDrive,
    },
    {
      label: 'Local storage',
      detail: 'Persists theme, greeting, and offline notes',
      value: storageReady ? 'Available' : 'Blocked',
      ok: storageReady,
      icon: Database,
    },
    {
      label: 'Display mode',
      detail: isInstalled ? 'Running as an installed app window' : isInstallable ? 'Browser install prompt is ready' : 'Running inside a browser tab',
      value: isInstalled ? 'Standalone' : 'Browser',
      ok: isInstalled || isInstallable,
      icon: Smartphone,
    },
  ];

  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <CardTitle>Browser Capabilities</CardTitle>
        <CardDescription>
          Live checks read directly from this browser environment with no simulated data.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-between gap-5">
        <ul className="divide-y divide-border">
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <li key={row.label} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{row.label}</p>
                    <p className="truncate text-xs text-muted-foreground">{row.detail}</p>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium tabular-nums text-foreground">
                  {row.ok ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  ) : (
                    <CircleAlert className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  )}
                  <span>{row.value}</span>
                </span>
              </li>
            );
          })}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <span className="text-xs text-muted-foreground tabular-nums">
            {lastChecked ? `Last checked ${lastChecked}` : 'Auto-update enabled'}
          </span>
          <div className="flex items-center gap-2">
            {needsRefresh && (
              <Button type="button" variant="accent" size="sm" onClick={onApplyUpdate}>
                Reload update
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" onClick={onCheckUpdates}>
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Check for updates</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
