import {ChevronDown, ExternalLink, Star} from 'lucide-react';
import {ActionMenu} from '@/src/components/ActionMenu';
import {Button} from '@/src/components/ui/button';
import {buildPromptUrl, type AIProvider, type SpaceEncoding} from '@/src/lib/providers';

export function QuickOpenDropdown({
  promptText,
  providers,
  encoding,
  onOpenWithProvider,
}: {
  promptText: string;
  providers: AIProvider[];
  encoding: SpaceEncoding;
  onOpenWithProvider: (provider: AIProvider, text: string) => void;
}) {
  if (providers.length === 0) return null;

  const sortedProviders = [
    ...providers.filter((p) => Boolean(p.starred)),
    ...providers.filter((p) => !p.starred),
  ];

  return (
    <ActionMenu
      ariaLabel="Open prompt with provider"
      menuClassName="min-w-[200px] max-h-[280px] overflow-y-auto"
      trigger={({open, toggle, ref}) => (
        <Button
          ref={ref}
          type="button"
          variant="outline"
          size="sm"
          onClick={toggle}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label="Open prompt with provider"
          title="Open with provider"
          className="min-h-[36px] gap-1 px-2.5 text-xs"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <ChevronDown className="h-3 w-3 opacity-70" />
        </Button>
      )}
    >
      {(close) => (
        <div className="flex flex-col gap-0.5">
          <p className="px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground">
            Open with
          </p>
          {sortedProviders.map((provider) => {
            const url = buildPromptUrl(provider.urlTemplate, promptText, encoding);
            return (
              <a
                key={provider.id}
                role="menuitem"
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  onOpenWithProvider(provider, promptText);
                  close();
                }}
                className="flex min-h-[36px] items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-sm text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex min-w-0 items-center gap-2">
                  {provider.starred && (
                    <Star className="h-3 w-3 shrink-0 fill-amber-500 text-amber-500" />
                  )}
                  <span className="truncate">{provider.name}</span>
                </span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              </a>
            );
          })}
        </div>
      )}
    </ActionMenu>
  );
}
