import {useState, type FormEvent} from 'react';
import {Plus} from 'lucide-react';
import {Button} from '@/src/components/ui/button';
import {ModalDialog} from '@/src/components/ui/dialog';
import {Input} from '@/src/components/ui/input';
import {
  buildPromptUrl,
  extractDomain,
  isValidHttpUrlTemplate,
  type AIProvider,
  type SpaceEncoding,
} from '@/src/lib/providers';
import {toast} from 'sonner';

export function CustomProviderDialog({
  open,
  onClose,
  onAdd,
  samplePrompt,
  encoding,
}: {
  open: boolean;
  onClose: () => void;
  onAdd: (provider: AIProvider) => void;
  samplePrompt: string;
  encoding: SpaceEncoding;
}) {
  const [name, setName] = useState('');
  const [urlTemplate, setUrlTemplate] = useState('https://example.com/app?q={prompt}');
  const [error, setError] = useState<string | null>(null);

  const previewText = samplePrompt.trim() || 'summarize this topic';
  const validUrl = isValidHttpUrlTemplate(urlTemplate);
  const previewUrl = validUrl ? buildPromptUrl(urlTemplate.trim(), previewText, encoding) : '';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanedName = name.trim();
    const cleanedUrl = urlTemplate.trim();

    if (!cleanedName) {
      setError('Enter a provider name.');
      return;
    }
    if (!isValidHttpUrlTemplate(cleanedUrl)) {
      setError('Enter a valid http:// or https:// URL template.');
      return;
    }

    const templateWithPlaceholder = cleanedUrl.includes('{prompt}')
      ? cleanedUrl
      : `${cleanedUrl}${cleanedUrl.includes('?') ? '&' : '?'}q={prompt}`;

    const provider: AIProvider = {
      id: `custom-${Date.now()}`,
      name: cleanedName,
      domain: extractDomain(templateWithPlaceholder),
      urlTemplate: templateWithPlaceholder,
      note: 'Custom provider',
      isCustom: true,
    };

    onAdd(provider);
    setName('');
    setUrlTemplate('https://example.com/app?q={prompt}');
    setError(null);
    onClose();
    toast.success(`Added ${cleanedName}`, {
      description: 'Saved locally for offline use.',
    });
  };

  return (
    <ModalDialog
      open={open}
      onClose={() => {
        setError(null);
        onClose();
      }}
      title="Add custom provider"
      description="Use {prompt} where the encoded prompt text should be inserted. If omitted, ?q={prompt} is appended automatically."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="custom-provider-name" className="text-sm font-medium text-foreground">
            Provider name
          </label>
          <Input
            id="custom-provider-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. Mistral Le Chat"
            maxLength={40}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="custom-provider-url" className="text-sm font-medium text-foreground">
            URL template
          </label>
          <Input
            id="custom-provider-url"
            value={urlTemplate}
            onChange={(e) => {
              setUrlTemplate(e.target.value);
              if (error) setError(null);
            }}
            placeholder="https://example.com/app?q={prompt}"
            className="font-mono text-xs"
          />
        </div>

        {validUrl && (
          <div className="min-w-0 space-y-1 overflow-x-auto rounded-xl bg-secondary p-3 [scrollbar-width:thin]">
            <p className="text-xs font-medium text-muted-foreground">Live preview</p>
            <p className="whitespace-nowrap font-mono text-xs text-foreground">
              {previewUrl}
            </p>
          </div>
        )}

        {error && (
          <p className="text-xs font-medium text-destructive" role="alert">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setError(null);
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button type="submit">
            <Plus className="h-4 w-4" />
            <span>Add provider</span>
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}
