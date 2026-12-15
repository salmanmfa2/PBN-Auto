import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { PATCH_NOTES, type PatchNoteVersion } from '../data/patchNotes';

interface ToolbarPatchNotesBodyProps {
  selectedPatchVersion: PatchNoteVersion;
  onSelectPatchVersion: (version: PatchNoteVersion) => void;
}

export function ToolbarPatchNotesBody({
  selectedPatchVersion,
  onSelectPatchVersion,
}: ToolbarPatchNotesBodyProps) {
  const handlePatchTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const currentIndex = PATCH_NOTES.findIndex((note) => note.version === selectedPatchVersion);
    let nextIndex = currentIndex;
    if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + PATCH_NOTES.length) % PATCH_NOTES.length;
    else if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % PATCH_NOTES.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = PATCH_NOTES.length - 1;
    else return;

    event.preventDefault();
    const nextNote = PATCH_NOTES[nextIndex];
    onSelectPatchVersion(nextNote.version);
    event.currentTarget.parentElement
      ?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[nextIndex]
      ?.focus();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden text-sm leading-relaxed text-slate-300">
      <div
        role="tablist"
        aria-label="Versi Patch Notes"
        className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-slate-800 pb-3"
      >
        {PATCH_NOTES.map((note, idx) => {
          const isSelected = selectedPatchVersion === note.version;
          return (
            <button
              key={note.version}
              id={`patch-tab-${note.version}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls="patch-version-panel"
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onSelectPatchVersion(note.version)}
              onKeyDown={handlePatchTabKeyDown}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-brand-400 ${
                isSelected
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'border border-slate-800 bg-slate-950/50 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <span>v{note.label}</span>
              {idx === 0 && (
                <span className={`rounded px-1.5 py-0.2 text-[10px] font-bold uppercase ${isSelected ? 'bg-white/20 text-white' : 'bg-emerald-500/15 text-emerald-300'}`}>
                  Latest
                </span>
              )}
            </button>
          );
        })}
      </div>

      {PATCH_NOTES.map((note) => note.version === selectedPatchVersion && (
        <div
          key={note.version}
          id="patch-version-panel"
          role="tabpanel"
          aria-labelledby={`patch-tab-${note.version}`}
          tabIndex={0}
          className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain pr-1"
        >
          {note.items.map((item, itemIdx) => (
            <div
              key={item}
              className="app-toolbar-subcard flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/40 p-3.5"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-sky-500/15 font-mono text-[11px] font-semibold text-sky-300">
                {itemIdx + 1}
              </span>
              <p className="text-xs leading-relaxed text-slate-200 sm:text-sm">{item}</p>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
