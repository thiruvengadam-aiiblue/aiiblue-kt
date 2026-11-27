'use client';

import { useEffect, useRef } from 'react';

export function ServiceWorkerRegistration() {
  const registered = useRef(false);

  useEffect(() => {
    if (registered.current) return;
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    registered.current = true;

    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          console.log('ServiceWorker registered:', registration.scope);
        })
        .catch((error) => {
          console.log('ServiceWorker registration failed:', error);
        });
    });
  }, []);

  return null;
}
