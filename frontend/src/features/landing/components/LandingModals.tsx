import type { Feature } from '../landingData';

interface LandingModalsProps {
  passcodeFeature: Feature | null;
  passcodeInput: string;
  passcodeError: string | null;
  onPasscodeInputChange: (value: string) => void;
  onClosePasscode: () => void;
  onSubmitPasscode: () => void;
  developmentMenu: string | null;
  onCloseDevelopment: () => void;
}

export function LandingModals({
  passcodeFeature,
  passcodeInput,
  passcodeError,
  onPasscodeInputChange,
  onClosePasscode,
  onSubmitPasscode,
  developmentMenu,
  onCloseDevelopment,
}: LandingModalsProps) {
  return (
    <>
      {passcodeFeature && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClosePasscode();
          }}
        >
          <section
            className="w-full max-w-sm rounded-2xl border border-slate-700/80 bg-slate-900/95 p-6 shadow-2xl ring-1 ring-inset ring-white/10 backdrop-blur-xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mutasi-passcode-title"
          >
            <h2 id="mutasi-passcode-title" className="text-lg font-semibold text-slate-100">
              Akses Eksperimental
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Masukkan passcode untuk membuka {passcodeFeature.title}.
            </p>
            <form
              className="mt-4"
              onSubmit={(event) => {
                event.preventDefault();
                onSubmitPasscode();
              }}
            >
              <label className="block text-sm text-slate-300" htmlFor="mutasi-passcode">
                Passcode
              </label>
              <input
                id="mutasi-passcode"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                autoFocus
                value={passcodeInput}
                onChange={(event) => onPasscodeInputChange(event.target.value)}
                className="input mt-2"
              />
              {passcodeError && (
                <p className="mt-2 text-sm text-rose-300" role="alert">
                  {passcodeError}
                </p>
              )}
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
                  onClick={onClosePasscode}
                >
                  Batal
                </button>
                <button type="submit" className="btn-primary">
                  Buka
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {developmentMenu && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onCloseDevelopment();
          }}
        >
          <section
            className="w-full max-w-sm rounded-2xl border border-slate-700/80 bg-slate-900/95 p-6 text-center shadow-2xl ring-1 ring-inset ring-white/10 backdrop-blur-xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="landing-development-title"
          >
            <span className="mx-auto mb-3 inline-flex rounded-full border border-brand-500/30 bg-brand-500/10 px-3 py-1 text-xs font-medium text-sky-300">
              Direncanakan rilis v2.0
            </span>
            <h2 id="landing-development-title" className="text-lg font-semibold text-slate-100">
              {developmentMenu}
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Modul ini sedang dalam tahap perancangan alur kerja dan dijadwalkan rilis pada pembaruan versi 2.0.
            </p>
            <button
              type="button"
              onClick={onCloseDevelopment}
              className="btn-secondary mt-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
              autoFocus
            >
              Tutup
            </button>
          </section>
        </div>
      )}
    </>
  );
}
