import {useEffect, useRef, useState} from 'react';
import {Check, Copy, Download} from 'lucide-react';
import QRCode from 'qrcode';
import {Button} from '@/src/components/ui/button';
import {ModalDialog} from '@/src/components/ui/dialog';
import {copyTextToClipboard} from '@/src/lib/clipboard';
import {toast} from 'sonner';

function toFileSlug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'promptix'
  );
}

export function QRCodeDialog({
  open,
  onClose,
  url,
  providerName,
  providerDomain,
}: {
  open: boolean;
  onClose: () => void;
  url: string;
  providerName: string;
  providerDomain: string;
}) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open || !url) {
      setDataUrl(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setError(null);

    QRCode.toDataURL(url, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((generated) => {
        if (!cancelled) {
          setDataUrl(generated);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDataUrl(null);
          setError('This link is too long to encode into a QR code. Shorten your prompt and try again.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, url]);

  const handleCopy = async () => {
    if (!url) return;
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopied(true);
      toast.success(`Copied ${providerName} link`);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Could not copy automatically');
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={`QR code · ${providerName}`}
      description={providerDomain}
      className="max-w-sm"
    >
      <div className="space-y-4">
        <div className="flex min-h-[248px] items-center justify-center rounded-2xl border border-border bg-secondary/40 p-4">
          {error ? (
            <p className="max-w-[260px] text-center text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : dataUrl ? (
            <div className="rounded-xl bg-white p-3 shadow-sm">
              <img
                src={dataUrl}
                alt={`QR code for ${providerName} prompt link`}
                className="h-52 w-52 select-none"
              />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Generating QR code…</p>
          )}
        </div>

        <div className="w-full min-w-0 overflow-x-auto rounded-xl bg-secondary px-3 py-2 [scrollbar-width:thin]">
          <code className="block whitespace-nowrap font-mono text-xs text-foreground">
            {url}
          </code>
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant={copied ? 'accent' : 'default'} onClick={handleCopy}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </Button>
          {dataUrl && (
            <a
              href={dataUrl}
              download={`${toFileSlug(providerName)}-prompt-qr.png`}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 whitespace-nowrap rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Download className="h-4 w-4" />
              <span>Download PNG</span>
            </a>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
