import React, { useEffect, useState } from 'react';
import { Download, FileText, X } from 'lucide-react';
import {
  deriveProjectNameFromFilename,
  ensureProjectFileExtension,
  sanitizeFilename,
} from '../utils/projectStorage';

interface SaveFileAsModalProps {
  isOpen: boolean;
  defaultProjectName: string;
  onClose: () => void;
  onConfirmSaveAs: (finalFileName: string, derivedProjectName: string) => void;
}

export const SaveFileAsModal: React.FC<SaveFileAsModalProps> = ({
  isOpen,
  defaultProjectName,
  onClose,
  onConfirmSaveAs,
}) => {
  const [fileNameDraft, setFileNameDraft] = useState('');
  const [syncProjectTitle, setSyncProjectTitle] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    setFileNameDraft(`${sanitizeFilename(defaultProjectName)}.formmet.json`);
    setSyncProjectTitle(true);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, defaultProjectName, onClose]);

  if (!isOpen) return null;

  const normalizedFileName = ensureProjectFileExtension(
    fileNameDraft || sanitizeFilename(defaultProjectName)
  );
  const derivedName = deriveProjectNameFromFilename(normalizedFileName);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirmSaveAs(
      normalizedFileName,
      syncProjectTitle ? derivedName : defaultProjectName
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-file-as-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600" />
            <h2 id="save-file-as-title" className="text-sm font-semibold text-slate-900">
              Save Project File As…
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close save as dialog"
            className="p-1 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="save-as-filename-input"
              className="block text-xs font-semibold text-slate-700"
            >
              File name (.formmet.json)
            </label>
            <input
              id="save-as-filename-input"
              type="text"
              value={fileNameDraft}
              onChange={(e) => setFileNameDraft(e.target.value)}
              placeholder="Escort-Mk2-Gr4.formmet.json"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
            <p className="text-[11px] text-slate-500">
              Saves as <span className="font-mono text-slate-700">{normalizedFileName}</span> to your local machine.
            </p>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={syncProjectTitle}
              onChange={(e) => setSyncProjectTitle(e.target.checked)}
              className="accent-blue-600 rounded"
            />
            <span>
              Update active project title to{' '}
              <span className="font-semibold text-slate-900">{derivedName}</span>
            </span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Save File
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
