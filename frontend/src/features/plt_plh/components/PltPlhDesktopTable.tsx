import type { PltPlhMonitoringRecord } from '../../../types';
import { formatDate, statusBadgeMeta } from '../utils/pltPlhHelpers';

interface PltPlhDesktopTableProps {
  filteredRecords: PltPlhMonitoringRecord[];
  canManageRecords: boolean;
  onEdit: (record: PltPlhMonitoringRecord) => void;
  onToggleActive: (record: PltPlhMonitoringRecord) => void;
  onDelete: (record: PltPlhMonitoringRecord) => void;
}

/** Desktop scrollable monitoring table for Plt./Plh. assignments. */
export function PltPlhDesktopTable({
  filteredRecords,
  canManageRecords,
  onEdit,
  onToggleActive,
  onDelete,
}: PltPlhDesktopTableProps) {
  return (
    <div className="max-h-[68vh] overflow-auto">
      <table className="w-full min-w-[1100px] text-left text-sm">
        <thead className="plt-table-head sticky top-0 z-10 bg-slate-900/95 text-xs uppercase tracking-wider text-slate-400 backdrop-blur-xs">
          <tr>
            <th className="px-4 py-3.5">No.</th>
            <th className="px-4 py-3.5">Jabatan Kosong</th>
            <th className="px-4 py-3.5">Pejabat Pengganti</th>
            <th className="px-4 py-3.5">Jabatan Definitif Pengganti</th>
            <th className="px-4 py-3.5">Nomor Surat</th>
            <th className="px-4 py-3.5">TMT</th>
            <th className="px-4 py-3.5">Masa Kerja</th>
            <th className="px-4 py-3.5">Status</th>
            {canManageRecords && <th className="px-4 py-3.5 text-right">Aksi</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {filteredRecords.map((record, index) => {
            const statusStyle = statusBadgeMeta(record.status);
            return (
              <tr
                key={record.id}
                className={`transition-colors ${
                  record.is_active ? 'hover:bg-slate-800/45' : 'bg-slate-900/35 opacity-65'
                }`}
              >
                <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-slate-400">
                  {index + 1}
                </td>
                <td className="max-w-56 whitespace-normal px-4 py-3.5 font-medium text-slate-100">
                  {record.jabatan_kosong}
                </td>
                <td className="max-w-52 whitespace-normal px-4 py-3.5">
                  <p className="font-semibold text-slate-100">{record.pejabat_pengganti}</p>
                  {record.pejabat_pengganti_nip && (
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                      NIP {record.pejabat_pengganti_nip}
                    </p>
                  )}
                </td>
                <td className="max-w-56 whitespace-normal px-4 py-3.5 text-xs leading-relaxed text-slate-300">
                  {record.jabatan_definitif_pengganti}
                </td>
                <td className="max-w-48 whitespace-normal px-4 py-3.5 font-mono text-xs text-slate-300">
                  {record.nomor_surat}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-300">
                  {formatDate(record.tmt)}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5">
                  <span className="inline-flex rounded-md border border-slate-700/80 bg-slate-800/60 px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-slate-200">
                    {record.masa_kerja}
                  </span>
                </td>
                <td className="px-4 py-3.5">
                  <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${statusStyle.badge}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                    {record.status}
                  </span>
                </td>
                {canManageRecords && (
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        title="Edit record"
                        aria-label={`Edit record ${record.id}`}
                        onClick={() => onEdit(record)}
                        className="rounded-lg p-2 text-sky-300 transition hover:bg-sky-500/15 focus:outline-none focus:ring-2 focus:ring-sky-400"
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16.862 4.487l2.651 2.651M4 20l4.5-1 11-11a1.875 1.875 0 00-2.65-2.65l-11 11L4 20z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        title={record.is_active ? 'Deaktivasi record' : 'Aktifkan record'}
                        aria-label={`${record.is_active ? 'Deaktivasi' : 'Aktifkan'} record ${record.id}`}
                        onClick={() => onToggleActive(record)}
                        className={`rounded-lg p-2 transition focus:outline-none focus:ring-2 ${
                          record.is_active
                            ? 'text-amber-300 hover:bg-amber-500/15 focus:ring-amber-400'
                            : 'text-emerald-300 hover:bg-emerald-500/15 focus:ring-emerald-400'
                        }`}
                      >
                        {record.is_active ? (
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 3v9m6.36-6.36a9 9 0 11-12.72 0" />
                          </svg>
                        ) : (
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M5 12l4 4L19 6" />
                          </svg>
                        )}
                      </button>
                      <button
                        type="button"
                        title="Hapus record"
                        aria-label={`Hapus record ${record.id}`}
                        onClick={() => onDelete(record)}
                        className="rounded-lg p-2 text-rose-300 transition hover:bg-rose-500/15 focus:outline-none focus:ring-2 focus:ring-rose-400"
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3" />
                        </svg>
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
