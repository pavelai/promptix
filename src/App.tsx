import {useEffect, useMemo, useRef, useState} from 'react';
import {
  BookmarkPlus,
  Check,
  ClipboardPaste,
  Copy,
  Link2,
  Moon,
  Plus,
  ShieldCheck,
  Sun,
  Trash2,
  Bookmark,
} from 'lucide-react';
import {CustomProviderDialog} from '@/src/components/CustomProviderDialog';
import {OfflineIndicator} from '@/src/components/OfflineIndicator';
import {PWAInstallButton} from '@/src/components/PWAInstallButton';
import {PWAReadinessCard} from '@/src/components/PWAReadinessCard';
import {PromptLinkRow} from '@/src/components/PromptLinkRow';
import {SavedPromptsPanel} from '@/src/components/SavedPromptsPanel';
import {Button} from '@/src/components/ui/button';
import {Card, CardContent} from '@/src/components/ui/card';
import {Separator} from '@/src/components/ui/separator';
import {AppToaster} from '@/src/components/ui/sonner';
import {Textarea} from '@/src/components/ui/textarea';
import {useServiceWorker} from '@/src/hooks/useServiceWorker';
import {useTheme} from '@/src/hooks/useTheme';
import {copyTextToClipboard} from '@/src/lib/clipboard';
import {
  DEFAULT_PROVIDERS,
  PROMPT_PRESETS,
  buildPromptUrl,
  type AIProvider,
  type SavedPrompt,
  type SpaceEncoding,
} from '@/src/lib/providers';
import {toast} from 'sonner';

const PROMPT_STORAGE_KEY = 'promptix-draft-prompt';
const ENCODING_STORAGE_KEY = 'promptix-space-encoding';
const SAVED_PROMPTS_KEY = 'promptix-saved-prompts';
const CUSTOM_PROVIDERS_KEY = 'promptix-custom-providers';

const navLinks = [
  {href: '#generator', label: 'Generator', Icon: Link2},
  {href: '#saved', label: 'Saved', Icon: Bookmark},
  {href: '#offline', label: 'Offline', Icon: ShieldCheck},
];

