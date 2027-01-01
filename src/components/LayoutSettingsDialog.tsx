import {useEffect, useState, type FormEvent} from 'react';
import {
  Check,
  ChevronDown,
  CopyPlus,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {Button} from '@/src/components/ui/button';
import {ModalDialog} from '@/src/components/ui/dialog';
import {Input} from '@/src/components/ui/input';
import {Switch} from '@/src/components/ui/switch';
import {
  cloneComponentsConfig,
  isPresetModifiedFromDefault,
  type LayoutBlockKey,
  type LayoutComponentsConfig,
  type LayoutPreset,
} from '@/src/lib/layout';
import {toast} from 'sonner';

interface BlockMeta {
  key: LayoutBlockKey;
  title: string;
  description: string;
  hasOptions: boolean;
}

const BLOCK_META: BlockMeta[] = [
  {
    key: 'hero',
    title: 'Hero carousel',
    description: 'Compact feature hint slides at the top.',
    hasOptions: false,
  },
  {
    key: 'prompt',
    title: 'Prompt input',
    description: 'Editor, preview tab, toolbar, and fast actions.',
    hasOptions: true,
  },
  {
    key: 'providers',
    title: 'Providers list',
    description: 'Generated links grid and provider controls.',
    hasOptions: true,
  },
  {
    key: 'saved',
    title: 'Saved prompts',
    description: 'Reusable prompts stored on this device.',
    hasOptions: true,
  },
  {
    key: 'history',
    title: 'Prompt history',
    description: 'Recent prompt runs with counts and export.',
    hasOptions: true,
  },
];

export function LayoutSettingsDialog({
  open,
  onClose,
  presets,
  activePresetId,
  onUpdateComponents,
  onCreatePreset,
  onRenamePreset,
  onDeletePreset,
  onResetPreset,
}: {
  open: boolean;
  onClose: () => void;
  presets: LayoutPreset[];
  activePresetId: string;
  onUpdateComponents: (presetId: string, next: LayoutComponentsConfig) => void;
  onCreatePreset: (name: string, baseComponents: LayoutComponentsConfig) => LayoutPreset;
  onRenamePreset: (presetId: string, nextName: string) => void;
  onDeletePreset: (presetId: string) => void;
  onResetPreset: (presetId: string) => void;
}) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(activePresetId);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  const [renaming, setRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);

  const [expandedBlock, setExpandedBlock] = useState<LayoutBlockKey | null>(null);

  // Sync the initially configured preset to the app's active preset when opening
  useEffect(() => {
    if (open) {
      setSelectedPresetId(activePresetId);
      setCreating(false);
      setCreateError(null);
      setRenaming(false);
      setRenameError(null);
    }
  }, [open, activePresetId]);

  const selectedPreset =
    presets.find((preset) => preset.id === selectedPresetId) ??
    presets.find((preset) => preset.id === activePresetId) ??
    presets[0];

  const isModifiedBuiltIn = isPresetModifiedFromDefault(selectedPreset);
  const components = selectedPreset.components;

  const closeModal = () => {
    setCreating(false);
    setNewName('');
    setCreateError(null);
    setRenaming(false);
    setRenameDraft('');
    setRenameError(null);
    onClose();
  };

  const handlePatch = <K extends LayoutBlockKey>(
    key: K,
    patch: Partial<LayoutComponentsConfig[K]>
  ) => {
    onUpdateComponents(selectedPreset.id, {
      ...components,
      [key]: {
        ...components[key],
        ...patch,
      },
    });
  };

  const handleCreateSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = newName.trim();
    if (!cleaned) {
      setCreateError('Enter a name for the preset.');
      return;
    }
    if (presets.some((p) => p.name.toLowerCase() === cleaned.toLowerCase())) {
      setCreateError('A preset with this name already exists.');
      return;
    }
    const created = onCreatePreset(cleaned, cloneComponentsConfig(components));
    setSelectedPresetId(created.id);
    setNewName('');
    setCreateError(null);
    setCreating(false);
    toast.success(`Created preset "${cleaned}"`);
  };

  const handleStartRename = () => {
    setRenaming(true);
    setRenameDraft(selectedPreset.name);
    setRenameError(null);
  };

  const handleRenameSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = renameDraft.trim();
    if (!cleaned) {
      setRenameError('Enter a preset name.');
      return;
    }
    if (
      presets.some(
        (p) => p.id !== selectedPreset.id && p.name.toLowerCase() === cleaned.toLowerCase()
      )
    ) {
      setRenameError('Another preset already uses that name.');
      return;
    }
    onRenamePreset(selectedPreset.id, cleaned);
    setRenaming(false);
    setRenameError(null);
    toast.success(`Renamed preset to "${cleaned}"`);
  };

  const handleDuplicateSelected = () => {
    const base = selectedPreset.name;
    let candidate = `${base} copy`;
    let index = 2;
    while (presets.some((p) => p.name.toLowerCase() === candidate.toLowerCase())) {
      candidate = `${base} copy ${index}`;
      index += 1;
    }
    const created = onCreatePreset(candidate, cloneComponentsConfig(components));
    setSelectedPresetId(created.id);
    toast.success(`Created "${candidate}"`);
  };

  const handleDeleteSelected = () => {
    const targetId = selectedPreset.id;
    const remaining = presets.filter((p) => p.id !== targetId);
    onDeletePreset(targetId);
    if (remaining.length > 0) {
      setSelectedPresetId(
        remaining.some((p) => p.id === activePresetId)
          ? activePresetId
          : remaining.some((p) => p.id === 'full')
            ? 'full'
            : remaining[0].id
      );
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={closeModal}
      title="Layout & presets"
      description="Configure any preset without changing the active view. Switch presets from the header."
      className="max-w-lg"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-4">
        {creating ? (
          <form
            onSubmit={handleCreateSubmit}
            className="space-y-3 rounded-xl border border-border bg-secondary/40 p-3.5"
          >
            <div className="space-y-1">
              <label htmlFor="new-preset-name" className="text-xs font-medium text-muted-foreground">
                Preset name
              </label>
              <Input
                id="new-preset-name"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (createError) setCreateError(null);
                }}
                maxLength={24}
                placeholder="e.g. Focus, Compact, Work"
                autoFocus
              />
              <p className="text-xs text-muted-foreground">
                Starts with the current settings from <strong className="font-medium text-foreground">{selectedPreset.name}</strong>.
              </p>
            </div>
            {createError && (
              <p className="text-xs font-medium text-destructive" role="alert">
                {createError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setCreating(false);
                  setNewName('');
                  setCreateError(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm">
                <Plus className="h-3.5 w-3.5" />
                <span>Create preset</span>
              </Button>
            </div>
          </form>
        ) : (
          <>
            {/* Active Preset Switcher & Actions */}
            <div className="shrink-0 space-y-2.5 border-b border-border pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  role="tablist"
                  aria-label="Select preset to configure"
                  className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-lg bg-secondary p-1"
                >
                  {presets.map((preset) => {
                    const isSelected = preset.id === selectedPreset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => {
                          setSelectedPresetId(preset.id);
                          setRenaming(false);
                          setRenameError(null);
                        }}
                        className={`inline-flex min-h-[30px] cursor-pointer items-center whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors ${
                          isSelected
                            ? 'bg-card text-foreground shadow-sm'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {preset.name}
                      </button>
                    );
                  })}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setRenaming(false);
                      setCreating(true);
                    }}
                    className="h-8"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>New</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={handleDuplicateSelected}
                    aria-label={`Duplicate ${selectedPreset.name} preset`}
                    title="Duplicate preset"
                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  >
                    <CopyPlus className="h-3.5 w-3.5" />
                  </Button>
                  {!selectedPreset.isBuiltIn && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={handleStartRename}
                      aria-label={`Rename ${selectedPreset.name} preset`}
                      title="Rename preset"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>

              {renaming && (
                <form onSubmit={handleRenameSubmit} className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Input
                      value={renameDraft}
                      onChange={(e) => {
                        setRenameDraft(e.target.value);
                        if (renameError) setRenameError(null);
                      }}
                      maxLength={24}
                      aria-label="Rename preset"
                      className="h-9 text-sm"
                      autoFocus
                    />
                    <Button type="submit" size="icon" className="h-9 w-9 shrink-0" aria-label="Save name">
                      <Check className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 shrink-0"
                      onClick={() => {
                        setRenaming(false);
                        setRenameError(null);
                      }}
                      aria-label="Cancel rename"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  {renameError && (
                    <p className="text-xs font-medium text-destructive" role="alert">
                      {renameError}
                    </p>
                  )}
                </form>
              )}
            </div>

            {/* Scrollable Block Visibility & Component Settings */}
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-0.5 [scrollbar-width:thin]">
              {BLOCK_META.map((block) => {
                const isVisible = components[block.key].visible;
                const isExpanded = expandedBlock === block.key && block.hasOptions;

                return (
                  <div
                    key={block.key}
                    className="rounded-xl border border-border bg-background transition-colors"
                  >
                    <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-foreground">
                            {block.title}
                          </span>
                          {block.hasOptions && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedBlock((curr) => (curr === block.key ? null : block.key))
                              }
                              aria-expanded={isExpanded}
                              aria-label={`${isExpanded ? 'Hide' : 'Show'} ${block.title} options`}
                              className="inline-flex h-6 cursor-pointer items-center gap-0.5 rounded-md px-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <span>Options</span>
                              <ChevronDown
                                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">{block.description}</p>
                      </div>

                      <Switch
                        checked={isVisible}
                        onCheckedChange={(checked) => handlePatch(block.key, {visible: checked})}
                        aria-label={`Show ${block.title}`}
                      />
                    </div>

                    {isExpanded && (
                      <div className="space-y-2.5 border-t border-border/80 bg-secondary/35 px-3.5 py-3">
                        {block.key === 'prompt' && (
                          <>
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-xs font-medium text-foreground">
                                Input mode
                              </span>
                              <div
                                role="group"
                                aria-label="Prompt input mode"
                                className="inline-flex items-center gap-0.5 rounded-lg bg-secondary p-0.5"
                              >
                                {(
                                  [
                                    {value: 'simple', label: 'Simple'},
                                    {value: 'extended', label: 'Extended'},
                                  ] as const
                                ).map((option) => (
                                  <button
                                    key={option.value}
                                    type="button"
                                    onClick={() =>
                                      handlePatch(
                                        'prompt',
                                        option.value === 'simple'
                                          ? {
                                              mode: 'simple',
                                              showActions: false,
                                              showEncoding: false,
                                            }
                                          : {
                                              mode: 'extended',
                                              showActions: true,
                                              showEncoding: true,
                                            }
                                      )
                                    }
                                    className={`inline-flex min-h-[26px] cursor-pointer items-center rounded-md px-2.5 text-xs font-medium transition-colors ${
                                      components.prompt.mode === option.value
                                        ? 'bg-card text-foreground shadow-sm'
                                        : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                  >
                                    {option.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <OptionToggleRow
                              label="Compact editor height"
                              checked={components.prompt.compact}
                              onChange={(checked) => handlePatch('prompt', {compact: checked})}
                            />
                            {components.prompt.mode === 'extended' && (
                              <>
                                <OptionToggleRow
                                  label="Show actions bar"
                                  checked={components.prompt.showActions}
                                  onChange={(checked) =>
                                    handlePatch('prompt', {showActions: checked})
                                  }
                                />
                                <OptionToggleRow
                                  label="Show encoding toggle (+ / %20)"
                                  checked={components.prompt.showEncoding}
                                  onChange={(checked) =>
                                    handlePatch('prompt', {showEncoding: checked})
                                  }
                                />
                              </>
                            )}
                            <OptionToggleRow
                              label="Show word & character count"
                              checked={components.prompt.showStats}
                              onChange={(checked) => handlePatch('prompt', {showStats: checked})}
                            />
                          </>
                        )}

                        {block.key === 'providers' && (
                          <>
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-xs font-medium text-foreground">
                                Desktop grid columns
                              </span>
                              <div
                                role="group"
                                aria-label="Provider grid columns"
                                className="inline-flex items-center gap-0.5 rounded-lg bg-secondary p-0.5"
                              >
                                {([1, 2] as const).map((cols) => (
                                  <button
                                    key={cols}
                                    type="button"
                                    onClick={() => handlePatch('providers', {columns: cols})}
                                    className={`inline-flex min-h-[26px] cursor-pointer items-center rounded-md px-2.5 text-xs font-medium transition-colors ${
                                      components.providers.columns === cols
                                        ? 'bg-card text-foreground shadow-sm'
                                        : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                  >
                                    {cols} {cols === 1 ? 'col' : 'cols'}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <OptionToggleRow
                              label="Show URL preview in cards"
                              checked={components.providers.showUrlPreview}
                              onChange={(checked) =>
                                handlePatch('providers', {showUrlPreview: checked})
                              }
                            />
                          </>
                        )}

                        {block.key === 'saved' && (
                          <OptionToggleRow
                            label="Show date & character metadata"
                            checked={components.saved.showMeta}
                            onChange={(checked) => handlePatch('saved', {showMeta: checked})}
                          />
                        )}

                        {block.key === 'history' && (
                          <OptionToggleRow
                            label="Show provider & timestamp metadata"
                            checked={components.history.showMeta}
                            onChange={(checked) => handlePatch('history', {showMeta: checked})}
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Pinned Footer */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <div className="flex items-center gap-2">
                {selectedPreset.isBuiltIn ? (
                  isModifiedBuiltIn && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onResetPreset(selectedPreset.id)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset {selectedPreset.name}</span>
                    </Button>
                  )
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleDeleteSelected}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete preset</span>
                  </Button>
                )}
              </div>

              <Button type="button" size="sm" onClick={closeModal}>
                Done
              </Button>
            </div>
          </>
        )}
      </div>
    </ModalDialog>
  );
}

function OptionToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3">
      <span className="text-xs font-medium text-foreground">{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </label>
  );
}
