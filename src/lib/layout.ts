export interface HeroBlockConfig {
  visible: boolean;
}

export type PromptInputMode = 'simple' | 'extended';

export interface PromptInputBlockConfig {
  visible: boolean;
  mode: PromptInputMode;
  compact: boolean;
  showActions: boolean;
  showEncoding: boolean;
  showStats: boolean;
}

export interface ProvidersListBlockConfig {
  visible: boolean;
  columns: 1 | 2;
  showUrlPreview: boolean;
}

export interface SavedPromptsBlockConfig {
  visible: boolean;
  showMeta: boolean;
}

export interface PromptHistoryBlockConfig {
  visible: boolean;
  showMeta: boolean;
}

export interface LayoutComponentsConfig {
  hero: HeroBlockConfig;
  prompt: PromptInputBlockConfig;
  providers: ProvidersListBlockConfig;
  saved: SavedPromptsBlockConfig;
  history: PromptHistoryBlockConfig;
}

export type LayoutBlockKey = keyof LayoutComponentsConfig;

export interface LayoutPreset {
  id: string;
  name: string;
  isBuiltIn?: boolean;
  components: LayoutComponentsConfig;
}

export const LAYOUT_PRESETS_KEY = 'promptix-layout-presets';
export const ACTIVE_PRESET_KEY = 'promptix-active-preset-id';
const LIGHT_HERO_MIGRATION_KEY = 'promptix-layout-light-hero-v1';
const PROMPT_MODE_MIGRATION_KEY = 'promptix-layout-prompt-mode-v1';

export const DEFAULT_LIGHT_PRESET: LayoutPreset = {
  id: 'light',
  name: 'Light',
  isBuiltIn: true,
  components: {
    hero: {visible: true},
    prompt: {
      visible: true,
      mode: 'simple',
      compact: false,
      showActions: false,
      showEncoding: false,
      showStats: true,
    },
    providers: {
      visible: true,
      columns: 2,
      showUrlPreview: true,
    },
    saved: {visible: false, showMeta: true},
    history: {visible: false, showMeta: true},
  },
};

export const DEFAULT_FULL_PRESET: LayoutPreset = {
  id: 'full',
  name: 'Full',
  isBuiltIn: true,
  components: {
    hero: {visible: true},
    prompt: {
      visible: true,
      mode: 'extended',
      compact: false,
      showActions: true,
      showEncoding: true,
      showStats: true,
    },
    providers: {
      visible: true,
      columns: 2,
      showUrlPreview: true,
    },
    saved: {visible: true, showMeta: true},
    history: {visible: true, showMeta: true},
  },
};

export const DEFAULT_PRESETS: LayoutPreset[] = [
  DEFAULT_LIGHT_PRESET,
  DEFAULT_FULL_PRESET,
];

export function cloneComponentsConfig(source: LayoutComponentsConfig): LayoutComponentsConfig {
  return {
    hero: {...source.hero},
    prompt: {...source.prompt},
    providers: {...source.providers},
    saved: {...source.saved},
    history: {...source.history},
  };
}

export function clonePreset(preset: LayoutPreset): LayoutPreset {
  return {
    ...preset,
    components: cloneComponentsConfig(preset.components),
  };
}

export function getBuiltInPreset(id: string): LayoutPreset | undefined {
  return DEFAULT_PRESETS.find((preset) => preset.id === id);
}

export function isPresetModifiedFromDefault(preset: LayoutPreset): boolean {
  const baseline = getBuiltInPreset(preset.id);
  if (!baseline) return false;
  return (
    preset.name !== baseline.name ||
    JSON.stringify(preset.components) !== JSON.stringify(baseline.components)
  );
}

