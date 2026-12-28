import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-700.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-600.css';
import '@fontsource/ibm-plex-mono/latin-700.css';
import App from './App.tsx';
import './index.css';
import { registerSW } from 'virtual:pwa-register';
import {
  attemptChunkErrorRecovery,
  clearStaleAppCaches,
  unregisterStaleServiceWorkers,
} from './utils/chunkRecovery';

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    attemptChunkErrorRecovery();
  });

  if ('serviceWorker' in navigator) {
    const isDevPreviewHost = /^ais-dev-/.test(window.location.hostname);
    if (import.meta.env.PROD && !isDevPreviewHost) {
      registerSW({
        immediate: true,
        onOfflineReady() {
          window.dispatchEvent(new CustomEvent('formmet:pwa-offline-ready'));
        },
      });
    } else {
      // Clean up any previously registered service worker and stale caches so dev preview never stalls on outdated chunks
      void unregisterStaleServiceWorkers();
      void clearStaleAppCaches();
    }
  }
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-red-200 rounded-lg p-6 space-y-3">
            <h1 className="text-base font-bold text-slate-900">FormMetal Recovery</h1>
            <p className="text-xs text-slate-600">
              An unexpected error interrupted rendering. Reloading usually restores the workspace.
            </p>
            <pre className="text-[11px] font-mono bg-red-50 text-red-800 border border-red-200 rounded p-3 overflow-x-auto whitespace-pre-wrap">
              {this.state.error.message}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <RootErrorBoundary>
    <App />
  </RootErrorBoundary>
);
