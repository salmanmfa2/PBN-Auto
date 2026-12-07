import type { ReactNode } from 'react';

interface PerformanceTableProps {
  isLoading: boolean;
  hasPeriod: boolean;
  children: ReactNode;
}

export function PerformanceTable({
  isLoading,
  hasPeriod,
  children,
}: PerformanceTableProps) {
  if (isLoading) {
    return (
      <div className="flex justify-center p-10" role="status">
        Memuat tabel data…
      </div>
    );
  }
  if (!hasPeriod) {
    return (
      <p className="perf-subpanel mt-5 rounded-xl border border-slate-700 bg-slate-950/50 p-5 text-sm text-slate-400">
        Belum ada data yang cocok untuk ditampilkan.
      </p>
    );
  }
  return <>{children}</>;
}
