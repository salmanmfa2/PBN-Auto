import type { DatasetPreview } from '../../../types';

interface AnalyticsDatasetInfoCardProps {
  preview: DatasetPreview;
  runName: string;
  canEditAnalytics: boolean;
  isBusy: boolean;
  onChangeRunName: (value: string) => void;
  onSaveRunName: () => void;
  onSelectSheet: (sheetName: string) => void;
}

export function AnalyticsDatasetInfoCard({
  preview,
  runName,
  canEditAnalytics,
  isBusy,
  onChangeRunName,
  onSaveRunName,
  onSelectSheet,
}: AnalyticsDatasetInfoCardProps) {
  return (
    <section className="ana-panel rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Dataset Info
        </p>
        <span className="font-mono text-[11px] text-slate-500">
          {preview.sheets.length} sheet
        </span>
      </div>

      <div className="space-y-3">
        <div>
          <label htmlFor="run-name" className="mb-1.5 block text-xs font-medium text-slate-400">
            Nama cleaning sequence
          </label>
          <div className="flex gap-2">
            <input
              id="run-name"
              value={runName}
              maxLength={255}
              disabled={!canEditAnalytics}
              onChange={(event) => onChangeRunName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') onSaveRunName();
              }}
              placeholder="Contoh: PBN Open Q4"
              className="input min-w-0 flex-1 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={onSaveRunName}
              disabled={!canEditAnalytics || isBusy || !runName.trim()}
              className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Save
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="ana-subpanel rounded-xl border border-slate-800/90 bg-slate-900/75 px-3 py-2.5 text-center">
            <p className="font-mono text-lg font-bold text-brand-400">
              {preview.row_count.toLocaleString()}
            </p>
            <p className="text-[11px] font-medium text-slate-400">Rows</p>
          </div>
          <div className="ana-subpanel rounded-xl border border-slate-800/90 bg-slate-900/75 px-3 py-2.5 text-center">
            <p className="font-mono text-lg font-bold text-brand-400">
              {preview.column_count}
            </p>
            <p className="text-[11px] font-medium text-slate-400">Columns</p>
          </div>
        </div>

        {preview.sheets.length > 0 && (
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Active Sheet
            </p>
            <div className="flex flex-wrap gap-1.5">
              {preview.sheets.map((sheet) => {
                const isActive = sheet.name === preview.selected_sheet;
                return (
                  <button
                    key={sheet.name}
                    type="button"
                    onClick={() => onSelectSheet(sheet.name)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      isActive
                        ? 'bg-sky-500 text-white shadow-xs'
                        : 'border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {sheet.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
