import {useCallback, useEffect, useRef, useState} from 'react';
import {registerSW} from 'virtual:pwa-register';
import {toast} from 'sonner';

export type WorkerState = 'initializing' | 'active' | 'unsupported' | 'unavailable';

export function useServiceWorker() {
  const [workerState, setWorkerState] = useState<WorkerState>('initializing');
  const [offlineReady, setOfflineReady] = useState(false);
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const updateFnRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      setWorkerState('unsupported');
      return;
    }

    const updateSW = registerSW({
      immediate: true,
      onOfflineReady() {
        setOfflineReady(true);
        setWorkerState('active');
        toast.success('Ready for offline use', {
          description: 'Core app files have been cached on this device.',
        });
      },
      onNeedRefresh() {
        setNeedsRefresh(true);
        toast('New version available', {
          description: 'Reload to apply the latest cached build.',
          action: {
            label: 'Reload',
            onClick: () => {
              void updateFnRef.current?.(true);
            },
          },
        });
      },
      onRegisteredSW(_swUrl, registration) {
        registrationRef.current = registration ?? null;
        if (registration) {
          setWorkerState('active');
          setOfflineReady(true);
        }
      },
      onRegisterError() {
        setWorkerState('unavailable');
      },
    });

    updateFnRef.current = updateSW;

    // Also inspect any already-active controller
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (reg) {
        registrationRef.current = reg;
        setWorkerState('active');
        setOfflineReady(Boolean(reg.active));
      }
    }).catch(() => {
      // Ignore registration lookup failures
    });
  }, []);

  const checkForUpdates = useCallback(async () => {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    setLastChecked(timestamp);

    if (!('serviceWorker' in navigator)) {
      toast.error('Service workers are not supported in this browser.');
      return;
    }

    try {
      const registration = registrationRef.current ?? (await navigator.serviceWorker.getRegistration());
      if (!registration) {
        toast('No active service worker found yet.', {
          description: 'Open this app directly over HTTPS or in a production build to register it.',
        });
        return;
      }
      await registration.update();
      if (registration.waiting) {
        setNeedsRefresh(true);
        toast('Update ready', {
          description: 'A newer version is waiting to activate.',
        });
      } else {
        toast.success('You are up to date', {
          description: `Checked at ${timestamp}.`,
        });
      }
    } catch {
      toast.error('Unable to check for updates right now.', {
        description: 'You can keep using the cached app offline.',
      });
    }
  }, []);

  const applyUpdate = useCallback(async () => {
    await updateFnRef.current?.(true);
  }, []);

  return {
    workerState,
    offlineReady,
    needsRefresh,
    lastChecked,
    checkForUpdates,
    applyUpdate,
  };
}
