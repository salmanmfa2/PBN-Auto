import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Spinner } from '../../../../components/Spinner';
import { useViewport } from '../../../../hooks/useViewport';
import * as apiClient from '../../api/performanceApi';
import type { PerformanceReportSummaryResponse } from '../../api/performanceTypes';
import {
  ReportSlideCustomUnitsAppendix,
  ReportSlideOverflowUnits,
} from './ReportSlideAppendix';
import { ReportSlideOverview } from './ReportSlideOverview';
import { ReportSlideUnits } from './ReportSlideUnits';
import { getReportSlidePlan } from './reportUtils';

interface PerformanceReportModalProps {
  unitEselonII: string[];
  unitEselonIII: string[];
  unitEselonIV: string[];
  eselons: string[];
  period?: string;
  onClose: () => void;
}

function ReportSlideDeck({ summary }: { summary: PerformanceReportSummaryResponse }) {
  const plan = getReportSlidePlan(summary);
  return (
    <>
      <ReportSlideOverview summary={summary} />
      <ReportSlideUnits summary={summary} overflowUnitChart={plan.overflowUnitChart} />
      {plan.overflowUnitChart && (
        <ReportSlideOverflowUnits
          summary={summary}
          slideNumber={plan.unitChartSlideNumber}
        />
      )}
      {plan.hasCustomUnits && plan.customUnitsSlideNumber !== null && (
        <ReportSlideCustomUnitsAppendix
          summary={summary}
          slideNumber={plan.customUnitsSlideNumber}
        />
      )}
    </>
  );
}

export function PerformanceReportModal({
  unitEselonII,
  unitEselonIII,
  unitEselonIV,
  eselons,
  period,
  onClose,
}: PerformanceReportModalProps) {
  const { isMobile } = useViewport();
  const [summary, setSummary] = useState<PerformanceReportSummaryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDownloadingPptx, setIsDownloadingPptx] = useState(false);

  const loadSummary = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.getPerformanceReportSummary(
        unitEselonII,
        eselons,
        period,
        unitEselonIII,
        unitEselonIV,
      );
      setSummary(response);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [eselons, period, unitEselonII, unitEselonIII, unitEselonIV]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    document.body.classList.add('kinerja-report-printing');
    return () => {
      document.body.classList.remove('kinerja-report-printing');
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleDownloadPptx = async () => {
    if (!summary) return;
    setIsDownloadingPptx(true);
    setError(null);
    try {
      const blob = await apiClient.downloadPerformanceReportPptx(
        unitEselonII,
        eselons,
        period,
        unitEselonIII,
        unitEselonIV,
      );
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `laporan-kinerja-${summary.period}.pptx`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : String(downloadError));
    } finally {
      setIsDownloadingPptx(false);
    }
  };

  const slideCount = summary ? getReportSlidePlan(summary).totalSlides : 0;

  return (
    <>
      <div
        className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-xs sm:p-5"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="performance-report-modal-title"
          className="flex max-h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
        >
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-3.5">
            <div>
              <h2 id="performance-report-modal-title" className="text-base font-bold text-slate-100">
                Pratinjau Laporan Eksekutif Kinerja (16:9)
              </h2>
              <p className="text-xs text-slate-400">
                {summary
                  ? `${summary.period} · ${slideCount} slide siap cetak PDF atau unduh PPTX`
                  : 'Menyiapkan ringkasan laporan pimpinan…'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!summary || isLoading || isDownloadingPptx}
                onClick={() => void handleDownloadPptx()}
                className={`${isMobile ? 'btn-primary' : 'btn-secondary'} min-h-[40px] px-3.5 py-2 text-xs`}
              >
                {isDownloadingPptx ? 'Mengunduh PPTX…' : 'Unduh PPTX'}
              </button>
              <button
                type="button"
                disabled={!summary || isLoading}
                onClick={() => window.print()}
                className={`${isMobile ? 'btn-secondary' : 'btn-primary'} min-h-[40px] px-3.5 py-2 text-xs`}
              >
                Simpan / Cetak PDF
              </button>
              <button
                type="button"
                onClick={onClose}
                className="btn-ghost min-h-[40px] px-3 py-2 text-xs"
              >
                Tutup
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-auto bg-slate-950/70 p-3 sm:p-6">
            {isLoading && (
              <div className="flex min-h-64 items-center justify-center">
                <Spinner size="md" label="Memuat pratinjau laporan eksekutif…" />
              </div>
            )}

            {error && (
              <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
                <p className="font-semibold">Gagal memuat laporan eksekutif</p>
                <p className="mt-1 text-xs text-rose-300">{error}</p>
              </div>
            )}

            {!isLoading && summary && (
              <div className="mx-auto flex max-w-[1060px] flex-col gap-6">
                <ReportSlideDeck summary={summary} />
              </div>
            )}
          </div>
        </section>
      </div>

      {summary &&
        createPortal(
          <div className="kinerja-report-print-root hidden" aria-hidden="true">
            <style media="print">
              {'@page { size: 297mm 167mm; margin: 0; }'}
            </style>
            <ReportSlideDeck summary={summary} />
          </div>,
          document.body,
        )}
    </>
  );
}
