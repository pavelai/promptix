import {useEffect, useMemo, useRef, useState} from 'react';
import {
  BookmarkPlus,
  Check,
  ClipboardPaste,
  Copy,
  Link2,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings2,
  Share2,
  SlidersHorizontal,
  Star,
  Sun,
  Trash2,
} from 'lucide-react';
import {BrandLogo} from '@/src/components/BrandLogo';
import {CustomProviderDialog} from '@/src/components/CustomProviderDialog';
import {HeroCarousel} from '@/src/components/HeroCarousel';
import {LayoutSettingsDialog} from '@/src/components/LayoutSettingsDialog';
import {ManageActionsDialog} from '@/src/components/ManageActionsDialog';
import {OfflineIndicator} from '@/src/components/OfflineIndicator';
import {PWAInstallButton} from '@/src/components/PWAInstallButton';
import {PromptHistoryPanel} from '@/src/components/PromptHistoryPanel';
import {PromptLinkRow} from '@/src/components/PromptLinkRow';
import {SavedPromptsPanel} from '@/src/components/SavedPromptsPanel';
import {Badge} from '@/src/components/ui/badge';
import {Button} from '@/src/components/ui/button';
import {Card, CardContent} from '@/src/components/ui/card';
import {Separator} from '@/src/components/ui/separator';
import {AppToaster} from '@/src/components/ui/sonner';
import {Textarea} from '@/src/components/ui/textarea';
import {useServiceWorker} from '@/src/hooks/useServiceWorker';
import {useTheme} from '@/src/hooks/useTheme';
import {copyTextToClipboard} from '@/src/lib/clipboard';
import {
  ACTIVE_PRESET_KEY,
  LAYOUT_PRESETS_KEY,
  clonePreset,
  getBuiltInPreset,
  loadInitialActivePresetId,
  loadInitialPresets,
  type LayoutComponentsConfig,
  type LayoutPreset,
} from '@/src/lib/layout';
import {
  DEFAULT_PROMPT_ACTIONS,
  DEFAULT_PROVIDERS,
  buildPromptUrl,
  composeFinalPrompt,
  encodePrompt,
  type AIProvider,
  type PromptAction,
  type PromptHistoryItem,
  type SavedPrompt,
  type SpaceEncoding,
} from '@/src/lib/providers';
import {toast} from 'sonner';

const PROMPT_STORAGE_KEY = 'promptix-draft-prompt';
const ENCODING_STORAGE_KEY = 'promptix-space-encoding';
const SAVED_PROMPTS_KEY = 'promptix-saved-prompts';
const PROMPT_HISTORY_KEY = 'promptix-prompt-history';
const PROVIDERS_KEY = 'promptix-providers';
const LEGACY_CUSTOM_PROVIDERS_KEY = 'promptix-custom-providers';
const ACTIONS_STORAGE_KEY = 'promptix-actions';

function loadInitialActions(): PromptAction[] {
  try {
    const raw = localStorage.getItem(ACTIONS_STORAGE_KEY);
    if (raw === null) return DEFAULT_PROMPT_ACTIONS.map((a) => ({...a}));
    const parsed = JSON.parse(raw) as PromptAction[];
    if (!Array.isArray(parsed)) return DEFAULT_PROMPT_ACTIONS.map((a) => ({...a}));
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.label === 'string' &&
        typeof item.instruction === 'string'
    );
  } catch {
    return DEFAULT_PROMPT_ACTIONS.map((a) => ({...a}));
  }
}

