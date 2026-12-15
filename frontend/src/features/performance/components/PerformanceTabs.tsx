import {
  PERFORMANCE_TABS,
  type PerformanceTabId,
} from '../utils/performanceConstants';

interface PerformanceTabsProps {
  activeTab: PerformanceTabId;
  onChange: (tab: PerformanceTabId) => void;
}

export function PerformanceTabs({ activeTab, onChange }: PerformanceTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Analisis kinerja"
      className="perf-panel inline-flex flex-wrap gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/75 p-1.5"
    >
      {PERFORMANCE_TABS.map((tab) => (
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
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
            {tab.id === 'overview' ? (
              <>
                <path d="M4 19V5m0 14h16" />
                <path d="m7 15 4-4 3 2 5-6" />
              </>
            ) : tab.id === 'units' ? (
              <>
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M3 9h18M9 9v11m6-11v11" />
              </>
            ) : tab.id === 'employees' ? (
              <>
                <circle cx="9" cy="8" r="3" />
                <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6m2-9a3 3 0 1 0 0-6m1 9c2.2.6 3.8 2.6 4 5" />
              </>
            ) : (
              <>
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6M8 13h8M8 17h5" />
              </>
            )}
          </svg>
          {tab.label}
        </button>
      ))}
    </div>
  );
}