export default function App() {
  const {isDark, toggleTheme} = useTheme();
  const sw = useServiceWorker();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [prompt, setPrompt] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(PROMPT_STORAGE_KEY);
      return saved !== null ? saved : 'Hello World';
    } catch {
      return 'Hello World';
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

  const [customProviders, setCustomProviders] = useState<AIProvider[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_PROVIDERS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as AIProvider[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [customDialogOpen, setCustomDialogOpen] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);

  const allProviders = useMemo(
    () => [...DEFAULT_PROVIDERS, ...customProviders],
    [customProviders]
  );

  const hasPrompt = prompt.trim().length > 0;
  const wordCount = useMemo(() => {
    const trimmed = prompt.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [prompt]);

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
      localStorage.setItem(CUSTOM_PROVIDERS_KEY, JSON.stringify(customProviders));
    } catch {
      // Ignore storage quota errors
    }
  }, [customProviders]);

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

  const handleClearPrompt = () => {
    setPrompt('');
    textareaRef.current?.focus();
  };

  const handleLoadPrompt = (text: string) => {
    setPrompt(text);
    toast.success('Prompt loaded');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleDeleteSaved = (id: string) => {
    setSavedPrompts((current) => current.filter((item) => item.id !== id));
    toast('Removed from saved prompts');
  };

  const handleClearAllSaved = () => {
    setSavedPrompts([]);
    toast('Cleared saved prompts');
  };

  const handleAddCustomProvider = (provider: AIProvider) => {
    setCustomProviders((current) => [...current, provider]);
  };

  const handleRemoveCustomProvider = (id: string) => {
    setCustomProviders((current) => current.filter((provider) => provider.id !== id));
    toast('Custom provider removed');
  };

  const handleCopyAllLinks = async () => {
    if (!hasPrompt) return;
    const lines = allProviders.map(
      (provider) => `${provider.name}: ${buildPromptUrl(provider.urlTemplate, prompt, encoding)}`
    );
    const ok = await copyTextToClipboard(lines.join('\n'));
    if (ok) {
      setCopiedAll(true);
      toast.success(`Copied ${allProviders.length} provider links`);
      window.setTimeout(() => setCopiedAll(false), 1800);
    } else {
      toast.error('Could not copy links automatically.');
    }
  };

  return (
    <div className="min-h-dvh bg-background text-foreground">
      {/* Top Bar: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#generator"
            className="whitespace-nowrap shrink-0 text-lg font-bold tracking-tight text-foreground transition-opacity hover:opacity-80"
          >
            promptix
          </a>

          {/* Zone 2: Concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="whitespace-nowrap shrink-0 transition-colors hover:text-foreground"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex shrink-0 items-center">
            <PWAInstallButton size="sm" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6 md:pb-16 md:pt-12 lg:px-8">
        {/* Main Prompt Composer & Live Links */}
        <section id="generator" className="scroll-mt-24 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <h1
                className="text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl"
                style={{textWrap: 'balance'}}
              >
                Generate AI prompt links
              </h1>
              <p className="max-w-[60ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
                Write your prompt once, then copy or open a ready-to-use link for any AI provider. Works fully offline.
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-h-[40px]"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
            </Button>
          </div>

          {/* Prompt Editor Card */}
          <Card>
            <CardContent className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label htmlFor="prompt-input" className="text-sm font-semibold text-foreground">
                  Prompt text
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={handlePaste}>
                    <ClipboardPaste className="h-3.5 w-3.5" />
                    <span>Paste</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleSavePrompt}
                    disabled={!hasPrompt}
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    <span>Save prompt</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleClearPrompt}
                    disabled={!prompt}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear</span>
                  </Button>
                </div>
              </div>

              <Textarea
                ref={textareaRef}
                id="prompt-input"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Type or paste your prompt here (e.g. Hello World)…"
                rows={4}
                className="min-h-[124px] text-base leading-relaxed"
              />

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
                {/* Interactive quick-fill presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-xs font-medium text-muted-foreground">Try:</span>
                  {PROMPT_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setPrompt(preset.text)}
                      className="inline-flex min-h-[34px] cursor-pointer items-center whitespace-nowrap rounded-lg bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground transition-colors duration-150 hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* Space encoding toggle & counts */}
                <div className="flex flex-wrap items-center gap-4">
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

                  <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
                    {wordCount} {wordCount === 1 ? 'word' : 'words'} · {prompt.length} chars
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Generated Provider Links */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-foreground">
                  Shareable links
                </h2>
                <p className="text-xs text-muted-foreground">
                  {allProviders.length} providers · Updates automatically as you edit the prompt
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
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
                  disabled={!hasPrompt}
                  className="min-h-[38px]"
                >
                  {copiedAll ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedAll ? 'Copied all' : 'Copy all'}</span>
                </Button>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              {allProviders.map((provider) => (
                <PromptLinkRow
                  key={provider.id}
                  provider={provider}
                  prompt={prompt}
                  encoding={encoding}
                  hasPrompt={hasPrompt}
                  onRemoveCustom={handleRemoveCustomProvider}
                />
              ))}
            </div>
          </div>
        </section>

        <Separator className="my-12" />

        {/* Saved Prompts & Offline Readiness */}
        <section id="saved" className="scroll-mt-24">
          <div className="grid items-stretch gap-6 lg:grid-cols-2">
            <SavedPromptsPanel
              items={savedPrompts}
              onSelect={handleLoadPrompt}
              onDelete={handleDeleteSaved}
              onClearAll={handleClearAllSaved}
            />

            <div id="offline" className="scroll-mt-24">
              <PWAReadinessCard
                workerState={sw.workerState}
                offlineReady={sw.offlineReady}
                needsRefresh={sw.needsRefresh}
                lastChecked={sw.lastChecked}
                onCheckUpdates={sw.checkForUpdates}
                onApplyUpdate={sw.applyUpdate}
              />
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="hidden border-t border-border bg-background md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-6 text-xs text-muted-foreground lg:px-8">
          <span>promptix · Offline-ready AI prompt link generator</span>
          <div className="flex items-center gap-5">
            <a href="#generator" className="transition-colors hover:text-foreground">Generator</a>
            <a href="#saved" className="transition-colors hover:text-foreground">Saved</a>
            <a href="#offline" className="transition-colors hover:text-foreground">Offline</a>
          </div>
        </div>
      </footer>

      {/* Compact Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="pb-safe fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-background/90 backdrop-blur-md md:hidden"
      >
        <div className="grid h-14 grid-cols-3 items-center">
          {navLinks.map(({href, label, Icon}) => (
            <a
              key={href}
              href={href}
              className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-muted-foreground transition-colors active:text-foreground"
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </a>
          ))}
        </div>
      </nav>

      {/* Custom Provider Modal */}
      <CustomProviderDialog
        open={customDialogOpen}
        onClose={() => setCustomDialogOpen(false)}
        onAdd={handleAddCustomProvider}
        samplePrompt={prompt}
        encoding={encoding}
      />

      {/* Offline status indicator & toast host */}
      <OfflineIndicator />
      <AppToaster isDark={isDark} />
    </div>
  );
}
