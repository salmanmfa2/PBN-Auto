import type { MutationEselonChoice } from '../../../types';

interface MutationEselonStepProps {
  onChooseEselon: (choice: MutationEselonChoice) => void;
}

/** Step 1: Select Eselon level (Administrator or Pengawas) to determine Sitasi logic. */
export function MutationEselonStep({ onChooseEselon }: MutationEselonStepProps) {
  return (
    <section>
      <h2 className="mb-4 text-lg font-semibold text-slate-200">Pilih level Eselon</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <button
          type="button"
          onClick={() => onChooseEselon('Administrator')}
          className="min-h-[220px] rounded-2xl border border-surface-700 bg-surface-900 p-8 text-left transition hover:border-brand-500/40 hover:bg-surface-800"
        >
          <span className="mb-5 inline-flex size-14 items-center justify-center rounded-xl border border-brand-500/30 bg-brand-500/10 text-brand-300">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-7">
              <path d="M12 3 4.5 6v5.3c0 4.4 3.2 7.8 7.5 9.7 4.3-1.9 7.5-5.3 7.5-9.7V6L12 3Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </span>
          <span className="block text-lg font-semibold text-slate-100">Administrator</span>
          <span className="mt-2 block text-sm text-slate-400">Menggunakan cleaning logic Sitasi Es.III</span>
        </button>
        <button
          type="button"
          onClick={() => onChooseEselon('Pengawas')}
          className="min-h-[220px] rounded-2xl border border-surface-700 bg-surface-900 p-8 text-left transition hover:border-brand-500/40 hover:bg-surface-800"
        >
          <span className="mb-5 inline-flex size-14 items-center justify-center rounded-xl border border-brand-500/30 bg-brand-500/10 text-brand-300">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-7">
              <circle cx="12" cy="8" r="3.5" />
              <path d="M4.5 20c.5-4 3.3-6 7.5-6s7 2 7.5 6" />
              <path d="M18 5.5h3m-1.5-1.5v3" />
            </svg>
          </span>
          <span className="block text-lg font-semibold text-slate-100">Pengawas</span>
          <span className="mt-2 block text-sm text-slate-400">Menggunakan cleaning logic Sitasi Es.IV</span>
        </button>
      </div>
    </section>
  );
}
