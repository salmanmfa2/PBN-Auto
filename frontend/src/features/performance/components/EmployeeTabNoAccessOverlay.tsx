const PLACEHOLDER_ROWS = [
  ['198901012015011001', 'Pegawai DJPb 01', 'Kanwil DJPb Provinsi', 'Pelaksana', '112.40', 'Sangat Baik'],
  ['199002142016022002', 'Pegawai DJPb 02', 'KPPN Tipe A1', 'Pengawas', '115.10', 'Sangat Istimewa'],
  ['198705202014031003', 'Pegawai DJPb 03', 'Direktorat Teknis', 'Administrator', '109.85', 'Baik'],
  ['199208112018012004', 'Pegawai DJPb 04', 'KPPN Tipe A2', 'Pelaksana', '113.60', 'Sangat Baik'],
  ['198611032012121005', 'Pegawai DJPb 05', 'Sekretariat Ditjen', 'Fungsional', '116.00', 'Sangat Istimewa'],
  ['199403282019022006', 'Pegawai DJPb 06', 'Kanwil DJPb Provinsi', 'Pelaksana', '110.25', 'Baik'],
] as const;

export function EmployeeTabNoAccessOverlay() {
  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-800/90 bg-slate-950/60">
      {/* Blurred static preview so no real employee data is exposed */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none p-5 blur-sm opacity-50"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <div className="space-y-1.5">
            <div className="h-5 w-56 rounded bg-slate-700/80" />
            <div className="h-3.5 w-80 rounded bg-slate-800/80" />
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-52 rounded-lg bg-slate-800/90" />
            <div className="h-9 w-28 rounded-lg bg-slate-800/90" />
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/90 text-slate-400">
              <tr>
                <th className="px-3 py-2.5 font-semibold">NIP</th>
                <th className="px-3 py-2.5 font-semibold">Nama Pegawai</th>
                <th className="px-3 py-2.5 font-semibold">Unit Eselon II</th>
                <th className="px-3 py-2.5 font-semibold">Jabatan</th>
                <th className="px-3 py-2.5 font-semibold">NKP Akhir</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {PLACEHOLDER_ROWS.map((row) => (
                <tr key={row[0]} className="bg-slate-950/40">
                  {row.map((cell, index) => (
                    <td key={index} className="px-3 py-3 font-mono">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Centered No Access warning */}
      <div
        role="alert"
        aria-live="polite"
        className="absolute inset-0 flex items-center justify-center bg-slate-950/55 p-6 backdrop-blur-[2px]"
      >
        <div className="w-full max-w-md rounded-2xl border border-amber-500/40 bg-slate-900/95 p-6 text-center shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/40 bg-amber-500/15 text-amber-300">
            <svg
              aria-hidden="true"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.5 10.5V7.875a4.5 4.5 0 10-9 0V10.5m-1.875 0h12.75c.621 0 1.125.504 1.125 1.125v8.25c0 .621-.504 1.125-1.125 1.125H5.625a1.125 1.125 0 01-1.125-1.125v-8.25c0-.621.504-1.125 1.125-1.125z"
              />
            </svg>
          </div>
          <h3 className="mt-4 text-lg font-bold tracking-tight text-amber-200">
            No Access
          </h3>
          <p className="mt-2 text-sm text-slate-300">
            Anda tidak memiliki akses ke tab <strong className="text-slate-100">Daftar Pegawai</strong>.
            Akun Visitor hanya dapat melihat ringkasan dan analisis kinerja tingkat unit.
          </p>
        </div>
      </div>
    </div>
  );
}
