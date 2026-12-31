import {useEffect, useRef, useState} from 'react';
import {Check, Copy, ExternalLink, Trash2} from 'lucide-react';
import {Button} from '@/src/components/ui/button';
import {copyTextToClipboard} from '@/src/lib/clipboard';
import {buildPromptUrl, type AIProvider, type SpaceEncoding} from '@/src/lib/providers';
import {toast} from 'sonner';

export function PromptLinkRow({
  provider,
  prompt,
  encoding,
  hasPrompt,
  onRemoveCustom,
}: {
  provider: AIProvider;
  prompt: string;
  encoding: SpaceEncoding;
  hasPrompt: boolean;
  onRemoveCustom?: (id: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  const generatedUrl = buildPromptUrl(provider.urlTemplate, prompt, encoding);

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
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 transition-colors duration-150 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h3 className="text-base font-semibold leading-snug text-foreground">
              {provider.name}
            </h3>
            <span className="text-xs text-muted-foreground" aria-hidden="true">·</span>
            <span className="text-xs text-muted-foreground">{provider.domain}</span>
          </div>
          {provider.note && (
            <p className="text-xs text-muted-foreground">{provider.note}</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant={copied ? 'accent' : 'default'}
            size="sm"
            onClick={handleCopy}
            disabled={!hasPrompt}
            className="min-h-[38px]"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy link'}</span>
          </Button>

          {hasPrompt ? (
            <a
              href={generatedUrl}
              target="_blank"
              rel="noopener noreferrer"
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

          {provider.isCustom && onRemoveCustom && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onRemoveCustom(provider.id)}
              aria-label={`Remove ${provider.name}`}
              className="min-h-[38px] min-w-[38px] text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      <div className="flex items-center rounded-xl bg-secondary px-3.5 py-2.5">
        <code
          title={hasPrompt ? generatedUrl : undefined}
          className="w-full overflow-x-auto whitespace-nowrap font-mono text-xs text-foreground [scrollbar-width:thin]"
        >
          {hasPrompt ? generatedUrl : 'Enter a prompt above to generate this link'}
        </code>
      </div>
    </div>
  );
}
