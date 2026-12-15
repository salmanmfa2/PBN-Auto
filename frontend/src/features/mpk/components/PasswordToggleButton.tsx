interface PasswordToggleButtonProps {
  visible: boolean;
  onToggle: () => void;
}

export function PasswordToggleButton({
  visible,
  onToggle,
}: PasswordToggleButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={visible}
      aria-label={visible ? 'Sembunyikan password' : 'Tampilkan password'}
      title={visible ? 'Sembunyikan password' : 'Tampilkan password'}
      onClick={onToggle}
      className="absolute inset-y-0 right-2 flex items-center rounded-lg px-1.5 text-slate-400 transition hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
    >
      {visible ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          <path d="M3 3l18 18" />
          <path d="M10.58 10.58a2 2 0 0 0 2.83 2.83" />
          <path d="M9.88 5.09A10.94 10.94 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.17 4.19" />
          <path d="M6.61 6.61A17.6 17.6 0 0 0 2 12s3.6 7 10 7a10.7 10.7 0 0 0 5.39-1.61" />
        </svg>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
    </button>
  );
}
