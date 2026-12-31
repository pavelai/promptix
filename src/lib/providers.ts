export type SpaceEncoding = 'plus' | 'percent';

export interface AIProvider {
  id: string;
  name: string;
  domain: string;
  urlTemplate: string;
  note?: string;
  isCustom?: boolean;
}

export interface SavedPrompt {
  id: string;
  text: string;
  createdAt: number;
}

export const DEFAULT_PROVIDERS: AIProvider[] = [
  {
    id: 'gemini',
    name: 'Gemini',
    domain: 'gemini.google.com',
    urlTemplate: 'https://gemini.google.com/app?q={prompt}',
    note: 'Default query format',
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    domain: 'chatgpt.com',
    urlTemplate: 'https://chatgpt.com/?q={prompt}',
    note: 'Supports ?q= prefill',
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    domain: 'perplexity.ai',
    urlTemplate: 'https://www.perplexity.ai/search?q={prompt}',
    note: 'Supports ?q= search',
  },
  {
    id: 'claude',
    name: 'Claude',
    domain: 'claude.ai',
    urlTemplate: 'https://claude.ai/new?q={prompt}',
    note: 'Prefill may vary by version',
  },
  {
    id: 'grok',
    name: 'Grok',
    domain: 'grok.com',
    urlTemplate: 'https://grok.com/?q={prompt}',
    note: 'Prefill may vary by version',
  },
  {
    id: 'copilot',
    name: 'Copilot',
    domain: 'copilot.microsoft.com',
    urlTemplate: 'https://copilot.microsoft.com/?q={prompt}',
    note: 'Prefill may vary by version',
  },
];

export const PROMPT_PRESETS: Array<{label: string; text: string}> = [
  {label: 'Hello World', text: 'Hello World'},
  {
    label: 'Summarize',
    text: 'Summarize the key takeaways from this topic in five concise bullet points.',
  },
  {
    label: 'Explain simply',
    text: 'Explain how service workers enable offline web apps using a simple everyday analogy.',
  },
  {
    label: 'Code review',
    text: 'Review the following TypeScript function for edge cases, readability, and performance.',
  },
  {
    label: 'Draft email',
    text: 'Draft a clear, polite follow-up email sharing the project timeline and next steps.',
  },
];

export function encodePrompt(prompt: string, encoding: SpaceEncoding): string {
  const trimmed = prompt.trim();
  if (!trimmed) return '';
  if (encoding === 'plus') {
    // URLSearchParams encodes spaces as '+', matching e.g. ?q=Hello+World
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
