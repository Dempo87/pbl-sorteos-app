import { useEffect, useState } from 'react';

interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>; }

let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallEvent; listeners.forEach((f) => f()); });
  window.addEventListener('appinstalled', () => { deferred = null; listeners.forEach((f) => f()); });
}

export const isInstalled = () => typeof window !== 'undefined'
  && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || !!document.fullscreenElement || (navigator as { standalone?: boolean }).standalone === true);
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

/** canPrompt: el navegador permite instalar con un solo toque. */
export function useInstall() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); listeners.add(f); return () => { listeners.delete(f); }; }, []);
  const install = async () => {
    if (!deferred) return false;
    const d = deferred; deferred = null; listeners.forEach((f) => f());
    await d.prompt();
    return (await d.userChoice).outcome === 'accepted';
  };
  return { canPrompt: !!deferred, installed: isInstalled(), install };
}