function normalizeComponents(
  raw: Partial<LayoutComponentsConfig> | undefined,
  fallback: LayoutComponentsConfig
): LayoutComponentsConfig {
  return {
    hero: {
      visible: typeof raw?.hero?.visible === 'boolean' ? raw.hero.visible : fallback.hero.visible,
    },
    prompt: {
      visible:
        typeof raw?.prompt?.visible === 'boolean' ? raw.prompt.visible : fallback.prompt.visible,
      mode:
        raw?.prompt?.mode === 'simple' || raw?.prompt?.mode === 'extended'
          ? raw.prompt.mode
          : fallback.prompt.mode,
      compact:
        typeof raw?.prompt?.compact === 'boolean' ? raw.prompt.compact : fallback.prompt.compact,
      showActions:
        typeof raw?.prompt?.showActions === 'boolean'
          ? raw.prompt.showActions
          : fallback.prompt.showActions,
      showEncoding:
        typeof raw?.prompt?.showEncoding === 'boolean'
          ? raw.prompt.showEncoding
          : fallback.prompt.showEncoding,
      showStats:
        typeof raw?.prompt?.showStats === 'boolean'
          ? raw.prompt.showStats
          : fallback.prompt.showStats,
    },
    providers: {
      visible:
        typeof raw?.providers?.visible === 'boolean'
          ? raw.providers.visible
          : fallback.providers.visible,
      columns: raw?.providers?.columns === 1 ? 1 : raw?.providers?.columns === 2 ? 2 : fallback.providers.columns,
      showUrlPreview:
        typeof raw?.providers?.showUrlPreview === 'boolean'
          ? raw.providers.showUrlPreview
          : fallback.providers.showUrlPreview,
    },
    saved: {
      visible:
        typeof raw?.saved?.visible === 'boolean' ? raw.saved.visible : fallback.saved.visible,
      showMeta:
        typeof raw?.saved?.showMeta === 'boolean' ? raw.saved.showMeta : fallback.saved.showMeta,
    },
    history: {
      visible:
        typeof raw?.history?.visible === 'boolean' ? raw.history.visible : fallback.history.visible,
      showMeta:
        typeof raw?.history?.showMeta === 'boolean'
          ? raw.history.showMeta
          : fallback.history.showMeta,
    },
  };
}

export function loadInitialPresets(): LayoutPreset[] {
  try {
    const raw = localStorage.getItem(LAYOUT_PRESETS_KEY);
    if (!raw) return DEFAULT_PRESETS.map(clonePreset);
    const parsed = JSON.parse(raw) as Array<Partial<LayoutPreset>>;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_PRESETS.map(clonePreset);
    }

    const normalized: LayoutPreset[] = [];
    for (const item of parsed) {
      if (!item || typeof item.id !== 'string' || typeof item.name !== 'string') continue;
      const builtIn = getBuiltInPreset(item.id);
      const fallbackComponents = builtIn?.components ?? DEFAULT_FULL_PRESET.components;
      normalized.push({
        id: item.id,
        name: item.name.trim() || builtIn?.name || 'Preset',
        isBuiltIn: Boolean(builtIn),
        components: normalizeComponents(item.components, fallbackComponents),
      });
    }

    // Ensure both built-in presets always exist
    if (!normalized.some((p) => p.id === 'light')) {
      normalized.unshift(clonePreset(DEFAULT_LIGHT_PRESET));
    }
    if (!normalized.some((p) => p.id === 'full')) {
      const lightIndex = normalized.findIndex((p) => p.id === 'light');
      normalized.splice(lightIndex + 1, 0, clonePreset(DEFAULT_FULL_PRESET));
    }

    // One-time migration: turn HintsBlock (hero) back on in the Light preset
    try {
      if (!localStorage.getItem(LIGHT_HERO_MIGRATION_KEY)) {
        const lightPreset = normalized.find((p) => p.id === 'light');
        if (lightPreset) {
          lightPreset.components.hero.visible = true;
        }
        localStorage.setItem(LIGHT_HERO_MIGRATION_KEY, '1');
      }
    } catch {
      // Ignore storage errors
    }

    // One-time migration: set Light preset prompt block to Simple mode (no actions, preview, or spaces toggle)
    try {
      if (!localStorage.getItem(PROMPT_MODE_MIGRATION_KEY)) {
        const lightPreset = normalized.find((p) => p.id === 'light');
        if (lightPreset) {
          lightPreset.components.prompt.mode = 'simple';
          lightPreset.components.prompt.showActions = false;
          lightPreset.components.prompt.showEncoding = false;
        }
        const fullPreset = normalized.find((p) => p.id === 'full');
        if (fullPreset) {
          fullPreset.components.prompt.mode = 'extended';
        }
        localStorage.setItem(PROMPT_MODE_MIGRATION_KEY, '1');
      }
    } catch {
      // Ignore storage errors
    }

    return normalized;
  } catch {
    return DEFAULT_PRESETS.map(clonePreset);
  }
}

export function loadInitialActivePresetId(presets: LayoutPreset[]): string {
  try {
    const stored = localStorage.getItem(ACTIVE_PRESET_KEY);
    if (stored && presets.some((preset) => preset.id === stored)) {
      return stored;
    }
  } catch {
    // Ignore storage errors
  }
  return presets.some((p) => p.id === 'full') ? 'full' : presets[0].id;
}
