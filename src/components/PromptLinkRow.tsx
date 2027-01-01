import {useEffect, useRef, useState} from 'react';
import {Check, Copy, ExternalLink, MoreVertical, QrCode, Star, Trash2} from 'lucide-react';
import {ActionMenu} from '@/src/components/ActionMenu';
import {QRCodeDialog} from '@/src/components/QRCodeDialog';
import {Button} from '@/src/components/ui/button';
import {copyTextToClipboard} from '@/src/lib/clipboard';
import {buildPromptUrl, type AIProvider, type SpaceEncoding} from '@/src/lib/providers';
import {toast} from 'sonner';

export function PromptLinkRow({
  provider,
  prompt,
  encoding,
  hasPrompt,
  showUrlPreview = true,
  onToggleStar,
  onRemove,
  onOpen,
}: {
  provider: AIProvider;
  prompt: string;
  encoding: SpaceEncoding;
  hasPrompt: boolean;
  showUrlPreview?: boolean;
  onToggleStar: (id: string) => void;
  onRemove: (id: string) => void;
  onOpen?: (provider: AIProvider) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const timerRef = useRef<number | null>(null);

  const generatedUrl = buildPromptUrl(provider.urlTemplate, prompt, encoding);
  const isStarred = Boolean(provider.starred);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    if (!hasPrompt) return;
    const ok = await copyTextToClipboard(generatedUrl);
    if (ok) {
      setCopied(true);
      toast.success(`Copied ${provider.name} link`, {
        description: generatedUrl.length > 72 ? `${generatedUrl.slice(0, 72)}…` : generatedUrl,
      });
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Could not copy automatically', {
        description: 'Select the URL text and copy it manually.',
      });
    }
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-3 overflow-hidden rounded-2xl border border-border bg-card p-4 transition-colors duration-150 sm:p-5">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 sm:flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <h3 className="break-words text-base font-semibold leading-snug text-foreground">
              {provider.name}
            </h3>
            <button
              type="button"
              onClick={() => onToggleStar(provider.id)}
              aria-label={
                isStarred
                  ? `Unstar ${provider.name} from default view`
                  : `Star ${provider.name} to show by default`
              }
              aria-pressed={isStarred}
              title={isStarred ? 'Shown by default (click to unstar)' : 'Show by default'}
              className={`inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isStarred
                  ? 'text-amber-500 hover:bg-amber-500/10 hover:text-amber-600 dark:text-amber-400 dark:hover:text-amber-300'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              <Star className={`h-4 w-4 ${isStarred ? 'fill-current' : ''}`} />
            </button>
            <span className="text-xs text-muted-foreground" aria-hidden="true">·</span>
            <span className="break-all text-xs text-muted-foreground">{provider.domain}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
          <Button
            type="button"
            variant={copied ? 'accent' : 'default'}
            size="sm"
            onClick={handleCopy}
            disabled={!hasPrompt}
            className="min-h-[38px]"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setQrOpen(true)}
            disabled={!hasPrompt}
            aria-label={`Generate QR code for ${provider.name}`}
            title="Generate QR code"
            className="min-h-[38px] min-w-[38px]"
          >
            <QrCode className="h-4 w-4" />
          </Button>

          {hasPrompt ? (
            <a
              href={generatedUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onOpen?.(provider)}
              aria-label={`Open prompt in ${provider.name}`}
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open</span>
            </a>
          ) : (
            <span className="inline-flex min-h-[38px] cursor-not-allowed items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-card px-3 text-xs font-medium text-muted-foreground opacity-50">
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open</span>
            </span>
          )}

          <ActionMenu
            ariaLabel={`More actions for ${provider.name}`}
            menuClassName="min-w-[160px]"
            trigger={({open, toggle, ref}) => (
              <Button
                ref={ref}
                type="button"
                variant="ghost"
                size="icon"
                onClick={toggle}
                aria-label={`More actions for ${provider.name}`}
                aria-expanded={open}
                aria-haspopup="menu"
                title="More actions"
                className="min-h-[38px] min-w-[38px] text-muted-foreground hover:text-foreground"
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            )}
          >
            {(close) => (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  close();
                  onRemove(provider.id);
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Trash2 className="h-4 w-4 shrink-0" />
                <span>Delete</span>
              </button>
            )}
          </ActionMenu>
        </div>
      </div>

      {showUrlPreview && (
        <div className="w-full min-w-0 overflow-x-auto rounded-xl bg-secondary px-3.5 py-2.5 [scrollbar-width:thin]">
          <code
            title={hasPrompt ? generatedUrl : undefined}
            className="block whitespace-nowrap font-mono text-xs text-foreground"
          >
            {hasPrompt ? generatedUrl : 'Enter a prompt above to generate this link'}
          </code>
        </div>
      )}

      <QRCodeDialog
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        url={generatedUrl}
        providerName={provider.name}
        providerDomain={provider.domain}
      />
    </div>
  );
}
