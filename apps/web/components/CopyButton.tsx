'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CopyButtonProps {
  text: string;
  label: string;
  copiedLabel: string;
  onCopied?: () => void;
}

export function CopyButton({ text, label, copiedLabel, onCopied }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onCopied?.();
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable — silently no-op
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? copiedLabel : label}
      className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-full border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-4 py-2 text-sm font-medium transition hover:bg-[rgb(var(--muted))]"
    >
      {copied ? (
        <>
          <Check size={14} aria-hidden="true" className="text-green-600" />
          {copiedLabel}
        </>
      ) : (
        <>
          <Copy size={14} aria-hidden="true" />
          {label}
        </>
      )}
    </button>
  );
}