function readQueryPrompt(): string | null {
  try {
    const rawHash = window.location.hash.replace(/^#\/?/, '').replace(/^\?/, '');
    if (rawHash.includes('=')) {
      const hashParams = new URLSearchParams(rawHash);
      if (hashParams.has('q')) {
        return hashParams.get('q') ?? '';
      }
    }
    const searchParams = new URLSearchParams(window.location.search);
    return searchParams.has('q') ? (searchParams.get('q') ?? '') : null;
  } catch {
    return null;
  }
}

function stripLegacyProviderNote(provider: AIProvider, defaultIds: Set<string>): AIProvider {
  if (defaultIds.has(provider.id) && !provider.isCustom) {
    const {note: _removed, ...rest} = provider;
    return rest;
  }
  if (provider.note === 'Custom provider') {
    const {note: _removed, ...rest} = provider;
    return rest;
  }
  return provider;
}

function loadInitialProviders(): AIProvider[] {
  try {
    const defaultIds = new Set(DEFAULT_PROVIDERS.map((p) => p.id));
    const stored = localStorage.getItem(PROVIDERS_KEY);
    if (stored !== null) {
      const parsed = JSON.parse(stored) as AIProvider[];
      if (Array.isArray(parsed)) {
        return parsed.map((provider) => stripLegacyProviderNote(provider, defaultIds));
      }
    }
    const legacyRaw = localStorage.getItem(LEGACY_CUSTOM_PROVIDERS_KEY);
    const legacyCustom = legacyRaw ? (JSON.parse(legacyRaw) as AIProvider[]) : [];
    const customList = Array.isArray(legacyCustom)
      ? legacyCustom.map((provider) => stripLegacyProviderNote(provider, defaultIds))
      : [];
    return [...DEFAULT_PROVIDERS.map((p) => ({...p})), ...customList];
  } catch {
    return DEFAULT_PROVIDERS.map((p) => ({...p}));
  }
}

export default function App() {
  const {isDark, toggleTheme} = useTheme();
  const sw = useServiceWorker();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [prompt, setPrompt] = useState<string>(() => {
    const urlPrompt = readQueryPrompt();
    if (urlPrompt !== null) {
      return urlPrompt;
    }
    try {
      return localStorage.getItem(PROMPT_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });

  const [encoding, setEncoding] = useState<SpaceEncoding>(() => {
    try {
      const stored = localStorage.getItem(ENCODING_STORAGE_KEY);
      return stored === 'percent' ? 'percent' : 'plus';
    } catch {
      return 'plus';
    }
  });

  const [savedPrompts, setSavedPrompts] = useState<SavedPrompt[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_PROMPTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as SavedPrompt[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [promptHistory, setPromptHistory] = useState<PromptHistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(PROMPT_HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as PromptHistoryItem[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [providers, setProviders] = useState<AIProvider[]>(() => loadInitialProviders());

  // When one or more providers are starred, show starred ones by default on load
  const [showOnlyStarred, setShowOnlyStarred] = useState<boolean>(() =>
    loadInitialProviders().some((provider) => Boolean(provider.starred))
  );

  const [customDialogOpen, setCustomDialogOpen] = useState(false);
  const [manageActionsOpen, setManageActionsOpen] = useState(false);
  const [layoutDialogOpen, setLayoutDialogOpen] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [presets, setPresets] = useState<LayoutPreset[]>(() => loadInitialPresets());
  const [activePresetId, setActivePresetId] = useState<string>(() =>
    loadInitialActivePresetId(loadInitialPresets())
  );
  const [actions, setActions] = useState<PromptAction[]>(() => loadInitialActions());
  const [selectedActionIds, setSelectedActionIds] = useState<string[]>([]);
  const [inputTab, setInputTab] = useState<'edit' | 'preview'>('edit');

  const activePreset = useMemo(
    () => presets.find((preset) => preset.id === activePresetId) ?? presets[0],
    [presets, activePresetId]
  );
  const layout = activePreset.components;

  const starredCount = useMemo(
    () => providers.filter((provider) => Boolean(provider.starred)).length,
    [providers]
  );

  const visibleProviders = useMemo(() => {
    if (showOnlyStarred && starredCount > 0) {
      return providers.filter((provider) => Boolean(provider.starred));
    }
    // Keep starred providers at the top while preserving order
    return [
      ...providers.filter((provider) => Boolean(provider.starred)),
      ...providers.filter((provider) => !provider.starred),
    ];
  }, [providers, showOnlyStarred, starredCount]);

  const isExtendedPromptMode = layout.prompt.mode === 'extended';
  const showPromptActions = isExtendedPromptMode && layout.prompt.showActions;
  const showPromptEncoding = isExtendedPromptMode && layout.prompt.showEncoding;
  const effectiveInputTab = isExtendedPromptMode ? inputTab : 'edit';
  const effectiveActionIds = showPromptActions ? selectedActionIds : [];

  const hasRawPrompt = prompt.trim().length > 0;
  const actionSuffix = useMemo(
    () => composeFinalPrompt('', effectiveActionIds, actions),
    [effectiveActionIds, actions]
  );
  const finalPrompt = useMemo(
    () => composeFinalPrompt(prompt, effectiveActionIds, actions),
    [prompt, effectiveActionIds, actions]
  );
  const hasFinalPrompt = finalPrompt.trim().length > 0;
  const wordCount = useMemo(() => {
    const trimmed = finalPrompt.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [finalPrompt]);
  const displayCharCount = effectiveActionIds.length > 0 ? finalPrompt.length : prompt.length;

  // Sync prompt if browser history or URL hash updates #q= / ?q=
  useEffect(() => {
    const syncFromUrl = () => {
      const urlPrompt = readQueryPrompt();
      if (urlPrompt !== null) {
        setPrompt(urlPrompt);
      }
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(PROMPT_STORAGE_KEY, prompt);
    } catch {
      // Ignore storage quota errors
    }
  }, [prompt]);

  useEffect(() => {
    try {
      localStorage.setItem(ENCODING_STORAGE_KEY, encoding);
    } catch {
      // Ignore storage quota errors
    }
  }, [encoding]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_PROMPTS_KEY, JSON.stringify(savedPrompts));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedPrompts]);

  useEffect(() => {
    try {
      localStorage.setItem(PROMPT_HISTORY_KEY, JSON.stringify(promptHistory));
    } catch {
      // Ignore storage quota errors
    }
  }, [promptHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(PROVIDERS_KEY, JSON.stringify(providers));
    } catch {
      // Ignore storage quota errors
    }
  }, [providers]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIONS_STORAGE_KEY, JSON.stringify(actions));
    } catch {
      // Ignore storage quota errors
    }
  }, [actions]);

  useEffect(() => {
    try {
      localStorage.setItem(LAYOUT_PRESETS_KEY, JSON.stringify(presets));
    } catch {
      // Ignore storage quota errors
    }
  }, [presets]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_PRESET_KEY, activePresetId);
    } catch {
      // Ignore storage quota errors
    }
  }, [activePresetId]);

  const handleUpdatePresetComponents = (
    presetId: string,
    nextComponents: LayoutComponentsConfig
  ) => {
    setPresets((current) =>
      current.map((preset) =>
        preset.id === presetId ? {...preset, components: nextComponents} : preset
      )
    );
  };

  const handleCreatePreset = (
    name: string,
    baseComponents: LayoutComponentsConfig
  ): LayoutPreset => {
    const newPreset: LayoutPreset = {
      id: `preset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      isBuiltIn: false,
      components: baseComponents,
    };
    setPresets((current) => [...current, newPreset]);
    return newPreset;
  };

  const handleRenamePreset = (presetId: string, nextName: string) => {
    setPresets((current) =>
      current.map((preset) =>
        preset.id === presetId ? {...preset, name: nextName} : preset
      )
    );
  };

  const handleDeletePreset = (presetId: string) => {
    const target = presets.find((p) => p.id === presetId);
    if (!target || target.isBuiltIn) return;
    const remaining = presets.filter((p) => p.id !== presetId);
    setPresets(remaining);
    if (activePresetId === presetId && remaining.length > 0) {
      setActivePresetId(remaining.some((p) => p.id === 'full') ? 'full' : remaining[0].id);
    }
    toast(`Deleted preset "${target.name}"`);
  };

  const handleResetPreset = (presetId: string) => {
    const baseline = getBuiltInPreset(presetId);
    if (!baseline) return;
    setPresets((current) =>
      current.map((preset) => (preset.id === presetId ? clonePreset(baseline) : preset))
    );
    toast.success(`Reset "${baseline.name}" to default`);
  };

  const handleAddAction = (action: PromptAction) => {
    setActions((current) => [...current, action]);
  };

  const handleUpdateAction = (
    id: string,
    next: Pick<PromptAction, 'label' | 'instruction'>
  ) => {
    setActions((current) =>
      current.map((action) => (action.id === id ? {...action, ...next} : action))
    );
  };

  const handleDeleteAction = (id: string) => {
    const target = actions.find((a) => a.id === id);
    setActions((current) => current.filter((action) => action.id !== id));
    setSelectedActionIds((current) => current.filter((actionId) => actionId !== id));
    if (target) {
      toast(`Deleted "${target.label}"`);
    }
  };

  const handleReorderActions = (next: PromptAction[]) => {
    setActions(next);
  };

  const handleRestoreDefaultActions = () => {
    const existingIds = new Set(actions.map((a) => a.id));
    const missing = DEFAULT_PROMPT_ACTIONS.filter((a) => !existingIds.has(a.id)).map((a) => ({
      ...a,
    }));
    if (missing.length === 0) return;
    setActions((current) => [...current, ...missing]);
    toast.success(
      `Restored ${missing.length} default ${missing.length === 1 ? 'action' : 'actions'}`
    );
  };

  const handlePaste = async () => {
    try {
      if (!navigator.clipboard?.readText) {
        toast('Clipboard paste unavailable', {
          description: 'Paste directly into the prompt field using Ctrl+V or Cmd+V.',
        });
        textareaRef.current?.focus();
        return;
      }
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        toast('Clipboard is empty');
        return;
      }
      setPrompt(text);
      toast.success('Prompt pasted from clipboard');
    } catch {
      toast('Clipboard permission needed', {
        description: 'Click inside the prompt field and press Ctrl+V or Cmd+V.',
      });
      textareaRef.current?.focus();
    }
  };

  const handleSavePrompt = () => {
    const trimmed = prompt.trim();
    if (!trimmed) {
      toast('Type a prompt first to save it.');
      return;
    }
    const existing = savedPrompts.find((entry) => entry.text === trimmed);
    if (existing) {
      toast('Already saved', {
        description: 'This prompt is already in your saved list.',
      });
      return;
    }
    const entry: SavedPrompt = {
      id: `p-${Date.now()}`,
      text: trimmed,
      createdAt: Date.now(),
    };
    setSavedPrompts((current) => [entry, ...current].slice(0, 30));
    toast.success('Prompt saved', {
      description: 'Available anytime offline on this device.',
    });
  };

  const handleSharePrompt = async () => {
    if (!hasFinalPrompt) return;
    const encoded = encodePrompt(finalPrompt, encoding);
    const shareUrl = `${window.location.origin}${window.location.pathname}#q=${encoded}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // Fall through to clipboard copy if share API is blocked (e.g. iframe)
      }
    }

    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setCopiedShare(true);
      toast.success('Share link copied', {
        description: shareUrl.length > 72 ? `${shareUrl.slice(0, 72)}…` : shareUrl,
      });
      window.setTimeout(() => setCopiedShare(false), 1800);
    } else {
      toast.error('Could not copy share link automatically.');
    }
  };

  const handleClearPrompt = () => {
    setPrompt('');
    setSelectedActionIds([]);
    setInputTab('edit');
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const handleConcatAction = (actionId: string) => {
    setSelectedActionIds((current) =>
      current.includes(actionId)
        ? current.filter((id) => id !== actionId)
        : [...current, actionId]
    );
  };

  const handleSelectSingleAction = (actionId: string) => {
    setSelectedActionIds((current) =>
      current.length === 1 && current[0] === actionId ? [] : [actionId]
    );
  };

  const handleLoadPrompt = (text: string) => {
    setPrompt(text);
    setInputTab('edit');
    toast.success('Prompt loaded');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleDeleteSaved = (id: string) => {
    setSavedPrompts((current) => current.filter((item) => item.id !== id));
    toast('Removed from saved prompts');
  };

  const handleEditSavedPrompt = (id: string, nextText: string): boolean => {
    const duplicate = savedPrompts.find((item) => item.id !== id && item.text === nextText);
    if (duplicate) {
      toast('Already saved', {
        description: 'Another saved prompt already matches that text.',
      });
      return false;
    }
    setSavedPrompts((current) =>
      current.map((item) => (item.id === id ? {...item, text: nextText} : item))
    );
    toast.success('Saved prompt updated');
    return true;
  };

  const getUniqueCopyText = (sourceText: string, existingTexts: Set<string>): string => {
    const candidate = `${sourceText} (copy)`;
    if (!existingTexts.has(candidate)) return candidate;
    let index = 2;
    while (existingTexts.has(`${sourceText} (copy ${index})`)) {
      index += 1;
    }
    return `${sourceText} (copy ${index})`;
  };

  const handleDuplicateSavedPrompt = (item: SavedPrompt): SavedPrompt => {
    const existing = new Set(savedPrompts.map((entry) => entry.text));
    const copy: SavedPrompt = {
      id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: getUniqueCopyText(item.text, existing),
      createdAt: Date.now(),
    };
    setSavedPrompts((current) => [copy, ...current].slice(0, 30));
    toast.success('Prompt duplicated');
    return copy;
  };

  const handleClearAllSaved = () => {
    setSavedPrompts([]);
    toast('Cleared saved prompts');
  };

  const handleRecordHistoryWithText = (provider: AIProvider, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const entry: PromptHistoryItem = {
      id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: trimmed,
      providerName: provider.name,
      createdAt: Date.now(),
    };
    // Always store every open event for analysis; PromptHistoryPanel shows only the latest per prompt
    setPromptHistory((current) => [entry, ...current].slice(0, 500));
  };

  const handleRecordHistory = (provider: AIProvider) => {
    handleRecordHistoryWithText(provider, prompt);
  };

  const handleEditHistoryPrompt = (previousText: string, nextText: string): boolean => {
    if (previousText === nextText) return true;
    let updatedCount = 0;
    const updated = promptHistory.map((item) => {
      if (item.text === previousText) {
        updatedCount += 1;
        return {...item, text: nextText};
      }
      return item;
    });
    setPromptHistory(updated);
    toast.success(
      updatedCount > 1 ? `Updated ${updatedCount} history entries` : 'History entry updated'
    );
    return true;
  };

  const handleDuplicateHistoryItem = (item: PromptHistoryItem): PromptHistoryItem => {
    const existing = new Set(promptHistory.map((entry) => entry.text));
    const copy: PromptHistoryItem = {
      id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: getUniqueCopyText(item.text, existing),
      providerName: item.providerName,
      createdAt: Date.now(),
    };
    setPromptHistory((current) => [copy, ...current].slice(0, 500));
    toast.success('History entry duplicated');
    return copy;
  };

  const handleDeleteHistoryItem = (id: string) => {
    setPromptHistory((current) => current.filter((item) => item.id !== id));
    toast('Removed from history');
  };

  const handleClearHistory = () => {
    setPromptHistory([]);
    toast('Cleared prompt history');
  };

  const handleAddCustomProvider = (provider: AIProvider) => {
    setProviders((current) => [...current, provider]);
    if (showOnlyStarred) {
      setShowOnlyStarred(false);
    }
  };

  const handleToggleStar = (id: string) => {
    const target = providers.find((provider) => provider.id === id);
    if (!target) return;

    const nextStarred = !target.starred;
    const updated = providers.map((provider) =>
      provider.id === id ? {...provider, starred: nextStarred} : provider
    );
    setProviders(updated);

    const remainingStarred = updated.filter((p) => Boolean(p.starred)).length;
    if (remainingStarred === 0) {
      setShowOnlyStarred(false);
    }

    toast(
      nextStarred ? `${target.name} starred` : `${target.name} unstarred`,
      {
        description: nextStarred
          ? 'Shown by default when you open promptix.'
          : 'Removed from your default starred view.',
      }
    );
  };

  const handleRemoveProvider = (id: string) => {
    const target = providers.find((p) => p.id === id);
    if (!target) return;

    const updated = providers.filter((provider) => provider.id !== id);
    setProviders(updated);

    const remainingStarred = updated.filter((p) => Boolean(p.starred)).length;
    if (remainingStarred === 0) {
      setShowOnlyStarred(false);
    }

    toast(`Deleted ${target.name}`);
  };

  const handleResetDefaultProviders = () => {
    const existingIds = new Set(providers.map((p) => p.id));
    const missingDefaults = DEFAULT_PROVIDERS.filter((p) => !existingIds.has(p.id)).map((p) => ({
      ...p,
    }));
    if (missingDefaults.length === 0) {
      toast('All default providers are already present');
      return;
    }
    setProviders([...missingDefaults, ...providers]);
    setShowOnlyStarred(false);
    toast.success(
      `Restored ${missingDefaults.length} default ${missingDefaults.length === 1 ? 'provider' : 'providers'}`
    );
  };

  const handleCopyAllLinks = async () => {
    if (!hasFinalPrompt || visibleProviders.length === 0) return;
    const lines = visibleProviders.map(
      (provider) => `${provider.name}: ${buildPromptUrl(provider.urlTemplate, finalPrompt, encoding)}`
    );
    const ok = await copyTextToClipboard(lines.join('\n'));
    if (ok) {
      setCopiedAll(true);
      toast.success(`Copied ${visibleProviders.length} provider ${visibleProviders.length === 1 ? 'link' : 'links'}`);
      window.setTimeout(() => setCopiedAll(false), 1800);
    } else {
      toast.error('Could not copy links automatically.');
    }
  };

  const missingDefaultCount = useMemo(() => {
    const existingIds = new Set(providers.map((p) => p.id));
    return DEFAULT_PROVIDERS.filter((p) => !existingIds.has(p.id)).length;
  }, [providers]);

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-background text-foreground">
      {/* Top Bar: 3 clean zones with centered horizontal preset switcher */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand mark & wordmark */}
          <div className="flex min-w-0 justify-start">
            <button
              type="button"
              onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
              aria-label="promptix"
              className="inline-flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-md text-lg font-bold tracking-tight text-foreground transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BrandLogo className="h-7 w-7 shrink-0" />
              <span className="hidden sm:inline">promptix</span>
            </button>
          </div>

          {/* Zone 2: Horizontal UI preset switcher */}
          <nav
            aria-label="Layout presets"
            className="flex min-w-0 justify-center"
          >
            <div
              role="tablist"
              aria-label="Switch layout preset"
              className="inline-flex max-w-[46vw] items-center gap-0.5 overflow-x-auto rounded-lg bg-secondary p-1 [scrollbar-width:none] sm:max-w-[50vw]"
            >
              {presets.map((preset) => {
                const isActive = preset.id === activePreset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActivePresetId(preset.id)}
                    className={`inline-flex min-h-[30px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors sm:px-3 ${
                      isActive
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {preset.name}
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Zone 3: Layout settings, theme toggle, and install action */}
          <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setLayoutDialogOpen(true)}
              aria-label="Configure layout and presets"
              title="Configure layout and presets"
              className="h-9 w-9 text-muted-foreground hover:text-foreground"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="h-9 w-9 text-muted-foreground hover:text-foreground"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <PWAInstallButton size="sm" className="h-9 px-2.5 sm:px-3" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-12 pt-8 sm:px-6 md:pb-16 md:pt-12 lg:px-8">
        {!layout.hero.visible &&
          !layout.prompt.visible &&
          !layout.providers.visible &&
          !layout.saved.visible &&
          !layout.history.visible && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
                  <SlidersHorizontal className="h-5 w-5" />
                </div>
                <p className="mt-4 text-sm font-semibold text-foreground">
                  No blocks visible in “{activePreset.name}”
                </p>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                  Turn on one or more blocks in layout settings or switch to another preset in the header.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setLayoutDialogOpen(true)}
                  className="mt-5"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  <span>Configure layout</span>
                </Button>
              </CardContent>
            </Card>
          )}

        {/* Main Prompt Composer & Live Links */}
        {(layout.hero.visible || layout.prompt.visible || layout.providers.visible) && (
          <section id="generator" className="min-w-0 scroll-mt-24 space-y-8">
            {layout.hero.visible && <HeroCarousel />}

            {/* Prompt Editor Card */}
            {layout.prompt.visible && (
              <Card className="w-full min-w-0 overflow-hidden">
            <CardContent className="min-w-0 space-y-4 p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {isExtendedPromptMode ? (
                  <div
                    role="tablist"
                    aria-label="Prompt editor view"
                    className="inline-flex items-center gap-1 rounded-lg bg-secondary p-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      id="prompt-tab-edit"
                      aria-selected={effectiveInputTab === 'edit'}
                      aria-controls="prompt-panel-edit"
                      onClick={() => setInputTab('edit')}
                      className={`inline-flex min-h-[30px] cursor-pointer items-center whitespace-nowrap rounded-md px-3 text-xs font-medium transition-colors ${
                        effectiveInputTab === 'edit'
                          ? 'bg-card text-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Prompt
                    </button>
                    <button
                      type="button"
                      role="tab"
                      id="prompt-tab-preview"
                      aria-selected={effectiveInputTab === 'preview'}
                      aria-controls="prompt-panel-preview"
                      onClick={() => setInputTab('preview')}
                      className={`inline-flex min-h-[30px] cursor-pointer items-center whitespace-nowrap rounded-md px-3 text-xs font-medium transition-colors ${
                        effectiveInputTab === 'preview'
                          ? 'bg-card text-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Preview
                    </button>
                  </div>
                ) : (
                  <label htmlFor="prompt-input" className="text-sm font-semibold text-foreground">
                    Prompt text
                  </label>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={handlePaste}>
                    <ClipboardPaste className="h-3.5 w-3.5" />
                    <span>Paste</span>
                  </Button>
                  {isExtendedPromptMode && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleSavePrompt}
                      disabled={!hasRawPrompt}
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" />
                      <span>Save prompt</span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant={copiedShare ? 'accent' : 'outline'}
                    size="sm"
                    onClick={handleSharePrompt}
                    disabled={!hasFinalPrompt}
                  >
                    {copiedShare ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
                    <span>{copiedShare ? 'Link copied' : 'Share'}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleClearPrompt}
                    disabled={!prompt && effectiveActionIds.length === 0}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear</span>
                  </Button>
                </div>
              </div>

              {effectiveInputTab === 'edit' ? (
                <div
                  role={isExtendedPromptMode ? 'tabpanel' : undefined}
                  id="prompt-panel-edit"
                  aria-labelledby={isExtendedPromptMode ? 'prompt-tab-edit' : undefined}
                >
                  <Textarea
                    ref={textareaRef}
                    id="prompt-input"
                    aria-label="Prompt text"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Type or paste your prompt here…"
                    rows={layout.prompt.compact ? 2 : 4}
                    className={`${layout.prompt.compact ? 'min-h-[72px]' : 'min-h-[124px]'} text-base leading-relaxed`}
                  />
                </div>
              ) : (
                <div
                  role="tabpanel"
                  id="prompt-panel-preview"
                  aria-labelledby="prompt-tab-preview"
                  className={`${layout.prompt.compact ? 'min-h-[72px]' : 'min-h-[124px]'} w-full rounded-md border border-input bg-secondary/40 px-3 py-2 text-base leading-relaxed`}
                >
                  {!hasFinalPrompt ? (
                    <p className="text-sm text-muted-foreground">
                      Type a prompt or select an action below to preview the final prompt sent in the link.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {hasRawPrompt && (
                        <p className="whitespace-pre-wrap break-words text-foreground">
                          {prompt.trim()}
                        </p>
                      )}
                      {actionSuffix && (
                        <div className={hasRawPrompt ? 'border-t border-border/70 pt-2.5' : ''}>
                          <p className="mb-1 text-xs font-medium text-muted-foreground">
                            {hasRawPrompt ? 'Actions' : 'Selected actions'}
                          </p>
                          <p className="whitespace-pre-wrap break-words text-foreground">
                            {actionSuffix}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {(showPromptActions || showPromptEncoding || layout.prompt.showStats) && (
                <div
                  className={`flex flex-wrap items-center gap-4 border-t border-border pt-4 ${
                    showPromptActions ? 'justify-between' : 'justify-end'
                  }`}
                >
                  {/* Appendable fast-action buttons: "+" concatenates, label sets single or clears */}
                  {showPromptActions && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-xs font-medium text-muted-foreground">Actions:</span>
                      {actions.map((action) => {
                        const isSelected = selectedActionIds.includes(action.id);
                        const isOnlySelected = isSelected && selectedActionIds.length === 1;
                        return (
                          <div
                            key={action.id}
                            className={`inline-flex min-h-[34px] items-stretch overflow-hidden rounded-lg border transition-colors duration-150 ${
                              isSelected
                                ? 'border-accent-foreground/30 bg-accent text-accent-foreground'
                                : 'border-border bg-secondary text-secondary-foreground'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleConcatAction(action.id)}
                              aria-pressed={isSelected}
                              aria-label={
                                isSelected
                                  ? `Remove ${action.label} action`
                                  : `Append ${action.label} action`
                              }
                              title={
                                isSelected
                                  ? `Remove ${action.label}`
                                  : `Add ${action.label} alongside selected actions`
                              }
                              className={`inline-flex min-w-[30px] cursor-pointer items-center justify-center border-r px-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                                isSelected
                                  ? 'border-accent-foreground/20 hover:bg-accent-foreground/10'
                                  : 'border-border hover:bg-card hover:text-foreground'
                              }`}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSelectSingleAction(action.id)}
                              aria-pressed={isSelected}
                              title={
                                isOnlySelected
                                  ? `Remove ${action.label}`
                                  : `Use only ${action.label}`
                              }
                              className={`inline-flex cursor-pointer items-center whitespace-nowrap px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                                isSelected
                                  ? 'hover:bg-accent-foreground/10'
                                  : 'hover:bg-card hover:text-foreground'
                              }`}
                            >
                              {action.label}
                            </button>
                          </div>
                        );
                      })}
                      <Button
                        type="button"
                        variant="ghost"
                        size={actions.length === 0 ? 'sm' : 'icon'}
                        onClick={() => setManageActionsOpen(true)}
                        aria-label="Manage actions"
                        title="Manage actions"
                        className={
                          actions.length === 0
                            ? 'min-h-[34px] text-muted-foreground hover:text-foreground'
                            : 'h-[34px] w-[34px] text-muted-foreground hover:text-foreground'
                        }
                      >
                        <Settings2 className="h-3.5 w-3.5" />
                        {actions.length === 0 && <span>Manage actions</span>}
                      </Button>
                    </div>
                  )}

                  {/* Space encoding toggle & counts */}
                  {(showPromptEncoding || layout.prompt.showStats) && (
                    <div className="flex flex-wrap items-center gap-4">
                      {showPromptEncoding && (
                        <div
                          role="group"
                          aria-label="URL space encoding"
                          className="inline-flex items-center gap-1 rounded-lg bg-secondary p-1"
                        >
                          <button
                            type="button"
                            onClick={() => setEncoding('plus')}
                            className={`inline-flex min-h-[30px] cursor-pointer items-center rounded-md px-2.5 font-mono text-xs font-medium transition-colors ${
                              encoding === 'plus'
                                ? 'bg-card text-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            + spaces
                          </button>
                          <button
                            type="button"
                            onClick={() => setEncoding('percent')}
                            className={`inline-flex min-h-[30px] cursor-pointer items-center rounded-md px-2.5 font-mono text-xs font-medium transition-colors ${
                              encoding === 'percent'
                                ? 'bg-card text-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            %20
                          </button>
                        </div>
                      )}

                      {layout.prompt.showStats && (
                        <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
                          {wordCount} {wordCount === 1 ? 'word' : 'words'} · {displayCharCount} chars
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
            )}

          {/* Generated Provider Links */}
          {layout.providers.visible && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-foreground">
                  Shareable links
                </h2>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {showOnlyStarred && starredCount > 0
                    ? `Showing ${visibleProviders.length} starred of ${providers.length} ${providers.length === 1 ? 'provider' : 'providers'}`
                    : `${providers.length} ${providers.length === 1 ? 'provider' : 'providers'}${starredCount > 0 ? ` · ${starredCount} starred` : ''}`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {starredCount > 0 && (
                  <div
                    role="group"
                    aria-label="Filter providers"
                    className="inline-flex items-center gap-1 rounded-lg bg-secondary p-1"
                  >
                    <button
                      type="button"
                      onClick={() => setShowOnlyStarred(true)}
                      className={`inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors ${
                        showOnlyStarred
                          ? 'bg-card text-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                      <span>Starred</span>
                      <Badge
                        className={
                          showOnlyStarred
                            ? 'bg-secondary text-foreground'
                            : 'bg-card/80 text-muted-foreground'
                        }
                      >
                        {starredCount}
                      </Badge>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowOnlyStarred(false)}
                      className={`inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors ${
                        !showOnlyStarred
                          ? 'bg-card text-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <span>All</span>
                      <Badge
                        className={
                          !showOnlyStarred
                            ? 'bg-secondary text-foreground'
                            : 'bg-card/80 text-muted-foreground'
                        }
                      >
                        {providers.length}
                      </Badge>
                    </button>
                  </div>
                )}

                {missingDefaultCount > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleResetDefaultProviders}
                    className="min-h-[38px]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restore defaults</span>
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCustomDialogOpen(true)}
                  className="min-h-[38px]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add provider</span>
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleCopyAllLinks}
                  disabled={!hasFinalPrompt || visibleProviders.length === 0}
                  className="min-h-[38px]"
                >
                  {copiedAll ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedAll ? 'Copied all' : 'Copy all'}</span>
                </Button>
              </div>
            </div>

            {providers.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
                    <Link2 className="h-5 w-5" />
                  </div>
                  <p className="mt-4 text-sm font-semibold text-foreground">
                    No providers available
                  </p>
                  <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                    Add a custom URL template using <code className="rounded bg-secondary px-1 py-0.5 font-mono text-foreground">{'{prompt}'}</code> or restore the default providers.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setCustomDialogOpen(true)}
                      className="min-h-[40px]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add provider</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleResetDefaultProviders}
                      className="min-h-[40px]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Restore defaults</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className={`grid min-w-0 gap-4 ${layout.providers.columns === 2 ? 'lg:grid-cols-2' : ''}`}>
                {visibleProviders.map((provider) => (
                  <PromptLinkRow
                    key={provider.id}
                    provider={provider}
                    prompt={finalPrompt}
                    encoding={encoding}
                    hasPrompt={hasFinalPrompt}
                    showUrlPreview={layout.providers.showUrlPreview}
                    onToggleStar={handleToggleStar}
                    onRemove={handleRemoveProvider}
                    onOpen={handleRecordHistory}
                  />
                ))}
              </div>
            )}
          </div>
          )}
        </section>
        )}

        {(layout.hero.visible || layout.prompt.visible || layout.providers.visible) &&
          (layout.saved.visible || layout.history.visible) && <Separator className="my-12" />}

        {/* Saved Prompts & Prompt History */}
        {(layout.saved.visible || layout.history.visible) && (
          <section className="min-w-0">
            <div
              className={`grid min-w-0 items-stretch gap-6 ${
                layout.saved.visible && layout.history.visible ? 'lg:grid-cols-2' : ''
              }`}
            >
              {layout.saved.visible && (
                <div id="saved" className="min-w-0 scroll-mt-24">
                  <SavedPromptsPanel
                    items={savedPrompts}
                    providers={providers}
                    encoding={encoding}
                    showMeta={layout.saved.showMeta}
                    onSelect={handleLoadPrompt}
                    onEdit={handleEditSavedPrompt}
                    onDuplicate={handleDuplicateSavedPrompt}
                    onDelete={handleDeleteSaved}
                    onClearAll={handleClearAllSaved}
                    onOpenWithProvider={handleRecordHistoryWithText}
                  />
                </div>
              )}

              {layout.history.visible && (
                <div id="history" className="min-w-0 scroll-mt-24">
                  <PromptHistoryPanel
                    items={promptHistory}
                    providers={providers}
                    encoding={encoding}
                    showMeta={layout.history.showMeta}
                    onSelect={handleLoadPrompt}
                    onEdit={handleEditHistoryPrompt}
                    onDuplicate={handleDuplicateHistoryItem}
                    onDelete={handleDeleteHistoryItem}
                    onClearAll={handleClearHistory}
                    onOpenWithProvider={handleRecordHistoryWithText}
                  />
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Footer with update check (visible on both mobile and desktop) */}
      <footer className="border-t border-border bg-background">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-muted-foreground sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>promptix · Offline-ready AI prompt link generator</span>
            {sw.lastChecked && (
              <span className="tabular-nums">· Last checked {sw.lastChecked}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {sw.needsRefresh && (
              <Button
                type="button"
                variant="accent"
                size="sm"
                onClick={sw.applyUpdate}
                className="min-h-[36px]"
              >
                Reload update
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={sw.checkForUpdates}
              className="min-h-[36px]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Check for updates</span>
            </Button>
            <a
              href="https://github.com/promptix/promptix"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub repository"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="h-4 w-4 fill-current"
              >
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
              </svg>
              <span>GitHub</span>
            </a>
          </div>
        </div>
      </footer>

      {/* Custom Provider Modal */}
      <CustomProviderDialog
        open={customDialogOpen}
        onClose={() => setCustomDialogOpen(false)}
        onAdd={handleAddCustomProvider}
        samplePrompt={prompt}
        encoding={encoding}
      />

      {/* Manage Actions Modal */}
      <ManageActionsDialog
        open={manageActionsOpen}
        onClose={() => setManageActionsOpen(false)}
        actions={actions}
        onAdd={handleAddAction}
        onUpdate={handleUpdateAction}
        onDelete={handleDeleteAction}
        onReorder={handleReorderActions}
        onRestoreDefaults={handleRestoreDefaultActions}
      />

      {/* Layout & Presets Modal */}
      <LayoutSettingsDialog
        open={layoutDialogOpen}
        onClose={() => setLayoutDialogOpen(false)}
        presets={presets}
        activePresetId={activePreset.id}
        onUpdateComponents={handleUpdatePresetComponents}
        onCreatePreset={handleCreatePreset}
        onRenamePreset={handleRenamePreset}
        onDeletePreset={handleDeletePreset}
        onResetPreset={handleResetPreset}
      />

      {/* Offline status indicator & toast host */}
      <OfflineIndicator />
      <AppToaster isDark={isDark} />
    </div>
  );
}
