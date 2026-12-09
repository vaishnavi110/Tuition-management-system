import React, { useState, useEffect } from 'react';
import { Download, Smartphone, Share, X, CheckCircle2 } from 'lucide-react';

// Preserve beforeinstallprompt across SPA route transitions
let cachedPromptEvent = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    cachedPromptEvent = e;
    window.dispatchEvent(new CustomEvent('tuitionhub:pwa-prompt-ready'));
  });
}

const isIosSafari = () => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isWebKit = /WebKit/i.test(ua);
  const isOtherIosBrowser = /CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua);
  return isIos && isWebKit && !isOtherIosBrowser;
};

const isAlreadyStandalone = () => {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches === true ||
    window.navigator?.standalone === true
  );
};

export default function InstallAppBanner({ variant = 'banner' }) {
  const [deferredPrompt, setDeferredPrompt] = useState(cachedPromptEvent);
  const [isInstalled, setIsInstalled] = useState(isAlreadyStandalone);
  const [showInstructions, setShowInstructions] = useState(false);
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem('pwa_banner_dismissed') === 'true');
  const [justInstalled, setJustInstalled] = useState(false);

  const ios = isIosSafari();

  useEffect(() => {
    const syncPrompt = () => setDeferredPrompt(cachedPromptEvent);
    const onInstalled = () => {
      cachedPromptEvent = null;
      setDeferredPrompt(null);
      setIsInstalled(true);
      setJustInstalled(true);
    };

    window.addEventListener('tuitionhub:pwa-prompt-ready', syncPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('tuitionhub:pwa-prompt-ready', syncPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (isInstalled && !justInstalled) return null;
  if (variant === 'banner' && dismissed && !justInstalled) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice.catch(() => ({ outcome: 'dismissed' }));
      if (choice?.outcome === 'accepted') {
        cachedPromptEvent = null;
        setDeferredPrompt(null);
        setJustInstalled(true);
      }
      return;
    }
    setShowInstructions((prev) => !prev);
  };

  if (justInstalled) {
    return (
      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>TuitionHub App installed! Open it directly from your Home Screen.</span>
      </div>
    );
  }

  if (variant === 'sidebar') {
    return (
      <div className="space-y-1.5">
        <button
          type="button"
          onClick={handleInstallClick}
          className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50/80 hover:bg-indigo-100 text-xs font-bold text-indigo-700 transition-all flex items-center justify-center gap-2"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Install TuitionHub App</span>
        </button>
        {showInstructions && (
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
            {ios ? (
              <span>Tap <strong>Share</strong> (<Share className="w-3 h-3 inline" />) in Safari, then choose <strong>Add to Home Screen</strong>.</span>
            ) : (
              <span>Open your browser menu (<strong>⋮</strong>) and tap <strong>Install App</strong> or <strong>Add to Home Screen</strong>.</span>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-gradient-to-r from-indigo-50 via-violet-50 to-purple-50 border border-indigo-200/80 p-3.5 sm:p-4 text-left shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Smartphone className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-slate-900">Get the TuitionHub Mobile &amp; Desktop App</p>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Save directly to your Home Screen — instant full-screen access with no Play Store download needed.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
          <button
            type="button"
            onClick={handleInstallClick}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Install App</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sessionStorage.setItem('pwa_banner_dismissed', 'true');
              setDismissed(true);
            }}
            aria-label="Dismiss install app banner"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white/70"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showInstructions && (
        <div className="mt-3 pt-2.5 border-t border-indigo-200/60 text-[11px] text-indigo-900 flex items-center gap-2">
          <Share className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
          {ios ? (
            <span>
              On iPhone/iPad Safari: tap the <strong>Share</strong> button at the bottom and select <strong>Add to Home Screen</strong>.
            </span>
          ) : (
            <span>
              In Chrome or Edge: open the browser menu (<strong>⋮</strong>) and tap <strong>Install TuitionHub App</strong> (or <strong>Add to Home Screen</strong>).
            </span>
          )}
        </div>
      )}
    </div>
  );
}
