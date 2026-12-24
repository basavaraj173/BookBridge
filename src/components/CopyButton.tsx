import { Check, Copy } from 'lucide-react';
import { useCopyToClipboard } from '../hooks/useCopyToClipboard.ts';

interface CopyButtonProps {
  text: string;
  label?: string;
  buttonText?: string;
  copyKey?: string;
  variant?: 'default' | 'subtle' | 'icon';
  className?: string;
}

export function CopyButton({
  text,
  label = 'Text',
  buttonText = 'Copy',
  copyKey = 'default',
  variant = 'default',
  className = '',
}: CopyButtonProps) {
  const { copiedKey, copyText } = useCopyToClipboard();
  const isCopied = copiedKey === copyKey;

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void copyText(text, label, copyKey);
        }}
        title={isCopied ? 'Copied!' : `Copy ${label}`}
        aria-label={isCopied ? 'Copied!' : `Copy ${label}`}
        className={`inline-flex items-center gap-1.5 rounded-DEFAULT px-2 py-1 font-label text-label-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary ${
          isCopied
            ? 'bg-light-secondary-container text-light-on-secondary-container'
            : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary'
        } ${className}`}
      >
        {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
        <span>{isCopied ? 'Copied!' : buttonText}</span>
      </button>
    );
  }

  const baseStyles =
    variant === 'subtle'
      ? isCopied
        ? 'border-light-secondary bg-light-secondary-container text-light-on-secondary-container'
        : 'border-light-outline-variant bg-light-surface-container-lowest text-light-primary hover:bg-light-surface-container-low'
      : isCopied
        ? 'border-light-secondary bg-light-secondary text-light-on-secondary'
        : 'border-light-outline-variant bg-light-surface-container-low text-light-primary hover:bg-light-surface-container';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void copyText(text, label, copyKey);
      }}
      className={`inline-flex items-center justify-center gap-2 rounded-DEFAULT border px-3.5 py-2 font-label text-label-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary ${baseStyles} ${className}`}
    >
      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{isCopied ? 'Copied!' : buttonText}</span>
    </button>
  );
}
