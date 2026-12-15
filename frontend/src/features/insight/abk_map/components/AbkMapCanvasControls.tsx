import type { RefObject } from 'react';
import type { PbnAbkUnitItem } from '../../../../types';
import {
  classifyZona,
  computeMetric,
  REGION_PRESETS,
  UNIT_ZONA_OPTIONS,
  ZONA_LABELS,
  type HorizonMode,
  type RegionPreset,
  type StandardMode,
  type ZonaFilter,
} from '../../../../components/insight/abkMapHelpers';
import type { MapExportTheme } from '../../../../components/insight/abkMapExport';

interface AbkMapCanvasControlsProps {
  viewportKey: string;
  onApplyPreset: (preset: RegionPreset) => void;
  onStepZoom: (factor: number) => void;
  isExportingImage: boolean;
  isLoading: boolean;
  showExportMenu: boolean;
  onToggleExportMenu: () => void;
  exportMenuRef: RefObject<HTMLDivElement | null>;
  onExportImage: (theme: MapExportTheme) => void;
  hoveredUnit: PbnAbkUnitItem | null;
  hoveredProvince: string | null;
  mode: StandardMode;
  horizon: HorizonMode;
  isZonaMode: boolean;
  kelasFilter: string;
  kelasOptions: string[];
  onChangeKelasFilter: (value: string) => void;
  zonaFilter: ZonaFilter;
  onChangeZonaFilter: (value: ZonaFilter) => void;
}

export function AbkMapCanvasControls({
  viewportKey,
  onApplyPreset,
  onStepZoom,
  isExportingImage,
  isLoading,
  showExportMenu,
  onToggleExportMenu,
  exportMenuRef,
  onExportImage,
  hoveredUnit,
  hoveredProvince,
  mode,
  horizon,
  isZonaMode,
  kelasFilter,
  kelasOptions,
  onChangeKelasFilter,
  zonaFilter,
  onChangeZonaFilter,
}: AbkMapCanvasControlsProps) {
  return (
    <>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="no-scrollbar flex flex-nowrap gap-1 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0">
          {REGION_PRESETS.map((vp) => (
            <button
              key={vp.key}
              type="button"
              onClick={() => onApplyPreset(vp)}
              className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-medium transition sm:min-h-0 sm:px-2 sm:py-0.5 ${
                viewportKey === vp.key
                  ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                  : 'border-slate-800 text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
              }`}
            >
              {vp.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <div ref={exportMenuRef} className="relative">
            <button
              type="button"
              disabled={isExportingImage || isLoading}
              aria-haspopup="menu"
              aria-expanded={showExportMenu}
              onClick={onToggleExportMenu}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-3"
              >
                <path d="M12 3v12m0 0-4-4m4 4 4-4" />
                <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
              </svg>
              <span>{isExportingImage ? 'Mengekspor…' : 'Download PNG'}</span>
            </button>
            {showExportMenu && (
              <div
                role="menu"
                aria-label="Pilih tema gambar peta"
                className="absolute right-0 z-30 mt-1 w-44 overflow-hidden rounded-xl border border-slate-700 bg-slate-900 p-1 shadow-xl"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => onExportImage('dark')}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-200 transition hover:bg-slate-800"
                >
                  <span className="size-2.5 rounded-full border border-slate-500 bg-slate-950" />
                  <span>Mode Gelap (Dark)</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => onExportImage('light')}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-200 transition hover:bg-slate-800"
                >
                  <span className="size-2.5 rounded-full border border-slate-400 bg-sky-100" />
                  <span>Mode Terang (Light)</span>
                </button>
              </div>
            )}
          </div>

          <div className="inline-flex overflow-hidden rounded-lg border border-slate-800 bg-slate-900 text-xs">
            <button
              type="button"
              onClick={() => onStepZoom(1.4)}
              title="Perbesar peta"
              className="px-2 py-0.5 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => onStepZoom(1 / 1.4)}
              title="Perkecil peta"
              className="border-l border-slate-800 px-2 py-0.5 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => onApplyPreset(REGION_PRESETS[0])}
              title="Reset zoom"
              className="border-l border-slate-800 px-2 py-0.5 text-[10px] text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      <div className="mb-2 flex min-h-[26px] items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          {hoveredUnit ? (
            <span className="inline-block max-w-full truncate rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200">
              {hoveredUnit.unit_name}: {(() => {
                const m = computeMetric(hoveredUnit, mode, horizon);
                if (isZonaMode) {
                  return `Zona ${ZONA_LABELS[classifyZona(hoveredUnit.zona)]} · ${m.bezetting} peg.`;
                }
                return m.pct !== null ? `${m.bezetting}/${m.standard} (${m.pct}%)` : `${m.bezetting} peg. (Belum diatur)`;
              })()}
            </span>
          ) : hoveredProvince ? (
            <span className="inline-block max-w-full truncate rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[11px] text-slate-200">
              Provinsi: {hoveredProvince}
            </span>
          ) : (
            <span className="inline-block rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-0.5 text-[11px] text-slate-500">
              Unselected
            </span>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label htmlFor="abk-map-tipe-filter" className="text-[11px] text-slate-400">
              Tipe:
            </label>
            <select
              id="abk-map-tipe-filter"
              value={kelasFilter}
              onChange={(e) => onChangeKelasFilter(e.target.value)}
              className="input py-0.5 pl-2 pr-6 text-[11px]"
            >
              <option value="all">Semua Tipe</option>
              {kelasOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <label htmlFor="abk-map-zona-filter" className="text-[11px] text-slate-400">
              Zona:
            </label>
            <select
              id="abk-map-zona-filter"
              value={zonaFilter}
              onChange={(e) => onChangeZonaFilter(e.target.value as ZonaFilter)}
              className="input py-0.5 pl-2 pr-6 text-[11px]"
            >
              <option value="all">Semua Zona</option>
              {UNIT_ZONA_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
              <option value="unset">{ZONA_LABELS.unset}</option>
            </select>
          </div>
        </div>
      </div>
    </>
  );
}
