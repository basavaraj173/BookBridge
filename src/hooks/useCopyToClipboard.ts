import { useCallback, useState } from 'react';
import { useToast } from '../context/ToastContext.tsx';

export function useCopyToClipboard(resetDelayMs = 2000) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const { showToast } = useToast();

  const copyText = useCallback(
    async (text: string, label = 'Details', key = 'default') => {
      if (!text) {
        showToast('Nothing available to copy.', 'error');
        return false;
      }

      let succeeded = false;

      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(text);
          succeeded = true;
        }
      } catch {
        succeeded = false;
      }

      // Fallback for restricted iframe or non-secure clipboard permissions
      if (!succeeded) {
        try {
          const textarea = document.createElement('textarea');
          textarea.value = text;
          textarea.setAttribute('readonly', '');
          textarea.style.position = 'fixed';
          textarea.style.left = '-9999px';
          textarea.style.opacity = '0';
          document.body.appendChild(textarea);
          textarea.select();
          textarea.setSelectionRange(0, textarea.value.length);
          succeeded = document.execCommand('copy');
          document.body.removeChild(textarea);
        } catch {
          succeeded = false;
        }
      }

      if (succeeded) {
        setCopiedKey(key);
        showToast(`${label} copied to clipboard.`, 'success');
        window.setTimeout(() => {
          setCopiedKey((current) => (current === key ? null : current));
        }, resetDelayMs);
        return true;
      }

      showToast('Clipboard access was blocked by the browser.', 'error');
      return false;
    },
    [resetDelayMs, showToast]
  );

  return { copiedKey, copyText };
}
