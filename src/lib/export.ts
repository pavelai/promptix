import type {PromptHistoryItem, SavedPrompt} from '@/src/lib/providers';

function formatDateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function csvCell(value: unknown): string {
  const str = String(value ?? '');
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], {type: mimeType});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportSavedPromptsJson(items: SavedPrompt[]) {
  const payload = items.map((item) => ({
    id: item.id,
    prompt: item.text,
    createdAt: new Date(item.createdAt).toISOString(),
  }));
  triggerDownload(
    `promptix-saved-prompts-${formatDateStamp()}.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8'
  );
}

export function exportSavedPromptsCsv(items: SavedPrompt[]) {
  const header = ['id', 'prompt', 'createdAt'].map(csvCell).join(',');
  const rows = items.map((item) =>
    [item.id, item.text, new Date(item.createdAt).toISOString()].map(csvCell).join(',')
  );
  triggerDownload(
    `promptix-saved-prompts-${formatDateStamp()}.csv`,
    [header, ...rows].join('\r\n'),
    'text/csv;charset=utf-8'
  );
}

export function exportHistoryJson(items: PromptHistoryItem[]) {
  const payload = items.map((item) => ({
    id: item.id,
    prompt: item.text,
    provider: item.providerName,
    createdAt: new Date(item.createdAt).toISOString(),
  }));
  triggerDownload(
    `promptix-prompt-history-${formatDateStamp()}.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8'
  );
}

export function exportHistoryCsv(items: PromptHistoryItem[]) {
  const header = ['id', 'prompt', 'provider', 'createdAt'].map(csvCell).join(',');
  const rows = items.map((item) =>
    [item.id, item.text, item.providerName, new Date(item.createdAt).toISOString()]
      .map(csvCell)
      .join(',')
  );
  triggerDownload(
    `promptix-prompt-history-${formatDateStamp()}.csv`,
    [header, ...rows].join('\r\n'),
    'text/csv;charset=utf-8'
  );
}
