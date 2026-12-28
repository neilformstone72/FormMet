import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import {
  attemptChunkErrorRecovery,
  forceCleanReload,
  isChunkLoadError,
} from '../utils/chunkRecovery';

interface WorkspaceErrorBoundaryProps {
  title?: string;
  resetKey?: string;
  onResetWorkspace?: () => void;
  children: React.ReactNode;
}

interface WorkspaceErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class WorkspaceErrorBoundary extends React.Component<
  WorkspaceErrorBoundaryProps,
  WorkspaceErrorBoundaryState
> {
  constructor(props: WorkspaceErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: unknown): WorkspaceErrorBoundaryState {
    const msg =
      error instanceof Error
        ? error.message
        : 'An unexpected rendering or WebGL error occurred.';
    return {
      hasError: true,
      errorMessage: msg,
    };
  }

  componentDidUpdate(prevProps: WorkspaceErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  componentDidCatch(error: unknown) {
    if (isChunkLoadError(error)) {
      attemptChunkErrorRecovery();
    }
    if (typeof console !== 'undefined' && console.error) {
      console.error('WorkspaceErrorBoundary caught error:', error);
    }
  }

  render() {
    if (this.state.hasError) {
      const chunkErr = isChunkLoadError(this.state.errorMessage);

      return (
        <div
          role="alert"
          className="m-4 rounded-lg border border-red-200 bg-red-50/70 p-6 text-slate-900"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-2 flex-1 min-w-0">
              <h2 className="text-sm font-bold text-red-950">
                {chunkErr
                  ? 'Workspace Module Updated — Refresh Needed'
                  : this.props.title || 'Workspace Render Error'}
              </h2>
              <p className="text-xs text-red-900 leading-relaxed">
                {chunkErr
                  ? 'This workspace module changed while your tab was open. Reloading will fetch the latest version safely—your saved project data is intact.'
                  : 'This view hit a rendering or WebGL issue. Your saved project data is safe.'}
              </p>
              {this.state.errorMessage && (
                <p className="text-[11px] font-mono text-red-800 bg-white/80 border border-red-200 rounded px-2.5 py-1.5 break-words">
                  {this.state.errorMessage}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (chunkErr && typeof window !== 'undefined') {
                      void forceCleanReload();
                      return;
                    }
                    this.setState({ hasError: false, errorMessage: '' });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {chunkErr ? 'Reload Workspace' : 'Retry View'}
                </button>
                {this.props.onResetWorkspace && (
                  <button
                    type="button"
                    onClick={() => {
                      this.props.onResetWorkspace?.();
                      this.setState({ hasError: false, errorMessage: '' });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-800 bg-white hover:bg-red-100 border border-red-300 rounded-md cursor-pointer"
                  >
                    Reset Parameters to Defaults
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
