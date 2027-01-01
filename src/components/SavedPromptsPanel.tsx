import {ArrowUpLeft, Bookmark, Trash2} from 'lucide-react';
import {Button} from '@/src/components/ui/button';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/src/components/ui/card';
import type {SavedPrompt} from '@/src/lib/providers';

export function SavedPromptsPanel({
  items,
  onSelect,
  onDelete,
  onClearAll,
}: {
  items: SavedPrompt[];
  onSelect: (text: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}) {
  return (
    <Card className="flex h-full w-full min-w-0 flex-col overflow-hidden">
      <CardHeader className="flex flex-wrap items-start justify-between gap-4 space-y-0 sm:flex-row">
        <div className="min-w-0 space-y-1">
          <CardTitle>Saved prompts</CardTitle>
          <CardDescription>
            Stored locally on this device so you can reuse prompts even while offline.
          </CardDescription>
        </div>
        {items.length > 0 && (
          <Button type="button" variant="outline" size="sm" onClick={onClearAll}>
            Clear all
          </Button>
        )}
      </CardHeader>
      <CardContent className="min-w-0 flex-1">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-10 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
              <Bookmark className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-medium text-foreground">No saved prompts yet</p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
              Type a prompt above and click Save prompt to keep it handy for quick link generation later.
            </p>
          </div>
        ) : (
          <ul className="min-w-0 divide-y divide-border">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex min-w-0 items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <button
                  type="button"
                  onClick={() => onSelect(item.text)}
                  className="group min-w-0 flex-1 cursor-pointer rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <p className="line-clamp-2 break-words text-sm font-medium text-foreground transition-colors group-hover:text-blue-600 dark:group-hover:text-blue-400">
                    {item.text}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs tabular-nums text-muted-foreground">
                    <span>
                      {new Date(item.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.text.length} chars</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-0.5 text-foreground/80">
                      <ArrowUpLeft className="h-3 w-3" />
                      Load
                    </span>
                  </p>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onDelete(item.id)}
                  aria-label="Delete saved prompt"
                  className="min-h-[36px] min-w-[36px] shrink-0 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
