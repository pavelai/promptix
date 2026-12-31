import {Toaster as SonnerToaster} from 'sonner';

export function AppToaster({isDark}: {isDark: boolean}) {
  return (
    <SonnerToaster
      position="bottom-right"
      theme={isDark ? 'dark' : 'light'}
      toastOptions={{
        classNames: {
          toast:
            'rounded-xl border border-border bg-card text-card-foreground shadow-lg font-sans text-sm',
          description: 'text-muted-foreground text-xs',
          actionButton: 'bg-primary text-primary-foreground rounded-md text-xs font-medium',
          cancelButton: 'bg-secondary text-secondary-foreground rounded-md text-xs font-medium',
        },
      }}
    />
  );
}
