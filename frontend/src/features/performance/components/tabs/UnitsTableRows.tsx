import { Fragment } from 'react';
import {
  UnitComparisonButton,
  UnitMetricCells,
} from '../../../../components/performance/PerformanceComparisons';
import type { PerformanceDashboardResponse } from '../../api/performanceTypes';

interface UnitsTableRowsProps {
  units: PerformanceDashboardResponse['units'];
  liteView: boolean;
  hasPreviousPeriod: boolean;
  isUnitExpanded: (key: string) => boolean;
  onToggleUnitExpanded: (key: string) => void;
  onOpenComparison: (target: {
    label: string;
    unitEselonII: string;
    unitEselonIII?: string;
    unitEselonIV?: string;
  }) => void;
}

export function UnitsTableRows({
  units,
  liteView,
  hasPreviousPeriod,
  isUnitExpanded,
  onToggleUnitExpanded,
  onOpenComparison,
}: UnitsTableRowsProps) {
  return (
    <>
      {units.map((unit) => {
        const unitKey = JSON.stringify([unit.label]);
        const expanded = isUnitExpanded(unitKey);
        return (
          <Fragment key={unitKey}>
            <tr className="bg-slate-800/45 transition-colors hover:bg-slate-800/75">
              <td className="perf-sticky-cell-parent sticky left-0 bg-surface-800 px-3 py-3 font-semibold text-slate-100">
                <button
                  type="button"
                  onClick={() => onToggleUnitExpanded(unitKey)}
                  aria-expanded={expanded}
                  disabled={unit.children.length === 0}
                  className="mr-2 inline-flex size-5 items-center justify-center rounded border border-slate-700 bg-slate-900/70 font-mono text-xs text-sky-300 transition hover:border-sky-400 disabled:border-transparent disabled:bg-transparent disabled:text-slate-600"
                  aria-label={`${expanded ? 'Tutup' : 'Buka'} rincian ${unit.label}`}
                >
                  {expanded ? '−' : '+'}
                </button>
                {unit.label}
              </td>
              <UnitMetricCells metrics={unit} liteView={liteView} />
              <td className="px-3 py-3">
                <UnitComparisonButton
                  unit={unit.label}
                  disabled={!hasPreviousPeriod}
                  onClick={() => onOpenComparison({
                    label: unit.label,
                    unitEselonII: unit.label,
                  })}
                />
              </td>
            </tr>
            {expanded && unit.children.map((child) => {
              const childKey = JSON.stringify([unit.label, child.label]);
              const childExpanded = isUnitExpanded(childKey);
              return (
                <Fragment key={childKey}>
                  <tr className="transition-colors hover:bg-slate-800/45">
                    <td className="perf-sticky-cell sticky left-0 bg-surface-900 px-3 py-3 pl-9 text-slate-200">
                      <button
                        type="button"
                        onClick={() => onToggleUnitExpanded(childKey)}
                        aria-expanded={childExpanded}
                        disabled={child.children.length === 0}
                        className="mr-2 inline-flex size-5 items-center justify-center rounded border border-slate-700 bg-slate-900/70 font-mono text-xs text-sky-300 transition hover:border-sky-400 disabled:border-transparent disabled:bg-transparent disabled:text-slate-600"
                        aria-label={`${childExpanded ? 'Tutup' : 'Buka'} rincian ${child.label}`}
                      >
                        {childExpanded ? '−' : '+'}
                      </button>
                      {child.label}
                    </td>
                    <UnitMetricCells metrics={child} liteView={liteView} />
                    <td className="px-3 py-3">
                      <UnitComparisonButton
                        unit={child.label}
                        disabled={!hasPreviousPeriod}
                        onClick={() => onOpenComparison({
                          label: `${unit.label} · ${child.label}`,
                          unitEselonII: unit.label,
                          unitEselonIII: child.label,
                        })}
                      />
                    </td>
                  </tr>
                  {childExpanded && child.children.map((grandchild) => (
                    <tr
                      key={JSON.stringify([unit.label, child.label, grandchild.label])}
                      className="transition-colors hover:bg-slate-800/45"
                    >
                      <td className="perf-sticky-cell sticky left-0 bg-surface-900 px-3 py-3 pl-16 text-slate-400">
                        <span className="mr-1.5 text-slate-600" aria-hidden="true">└</span>
                        {grandchild.label}
                      </td>
                      <UnitMetricCells metrics={grandchild} liteView={liteView} />
                      <td className="px-3 py-3">
                        <UnitComparisonButton
                          unit={grandchild.label}
                          disabled={!hasPreviousPeriod}
                          onClick={() => onOpenComparison({
                            label: `${unit.label} · ${child.label} · ${grandchild.label}`,
                            unitEselonII: unit.label,
                            unitEselonIII: child.label,
                            unitEselonIV: grandchild.label,
                          })}
                        />
                      </td>
                    </tr>
                  ))}
                </Fragment>
              );
            })}
          </Fragment>
        );
      })}
    </>
  );
}
