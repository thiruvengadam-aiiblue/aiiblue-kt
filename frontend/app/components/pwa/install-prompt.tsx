'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const DISMISSED_KEY = 'aiikt-install-dismissed';

type InstallPromptProps = {
  className?: string;
};

export function InstallPrompt({ className }: InstallPromptProps = {}) {
  const [deferredPrompt, setDeferredPrompt] = useState<Event | null>(null);
  const [dismissed, setDismissed] = useState(() => {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(DISMISSED_KEY) === 'true';
  });

  const isIOS =
    typeof navigator !== 'undefined' &&
    (/iPad|iPhone|iPod/.test(navigator.platform) ||
      (navigator.userAgent.includes('Mac') && 'ontouchend' in document));

  const isStandalone =
    typeof window !== 'undefined' &&
    window.matchMedia('(display-mode: standalone)').matches;

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = useCallback(async () => {
    if (!deferredPrompt) return;
    const prompt = deferredPrompt as unknown as {
      prompt: () => Promise<void>;
      userChoice: () => Promise<void>;
    };
    await prompt.prompt();
    await prompt.userChoice();
    setDeferredPrompt(null);
    setDismissed(true);
    localStorage.setItem(DISMISSED_KEY, 'true');
  }, [deferredPrompt]);

  const handleDismiss = useCallback(() => {
    setDeferredPrompt(null);
    setDismissed(true);
    localStorage.setItem(DISMISSED_KEY, 'true');
  }, []);

  if (dismissed || isStandalone) {
    return null;
  }

  if (isIOS) {
    return (
      <div className={cn(className)} suppressHydrationWarning>
        <p className="text-xs text-muted-foreground">
          Install AiiKT: tap Share <span role="img" aria-label="share">&#9200;</span> then &ldquo;Add to Home Screen&rdquo;
        </p>
        <Button variant="ghost" size="sm" onClick={handleDismiss}>
          Dismiss
        </Button>
      </div>
    );
  }

  return (
    <div className={cn(className)} suppressHydrationWarning>
      <p className="text-xs text-muted-foreground">
        Install AiiKT for faster access.
      </p>
      <Button variant="outline" size="sm" onClick={handleInstall}>
        Install
      </Button>
      <button
        type="button"
        onClick={handleDismiss}
        className="text-xs underline underline-offset-4 text-muted-foreground hover:text-foreground"
      >
        Dismiss
      </button>
    </div>
  );
}
