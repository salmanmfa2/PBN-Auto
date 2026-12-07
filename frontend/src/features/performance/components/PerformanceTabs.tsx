export type PerformanceTabId =
  | 'overview'
  | 'units'
  | 'employees'
  | 'mining-skep-nkp';

interface PerformanceTabsProps {
  activeTab: PerformanceTabId;
  onChange: (tab: PerformanceTabId) => void;
}

const tabs: Array<{ id: PerformanceTabId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'units', label: 'Unit Eselon II' },
  { id: 'employees', label: 'Daftar Pegawai' },
  { id: 'mining-skep-nkp', label: 'Mining PDF SKEP NKP' },
];

export function PerformanceTabs({ activeTab, onChange }: PerformanceTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Analisis kinerja"
      className="perf-panel inline-flex flex-wrap gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/75 p-1.5"
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          id={`performance-tab-${tab.id}`}
          aria-selected={activeTab === tab.id}
          aria-controls={`performance-panel-${tab.id}`}
          onClick={() => onChange(tab.id)}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === tab.id
              ? 'bg-sky-500 text-white shadow-sm'
              : 'text-slate-400 hover:bg-slate-800/75 hover:text-slate-100'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
