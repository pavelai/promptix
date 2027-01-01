import {useState} from 'react';
import {Download, PlusSquare, Share, Smartphone} from 'lucide-react';
import {Button} from '@/src/components/ui/button';
import {ModalDialog} from '@/src/components/ui/dialog';
import {usePWAInstall} from '@/src/hooks/usePWAInstall';
import {toast} from 'sonner';

export function PWAInstallButton({
  variant = 'default',
  size = 'default',
  className,
}: {
  variant?: 'default' | 'accent' | 'outline' | 'secondary';
  size?: 'default' | 'sm' | 'lg';
  className?: string;
}) {
  const {isInstallable, isInstalled, isIOS, isInIframe, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Suppress install action when already running in standalone mode
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        toast.success('App installed', {
          description: 'Launch promptix anytime from your home screen or desktop.',
        });
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={handleClick}
        aria-label={isIOS ? 'Install on iOS' : 'Install App'}
        title={isIOS ? 'Install on iOS' : 'Install App'}
        className={className}
      >
        <Download className="h-4 w-4" />
        <span className="hidden sm:inline">{isIOS ? 'Install on iOS' : 'Install App'}</span>
      </Button>

      <ModalDialog
        open={showGuide}
        onClose={() => setShowGuide(false)}
        title={isIOS ? 'Install on iPhone or iPad' : 'Install promptix'}
        description={
          isIOS
            ? 'Safari uses the Share menu to place web apps on your Home Screen.'
            : isInIframe
              ? 'Open the app directly in its own browser tab to trigger the native install prompt.'
              : 'Use your browser menu to add promptix to your device for offline launch.'
        }
      >
        {isIOS ? (
          <ol className="space-y-3 text-sm text-foreground">
            <li className="flex items-start gap-3 rounded-xl bg-secondary p-3">
              <Share className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
              <span>
                Tap the <strong className="font-semibold">Share</strong> button in the Safari toolbar.
              </span>
            </li>
            <li className="flex items-start gap-3 rounded-xl bg-secondary p-3">
              <PlusSquare className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
              <span>
                Scroll down and choose <strong className="font-semibold">Add to Home Screen</strong>, then tap <strong className="font-semibold">Add</strong>.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="space-y-3 text-sm text-foreground">
            <li className="flex items-start gap-3 rounded-xl bg-secondary p-3">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
              <span>
                <strong className="font-semibold">Chrome or Edge:</strong> Click the install icon inside the address bar, or open the browser menu and select <strong className="font-semibold">Install promptix</strong>.
              </span>
            </li>
            <li className="flex items-start gap-3 rounded-xl bg-secondary p-3">
              <Share className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
              <span>
                <strong className="font-semibold">macOS Safari:</strong> Open <strong className="font-semibold">File</strong> in the menu bar and select <strong className="font-semibold">Add to Dock</strong>.
              </span>
            </li>
          </ol>
        )}

        <div className="mt-5 flex justify-end">
          <Button type="button" variant="outline" onClick={() => setShowGuide(false)}>
            Got it
          </Button>
        </div>
      </ModalDialog>
    </>
  );
}
