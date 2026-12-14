import { useMemo, useState } from 'react';
import { CostBreakdownPanel } from './components/CostBreakdownPanel';
import { EstimateControls } from './components/EstimateControls';
import { EstimateHistoryPanel } from './components/EstimateHistoryPanel';
import { LandFormulaPanel } from './components/LandFormulaPanel';
import { RouteArcMap } from './components/RouteArcMap';
import { SavedCachePanel } from './components/SavedCachePanel';
import { useFlightEstimate } from './hooks/useFlightEstimate';
import { DEFAULT_LAND_FORMULA, isCustomLandFormula } from './utils/formatters';

type SubView = 'simulator' | 'cache' | 'history';

export function FlightEstimateTab() {
  const [subView, setSubView] = useState<SubView>('simulator');
  const [showFormulaPanel, setShowFormulaPanel] = useState(false);
  const {
    units,
    quota,
    provinces,
    originKey,
    setOriginKey,
    destKey,
    setDestKey,
    tripDirection,
    setTripDirection,
    pax,
    setPax,
    targetDate,
    setTargetDate,
    result,
    landFormula,
    setLandFormula,
    cacheItems,
    staleCacheCount,
    historyItems,
    refreshingCacheId,
    isLoadingUnits,
    isCalculating,
    error,
    handleSwap,
    handleCalculate,
    handleRefreshCacheEntry,
    handleDeleteCacheEntry,
    handleRestoreHistory,
    handleDeleteHistoryItem,
    handleClearHistory,
  } = useFlightEstimate();

  const selectedOrigin = useMemo(
    () => units.find((u) => u.unit_key === originKey) ?? null,
    [units, originKey],
  );
  const selectedDest = useMemo(
    () => units.find((u) => u.unit_key === destKey) ?? null,
    [units, destKey],
  );

  return (
    <div className="space-y-4">
      <div className="ih-panel flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/75 p-1.5">
        <button
          type="button"
          onClick={() => setSubView('simulator')}
          className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
            subView === 'simulator'
              ? 'bg-sky-500 text-white'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          Simulator Rute
        </button>
        <button
          type="button"
          onClick={() => setSubView('cache')}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
            subView === 'cache'
              ? 'bg-sky-500 text-white'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <span>Cache Tarif Tersimpan ({cacheItems.length})</span>
          {staleCacheCount > 0 && (
            <span className="rounded-full bg-amber-500/25 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
              {staleCacheCount} &gt;7h
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setSubView('history')}
          className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
            subView === 'history'
              ? 'bg-sky-500 text-white'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          Riwayat Sesi ({historyItems.length})
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {subView === 'simulator' && (
        <>
          <EstimateControls
            units={units}
            quota={quota}
            originKey={originKey}
            destKey={destKey}
            tripDirection={tripDirection}
            pax={pax}
            targetDate={targetDate}
            isLoadingUnits={isLoadingUnits}
            isCalculating={isCalculating}
            isCustomFormula={isCustomLandFormula(landFormula)}
            showFormulaPanel={showFormulaPanel}
            onToggleFormulaPanel={() => setShowFormulaPanel((prev) => !prev)}
            onChangeOrigin={setOriginKey}
            onChangeDest={setDestKey}
            onSwap={handleSwap}
            onChangeDirection={setTripDirection}
            onChangePax={setPax}
            onChangeDate={setTargetDate}
            onCalculate={() => void handleCalculate()}
          />

          {showFormulaPanel && (
            <LandFormulaPanel
              formula={landFormula}
              hasResult={result !== null}
              isCalculating={isCalculating}
              onApply={(next, recalculate) => {
                setLandFormula(next);
                setShowFormulaPanel(false);
                if (recalculate) {
                  void handleCalculate({ overrideFormula: next });
                }
              }}
              onReset={() => setLandFormula(DEFAULT_LAND_FORMULA)}
              onClose={() => setShowFormulaPanel(false)}
            />
          )}

          <div className="grid gap-5 xl:grid-cols-[1.25fr_1fr]">
            <RouteArcMap
              provinces={provinces}
              selectedOrigin={selectedOrigin}
              selectedDest={selectedDest}
              result={result}
            />

            <CostBreakdownPanel
              result={result}
              tripDirection={tripDirection}
              pax={pax}
              isCalculating={isCalculating}
              onRecalculate={(opts) => void handleCalculate(opts)}
            />
          </div>
        </>
      )}

      {subView === 'cache' && (
        <SavedCachePanel
          items={cacheItems}
          staleCount={staleCacheCount}
          quota={quota}
          refreshingId={refreshingCacheId}
          onRefresh={(id) => void handleRefreshCacheEntry(id)}
          onDelete={(id) => void handleDeleteCacheEntry(id)}
        />
      )}

      {subView === 'history' && (
        <EstimateHistoryPanel
          items={historyItems}
          onRestore={(item) => {
            handleRestoreHistory(item);
            setSubView('simulator');
          }}
          onDelete={(id) => void handleDeleteHistoryItem(id)}
          onClearAll={() => void handleClearHistory()}
        />
      )}
    </div>
  );
}
