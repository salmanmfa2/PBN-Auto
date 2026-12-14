import { useState, type ReactNode } from 'react';
import { ResponsiveDataView } from '../../../components/mobile/ResponsiveDataView';
import type { PltPlhMonitoringRecord } from '../../../types';

interface MobilePltCardListProps {
  records: PltPlhMonitoringRecord[];
  canManageRecords: boolean;
  isSaving: boolean;
  formatDate: (value: string) => string;
  getStatusBadgeMeta: (status: PltPlhMonitoringRecord['status']) => { badge: string; dot: string };
  onEdit: (record: PltPlhMonitoringRecord) => void;
  onToggleActive: (record: PltPlhMonitoringRecord) => void;
  onDelete: (record: PltPlhMonitoringRecord) => void;
  tableContent: ReactNode;
}

export function MobilePltCardList({
  records,
  canManageRecords,
  isSaving,
  formatDate,
  getStatusBadgeMeta,
  onEdit,
  onToggleActive,
  onDelete,
  tableContent,
}: MobilePltCardListProps) {
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  return (
    <div className="p-3 sm:p-4">
      <ResponsiveDataView
        mode={viewMode}
        onChangeMode={setViewMode}
        countLabel={`${records.length} penugasan`}
        cardContent={
          <div className="space-y-2.5">
            {records.map((record) => {
              const badge = getStatusBadgeMeta(record.status);
              return (
                <article
                  key={record.id}
                  className={`mobile-card space-y-2.5 rounded-2xl border border-slate-800 bg-slate-950/65 p-3.5 text-xs ${
                    record.is_active ? '' : 'opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold leading-snug text-slate-100">{record.jabatan_kosong}</p>
                      <p className="mt-1 font-semibold text-sky-200">{record.pejabat_pengganti}</p>
                      {record.pejabat_pengganti_nip && (
                        <p className="font-mono text-[11px] text-slate-400">NIP {record.pejabat_pengganti_nip}</p>
                      )}
                    </div>
                    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${badge.badge}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                      {record.status}
                    </span>
                  </div>

                  <p className="text-[11px] leading-relaxed text-slate-300">
                    Definitif: <span className="text-slate-200">{record.jabatan_definitif_pengganti}</span>
                  </p>

                  <div className="mobile-subcard grid grid-cols-3 gap-2 rounded-xl border border-slate-800/80 bg-slate-900/60 p-2 text-[11px]">
                    <div className="min-w-0">
                      <p className="text-[10px] text-slate-400">Nomor Surat</p>
                      <p className="truncate font-mono text-slate-200">{record.nomor_surat}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">TMT</p>
                      <p className="font-medium text-slate-200">{formatDate(record.tmt)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Masa Kerja</p>
                      <p className="font-semibold text-slate-100">{record.masa_kerja}</p>
                    </div>
                  </div>

                  {canManageRecords && (
                    <div className="flex items-center justify-end gap-2 border-t border-slate-800/70 pt-2">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => onEdit(record)}
                        className="min-h-[36px] rounded-lg border border-slate-700 bg-slate-900 px-3 text-[11px] font-semibold text-slate-200 hover:bg-slate-800"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => onToggleActive(record)}
                        className="min-h-[36px] rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 text-[11px] font-semibold text-amber-200"
                      >
                        {record.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => onDelete(record)}
                        className="min-h-[36px] rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 text-[11px] font-semibold text-rose-200"
                      >
                        Hapus
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        }
        tableContent={tableContent}
      />
    </div>
  );
}
