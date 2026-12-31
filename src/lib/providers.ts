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

export const DEFAULT_PROVIDERS: AIProvider[] = [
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
    id: 'google-aistudio',
    name: 'Google AI Studio',
    domain: 'aistudio.google.com',
    urlTemplate: 'https://aistudio.google.com/prompts/new_chat?prompt={prompt}',
    note: 'Native ?prompt= prefill',
  },
  {
    id: 'copilot',
    name: 'Copilot',
    domain: 'copilot.microsoft.com',
    urlTemplate: 'https://copilot.microsoft.com/?q={prompt}',
    note: 'Prefill may vary by version',
  },
  {
    id: 'mistral',
    name: 'Mistral',
    domain: 'chat.mistral.ai',
    urlTemplate: 'https://chat.mistral.ai/chat?q={prompt}',
    note: 'No native ?q= prefill (requires extension)',
  },
  {
    id: 'huggingface',
    name: 'HuggingFace',
    domain: 'huggingface.co',
    urlTemplate: 'https://huggingface.co/chat?q={prompt}',
    note: 'Supports ?q= prefill',
  },
];

export const PROMPT_PRESETS: Array<{label: string; text: string}> = [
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
