import type { ReactNode } from 'react';
import type { DatasetPreview } from '../../../types';

interface MutationPreviewTableProps {
  title: string;
  preview: DatasetPreview | null;
  emptyMessage: string;
  renderCell?: (
    row: Record<string, unknown>,
    column: string,
    rowIndex: number,
  ) => ReactNode;
}

/** Scrollable tabular preview card for raw, cleaned, and loaded mutation datasets. */
export function MutationPreviewTable({
  title,
  preview,
  emptyMessage,
  renderCell,
}: MutationPreviewTableProps) {
  if (!preview) {
    return (
      <section className="rounded-xl border border-surface-700 bg-surface-900 p-4">
        <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
        <p className="mt-2 text-sm text-slate-400">{emptyMessage}</p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-surface-700 bg-surface-900 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
        <span className="text-xs text-slate-400">
          {preview.row_count} baris · {preview.column_count} kolom
        </span>
      </div>
      {preview.rows.length === 0 ? (
        <p className="text-sm text-slate-400">Tidak ada baris untuk ditampilkan.</p>
      ) : (
        <div className="max-h-[420px] overflow-auto rounded-lg border border-surface-700">
          <table className="min-w-full border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-surface-800">
              <tr>
                {preview.columns.map((column) => (
                  <th
                    key={column}
                    className="whitespace-nowrap border-b border-r border-surface-700 px-3 py-2 text-left font-semibold text-slate-300 last:border-r-0"
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {preview.rows.map((row, rowIndex) => (
                <tr key={rowIndex} className="odd:bg-surface-900 even:bg-surface-950/40">
                  {preview.columns.map((column) => (
                    <td
                      key={column}
                      className="max-w-64 whitespace-normal break-words border-b border-r border-surface-700 px-3 py-2 text-slate-300 last:border-r-0"
                    >
                      {renderCell?.(row, column, rowIndex) ?? (
                        row[column] === null || row[column] === undefined
                          ? ''
                          : String(row[column])
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
