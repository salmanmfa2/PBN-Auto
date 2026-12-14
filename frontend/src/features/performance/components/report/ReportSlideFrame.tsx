import type { ReactNode } from 'react';
import logoDjpb from '../../../../assets/report/logo-djpb.png';
import logoIntress from '../../../../assets/report/logo-intress.png';
import logoKemenkeu from '../../../../assets/report/logo-kemenkeu.png';

interface ReportSlideFrameProps {
  quarter: string;
  year: string;
  unitLabel: string;
  eselonLabel: string;
  generatedBy: string;
  generatedAt: string;
  slideNumber: number;
  showFilterPills?: boolean;
  children: ReactNode;
}

export function ReportSlideFrame({
  quarter,
  year,
  unitLabel,
  eselonLabel,
  generatedBy,
  generatedAt,
  slideNumber,
  showFilterPills = false,
  children,
}: ReportSlideFrameProps) {
  const title = `Laporan Penilaian Kinerja ${quarter} ${year}`.trim();

  return (
    <article className="kinerja-report-slide relative flex aspect-[297/167] w-full flex-col justify-between overflow-hidden rounded-lg border border-slate-300 bg-white px-5 py-3 text-slate-900 shadow-lg">
      {/* Header matching report-kinerja.pptx */}
      <header className="shrink-0">
        <div className="flex items-center justify-between gap-4">
          <div className="flex shrink-0 items-center gap-2">
            <img src={logoKemenkeu} alt="Kementerian Keuangan" className="h-9 w-auto object-contain" />
            <img src={logoDjpb} alt="DJPb" className="h-10 w-auto object-contain" />
          </div>
          <h2 className="text-center text-2xl font-bold italic tracking-tight text-[#0070C0]">
            {title}
          </h2>
          <div className="flex shrink-0 items-center justify-end">
            <img src={logoIntress} alt="InTress" className="h-7 w-auto object-contain" />
          </div>
        </div>

        {showFilterPills && (
          <div className="mt-2 flex flex-wrap items-center gap-6 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900">Unit :</span>
              <span className="inline-flex min-w-52 items-center justify-center rounded-full bg-[#002060] px-4 py-1 text-[11px] font-semibold text-white">
                {unitLabel}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900">Eselon :</span>
              <span className="inline-flex min-w-52 items-center justify-center rounded-full bg-[#002060] px-4 py-1 text-[11px] font-semibold text-white">
                {eselonLabel}
              </span>
            </div>
          </div>
        )}
      </header>

      {/* Safe Content Canvas */}
      <div className="my-2 flex min-h-0 flex-1 flex-col gap-2.5">
        {children}
      </div>

      {/* Footer */}
      <footer className="flex shrink-0 items-center justify-between border-t border-slate-200/80 pt-1.5 text-[10px]">
        <p className="truncate text-slate-600">
          Dicetak oleh <span className="font-semibold text-slate-800">{generatedBy}</span> pada {generatedAt}
        </p>
        <span className="font-bold text-[#0070C0]">{slideNumber}</span>
      </footer>
    </article>
  );
}
