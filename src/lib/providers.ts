export type SpaceEncoding = 'plus' | 'percent';

export interface AIProvider {
  id: string;
  name: string;
  domain: string;
  urlTemplate: string;
  note?: string;
  isCustom?: boolean;
  starred?: boolean;
}

export interface SavedPrompt {
  id: string;
  text: string;
  createdAt: number;
}

export interface PromptHistoryItem {
  id: string;
  text: string;
  providerName: string;
  createdAt: number;
}

export const DEFAULT_PROVIDERS: AIProvider[] = [
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    domain: 'chatgpt.com',
    urlTemplate: 'https://chatgpt.com/?q={prompt}',
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    domain: 'perplexity.ai',
    urlTemplate: 'https://www.perplexity.ai/search?q={prompt}',
  },
  {
    id: 'google-aistudio',
    name: 'Google AI Studio',
    domain: 'aistudio.google.com',
    urlTemplate: 'https://aistudio.google.com/prompts/new_chat?prompt={prompt}',
  },
  {
    id: 'copilot',
    name: 'Copilot',
    domain: 'copilot.microsoft.com',
    urlTemplate: 'https://copilot.microsoft.com/?q={prompt}',
  },
  {
    id: 'mistral',
    name: 'Mistral',
    domain: 'chat.mistral.ai',
    urlTemplate: 'https://chat.mistral.ai/chat?q={prompt}',
  },
  {
    id: 'huggingface',
    name: 'HuggingFace',
    domain: 'huggingface.co',
    urlTemplate: 'https://huggingface.co/chat?q={prompt}',
  },
];

export interface PromptAction {
  id: string;
  label: string;
  instruction: string;
}

export const DEFAULT_PROMPT_ACTIONS: PromptAction[] = [
  {
    id: 'summarize',
    label: 'Summarize',
    instruction: 'Summarize the key takeaways concisely.',
  },
  {
    id: 'explain-simply',
    label: 'Explain simply',
    instruction: 'Explain this in simple, everyday language.',
  },
  {
    id: 'code-review',
    label: 'Code review',
    instruction: 'Review this for bugs, edge cases, and readability.',
  },
  {
    id: 'draft-email',
    label: 'Draft email',
    instruction: 'Format the response as a clear, polite email.',
  },
];

export function composeFinalPrompt(
  prompt: string,
  selectedActionIds: string[],
  actions: PromptAction[] = DEFAULT_PROMPT_ACTIONS
): string {
  const base = prompt.trim();
  const instructions = selectedActionIds
    .map((id) => actions.find((action) => action.id === id)?.instruction)
    .filter((text): text is string => Boolean(text));
  if (instructions.length === 0) return base;
  const suffix = instructions.join(' ');
  if (!base) return suffix;
  return `${base}\n\n${suffix}`;
}

export function encodePrompt(prompt: string, encoding: SpaceEncoding): string {
  const trimmed = prompt.trim();
  if (!trimmed) return '';
  if (encoding === 'plus') {
    return new URLSearchParams({q: trimmed}).toString().slice(2);
  }
  return encodeURIComponent(trimmed);
}

export function buildPromptUrl(
  template: string,
  prompt: string,
  encoding: SpaceEncoding
): string {
  const encoded = encodePrompt(prompt, encoding);
  if (template.includes('{prompt}')) {
    return template.replace(/\{prompt\}/g, encoded);
  }
  const separator = template.includes('?') ? '&' : '?';
  return `${template}${separator}q=${encoded}`;
}

export function extractDomain(template: string): string {
  try {
    const normalized = template.replace(/\{prompt\}/g, 'test');
    return new URL(normalized).hostname.replace(/^www\./, '');
  } catch {
    return 'custom url';
  }
}

export function isValidHttpUrlTemplate(template: string): boolean {
  const cleaned = template.trim();
  if (!cleaned) return false;
  try {
    const parsed = new URL(cleaned.replace(/\{prompt\}/g, 'hello'));
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
