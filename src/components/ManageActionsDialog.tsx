import {
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {Check, GripVertical, Pencil, Plus, RotateCcw, Trash2, X} from 'lucide-react';
import {Button} from '@/src/components/ui/button';
import {ModalDialog} from '@/src/components/ui/dialog';
import {Input} from '@/src/components/ui/input';
import {Textarea} from '@/src/components/ui/textarea';
import {DEFAULT_PROMPT_ACTIONS, type PromptAction} from '@/src/lib/providers';
import {toast} from 'sonner';

export function ManageActionsDialog({
  open,
  onClose,
  actions,
  onAdd,
  onUpdate,
  onDelete,
  onReorder,
  onRestoreDefaults,
}: {
  open: boolean;
  onClose: () => void;
  actions: PromptAction[];
  onAdd: (action: PromptAction) => void;
  onUpdate: (id: string, next: Pick<PromptAction, 'label' | 'instruction'>) => void;
  onDelete: (id: string) => void;
  onReorder: (next: PromptAction[]) => void;
  onRestoreDefaults: () => void;
}) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const [adding, setAdding] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newInstruction, setNewInstruction] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editInstruction, setEditInstruction] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const missingDefaultsCount = DEFAULT_PROMPT_ACTIONS.filter(
    (def) => !actions.some((action) => action.id === def.id)
  ).length;

  const resetFormsAndClose = () => {
    setDraggingId(null);
    setAdding(false);
    setNewLabel('');
    setNewInstruction('');
    setAddError(null);
    setEditingId(null);
    setEditError(null);
    onClose();
  };

  const handleStartEdit = (action: PromptAction) => {
    setAdding(false);
    setAddError(null);
    setEditingId(action.id);
    setEditLabel(action.label);
    setEditInstruction(action.instruction);
    setEditError(null);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditError(null);
  };

  const handleSaveEdit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!editingId) return;
    const cleanedLabel = editLabel.trim();
    const cleanedInstruction = editInstruction.trim();
    if (!cleanedLabel) {
      setEditError('Enter a button label.');
      return;
    }
    if (!cleanedInstruction) {
      setEditError('Enter the instruction text to append.');
      return;
    }
    onUpdate(editingId, {label: cleanedLabel, instruction: cleanedInstruction});
    setEditingId(null);
    setEditError(null);
    toast.success(`Updated "${cleanedLabel}"`);
  };

  const handleAddSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanedLabel = newLabel.trim();
    const cleanedInstruction = newInstruction.trim();
    if (!cleanedLabel) {
      setAddError('Enter a button label.');
      return;
    }
    if (!cleanedInstruction) {
      setAddError('Enter the instruction text to append.');
      return;
    }
    const created: PromptAction = {
      id: `action-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: cleanedLabel,
      instruction: cleanedInstruction,
    };
    onAdd(created);
    setNewLabel('');
    setNewInstruction('');
    setAddError(null);
    setAdding(false);
    toast.success(`Added "${cleanedLabel}"`);
  };

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>, actionId: string) => {
    if (editingId !== null) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingId(actionId);
  };

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!draggingId || !listRef.current) return;
    const currentIndex = actions.findIndex((a) => a.id === draggingId);
    if (currentIndex === -1) return;

    const rowNodes = Array.from(
      listRef.current.querySelectorAll<HTMLElement>('[data-action-row]')
    );
    const pointerY = e.clientY;

    let targetIndex = currentIndex;
    for (let i = 0; i < rowNodes.length; i += 1) {
      const rect = rowNodes[i].getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      if (i < currentIndex && pointerY < midY) {
        targetIndex = i;
        break;
      }
      if (i > currentIndex && pointerY > midY) {
        targetIndex = i;
      }
    }

    if (targetIndex !== currentIndex) {
      const next = [...actions];
      const [moved] = next.splice(currentIndex, 1);
      next.splice(targetIndex, 0, moved);
      onReorder(next);
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDraggingId(null);
  };

  const handleGripKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key === 'ArrowUp' && index > 0) {
      e.preventDefault();
      const next = [...actions];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      onReorder(next);
    } else if (e.key === 'ArrowDown' && index < actions.length - 1) {
      e.preventDefault();
      const next = [...actions];
      [next[index + 1], next[index]] = [next[index], next[index + 1]];
      onReorder(next);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={resetFormsAndClose}
      title="Manage actions"
      description="Customize fast actions appended to your prompt. Drag the handle to reorder."
      className="max-w-lg"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        {adding ? (
          <form
            onSubmit={handleAddSubmit}
            className="space-y-3 overflow-y-auto overscroll-contain rounded-xl border border-border bg-secondary/40 p-3.5"
          >
            <div className="space-y-1">
              <label
                htmlFor="new-action-label"
                className="text-xs font-medium text-muted-foreground"
              >
                Action label
              </label>
              <Input
                id="new-action-label"
                value={newLabel}
                onChange={(e) => {
                  setNewLabel(e.target.value);
                  if (addError) setAddError(null);
                }}
                maxLength={32}
                placeholder="e.g. Bullet points"
                autoFocus
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="new-action-instruction"
                className="text-xs font-medium text-muted-foreground"
              >
                Instruction text
              </label>
              <Textarea
                id="new-action-instruction"
                value={newInstruction}
                onChange={(e) => {
                  setNewInstruction(e.target.value);
                  if (addError) setAddError(null);
                }}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubmit(e);
                  }
                }}
                rows={3}
                placeholder="e.g. Present the answer as concise bullet points."
                className="min-h-[84px] text-sm"
              />
            </div>
            {addError && (
              <p className="text-xs font-medium text-destructive" role="alert">
                {addError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setAdding(false);
                  setAddError(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm">
                <Plus className="h-3.5 w-3.5" />
                <span>Add action</span>
              </Button>
            </div>
          </form>
        ) : actions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-secondary/40 px-4 py-8 text-center">
            <p className="text-sm font-medium text-foreground">No actions configured</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Add a custom action or restore the defaults.
            </p>
          </div>
        ) : (
          <div
            ref={listRef}
            className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pr-0.5 [scrollbar-width:thin]"
          >
            {actions.map((action, index) => {
              const isEditing = editingId === action.id;
              const isDragging = draggingId === action.id;

              return (
                <div
                  key={action.id}
                  data-action-row={action.id}
                  className={`rounded-xl border bg-background p-3 transition-[box-shadow,background-color,border-color] duration-150 ${
                    isDragging
                      ? 'relative z-10 border-ring/60 bg-secondary shadow-md ring-2 ring-ring/20'
                      : 'border-border'
                  }`}
                >
                  {isEditing ? (
                    <form onSubmit={handleSaveEdit} className="space-y-2.5">
                      <div className="space-y-1">
                        <label
                          htmlFor={`edit-action-label-${action.id}`}
                          className="text-xs font-medium text-muted-foreground"
                        >
                          Label
                        </label>
                        <Input
                          id={`edit-action-label-${action.id}`}
                          value={editLabel}
                          onChange={(e) => {
                            setEditLabel(e.target.value);
                            if (editError) setEditError(null);
                          }}
                          maxLength={32}
                          placeholder="e.g. Summarize"
                          autoFocus
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor={`edit-action-instruction-${action.id}`}
                          className="text-xs font-medium text-muted-foreground"
                        >
                          Instruction text
                        </label>
                        <Textarea
                          id={`edit-action-instruction-${action.id}`}
                          value={editInstruction}
                          onChange={(e) => {
                            setEditInstruction(e.target.value);
                            if (editError) setEditError(null);
                          }}
                          onKeyDown={(e) => {
                            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveEdit();
                            }
                          }}
                          rows={2}
                          placeholder="Text appended to your prompt…"
                          className="min-h-[68px] text-sm"
                        />
                      </div>
                      {editError && (
                        <p className="text-xs font-medium text-destructive" role="alert">
                          {editError}
                        </p>
                      )}
                      <div className="flex justify-end gap-1.5 pt-0.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={handleCancelEdit}
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Cancel</span>
                        </Button>
                        <Button type="submit" size="sm">
                          <Check className="h-3.5 w-3.5" />
                          <span>Save</span>
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex items-start gap-2">
                      <button
                        type="button"
                        onPointerDown={(e) => handlePointerDown(e, action.id)}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerUp}
                        onKeyDown={(e) => handleGripKeyDown(e, index)}
                        aria-label={`Drag to reorder ${action.label} (or use Up/Down arrows)`}
                        title="Drag to reorder"
                        disabled={editingId !== null}
                        className="mt-0.5 inline-flex h-8 w-7 shrink-0 touch-none cursor-grab items-center justify-center rounded-md text-muted-foreground/70 transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <GripVertical className="h-4 w-4" />
                      </button>

                      <div className="min-w-0 flex-1 space-y-0.5 py-0.5">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {action.label}
                        </p>
                        <p className="break-words text-xs leading-relaxed text-muted-foreground">
                          {action.instruction}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleStartEdit(action)}
                          aria-label={`Edit ${action.label}`}
                          title="Edit action"
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => onDelete(action.id)}
                          aria-label={`Delete ${action.label}`}
                          title="Delete action"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!adding && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingId(null);
                  setEditError(null);
                  setAdding(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add action</span>
              </Button>
              {missingDefaultsCount > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onRestoreDefaults}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restore defaults</span>
                </Button>
              )}
            </div>

            <Button type="button" size="sm" onClick={resetFormsAndClose}>
              Done
            </Button>
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
