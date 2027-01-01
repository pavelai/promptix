import {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowUpLeft,
  Check,
  CopyPlus,
  FileJson,
  FileSpreadsheet,
  History,
  MoreVertical,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import {ActionMenu} from '@/src/components/ActionMenu';
import {QuickOpenDropdown} from '@/src/components/QuickOpenDropdown';
import {Badge} from '@/src/components/ui/badge';
import {Button} from '@/src/components/ui/button';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/src/components/ui/card';
import {Textarea} from '@/src/components/ui/textarea';
import {exportHistoryCsv, exportHistoryJson} from '@/src/lib/export';
import type {AIProvider, PromptHistoryItem, SpaceEncoding} from '@/src/lib/providers';
import {toast} from 'sonner';

interface DisplayHistoryItem {
  latest: PromptHistoryItem;
  count: number;
}

export function PromptHistoryPanel({
  items,
  providers,
  encoding,
  showMeta = true,
  onSelect,
  onEdit,
  onDuplicate,
  onDelete,
  onClearAll,
  onOpenWithProvider,
}: {
  items: PromptHistoryItem[];
  providers: AIProvider[];
  encoding: SpaceEncoding;
  showMeta?: boolean;
  onSelect: (text: string) => void;
  onEdit: (previousText: string, nextText: string) => boolean;
  onDuplicate: (item: PromptHistoryItem) => PromptHistoryItem | null;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onOpenWithProvider: (provider: AIProvider, text: string) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (editingId && textareaRef.current) {
      const el = textareaRef.current;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    }
  }, [editingId]);

  // Show only the latest entry per unique prompt text; all raw entries stay stored and exported
  const displayedItems = useMemo<DisplayHistoryItem[]>(() => {
    const byText = new Map<string, DisplayHistoryItem>();
    const sorted = [...items].sort((a, b) => b.createdAt - a.createdAt);

    for (const entry of sorted) {
      const existing = byText.get(entry.text);
      if (existing) {
        existing.count += 1;
      } else {
        byText.set(entry.text, {latest: entry, count: 1});
      }
    }

    return Array.from(byText.values());
  }, [items]);

  const startEditing = (item: PromptHistoryItem) => {
    setEditingId(item.id);
    setDraftText(item.text);
  };

  const handleDuplicate = (item: PromptHistoryItem) => {
    const created = onDuplicate(item);
    if (created) {
      setEditingId(created.id);
      setDraftText(created.text);
    }
  };

  const cancelEditing = () => {
    setEditingId(null);
    setDraftText('');
  };

  const commitEdit = (previousText: string) => {
    const trimmed = draftText.trim();
    if (!trimmed) {
      toast('Prompt cannot be empty');
      return;
    }
    const ok = onEdit(previousText, trimmed);
    if (ok) {
      setEditingId(null);
      setDraftText('');
    }
  };

  return (
    <Card className="flex h-full w-full min-w-0 flex-col overflow-hidden">
      <CardHeader className="flex flex-wrap items-start justify-between gap-4 space-y-0 sm:flex-row">
        <div className="min-w-0 flex-1 space-y-1">
          <CardTitle>Prompt history</CardTitle>
          <CardDescription>
            Shows the latest run for each prompt while keeping every open stored for export and analysis.
          </CardDescription>
        </div>

        {items.length > 0 && (
          <div className="flex shrink-0 items-center gap-1.5">
            <Button type="button" variant="outline" size="sm" onClick={onClearAll}>
              Clear all
            </Button>

            <ActionMenu
              ariaLabel="More prompt history actions"
              trigger={({open, toggle, ref}) => (
                <Button
                  ref={ref}
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={toggle}
                  aria-haspopup="menu"
                  aria-expanded={open}
                  aria-label="Export prompt history"
                  title="Export prompt history"
                  className="min-h-[36px] min-w-[36px]"
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              )}
            >
              {(close) => (
                <div className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      exportHistoryJson(items);
                      toast.success(`Exported ${items.length} history ${items.length === 1 ? 'entry' : 'entries'} as JSON`);
                      close();
                    }}
                    className="flex min-h-[36px] w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <FileJson className="h-4 w-4 text-muted-foreground" />
                    <span>Export JSON</span>
                    <Badge className="ml-auto">{items.length}</Badge>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      exportHistoryCsv(items);
                      toast.success(`Exported ${items.length} history ${items.length === 1 ? 'entry' : 'entries'} as CSV`);
                      close();
                    }}
                    className="flex min-h-[36px] w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
                    <span>Export CSV</span>
                    <Badge className="ml-auto">{items.length}</Badge>
                  </button>
                </div>
              )}
            </ActionMenu>
          </div>
        )}
      </CardHeader>

      <CardContent className="min-w-0 flex-1">
        {displayedItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-10 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
              <History className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-medium text-foreground">No prompt history yet</p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
              Click Open on any provider link above and the prompt will appear here automatically.
            </p>
          </div>
        ) : (
          <ul className="min-w-0 divide-y divide-border">
            {displayedItems.map(({latest, count}) => {
              const isEditing = editingId === latest.id;

              return (
                <li
                  key={latest.id}
                  className="py-3 first:pt-0 last:pb-0"
                >
                  {isEditing ? (
                    <div className="space-y-2.5">
                      <Textarea
                        ref={textareaRef}
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                        onKeyDown={(e) => {
                          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                            e.preventDefault();
                            commitEdit(latest.text);
                          } else if (e.key === 'Escape') {
                            e.preventDefault();
                            cancelEditing();
                          }
                        }}
                        rows={3}
                        aria-label="Edit history prompt"
                        className="min-h-[84px] text-sm"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-muted-foreground">
                          {count > 1
                            ? `Updates all ${count} matching history entries · Esc to cancel`
                            : 'Ctrl/⌘+Enter to save · Esc to cancel'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={cancelEditing}
                            className="min-h-[34px]"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Cancel</span>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => commitEdit(latest.text)}
                            disabled={!draftText.trim()}
                            className="min-h-[34px]"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Save</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <button
                        type="button"
                        onClick={() => onSelect(latest.text)}
                        className="group min-w-0 flex-1 cursor-pointer rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <p className="line-clamp-2 break-words text-sm font-medium text-foreground transition-colors group-hover:text-blue-600 dark:group-hover:text-blue-400">
                          {latest.text}
                        </p>
                        {showMeta && (
                          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs tabular-nums text-muted-foreground">
                            <span>{latest.providerName}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {new Date(latest.createdAt).toLocaleString(undefined, {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {count > 1 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{count} opens</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-0.5 text-foreground/80">
                              <ArrowUpLeft className="h-3 w-3" />
                              Load
                            </span>
                          </p>
                        )}
                      </button>

                      <div className="flex flex-wrap items-center gap-1 sm:shrink-0">
                        <QuickOpenDropdown
                          promptText={latest.text}
                          providers={providers}
                          encoding={encoding}
                          onOpenWithProvider={onOpenWithProvider}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDuplicate(latest)}
                          aria-label="Duplicate history prompt"
                          title="Duplicate"
                          className="min-h-[36px] min-w-[36px] shrink-0 text-muted-foreground hover:text-foreground"
                        >
                          <CopyPlus className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => startEditing(latest)}
                          aria-label="Edit history prompt"
                          title="Edit"
                          className="min-h-[36px] min-w-[36px] shrink-0 text-muted-foreground hover:text-foreground"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => onDelete(latest.id)}
                          aria-label="Delete latest history entry"
                          title="Delete"
                          className="min-h-[36px] min-w-[36px] shrink-0 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
