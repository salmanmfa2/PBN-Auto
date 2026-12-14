import { useCallback, useEffect, useState } from 'react';
import { feature } from 'topojson-client';
import type { FeatureCollection, Geometry } from 'geojson';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { ProvinceProperties } from '../../../components/insight/abkMapHelpers';
import {
  calculateFlightEstimate,
  clearFlightEstimateHistory,
  deleteFlightEstimateHistoryItem,
  deleteFlightPriceCacheEntry,
  fetchFlightEstimateHistory,
  fetchFlightEstimateUnits,
  fetchFlightPriceCache,
  refreshFlightPriceCacheEntry,
} from '../../../services/api/flightEstimate';
import { readCachedTopoJson, writeCachedTopoJson } from '../../../services/insightCache';
import type {
  FlightApiQuota,
  FlightEstimateCalculateResponse,
  FlightEstimateHistoryItem,
  FlightEstimateUnitItem,
  FlightPriceCacheItem,
  ForceMode,
  LandFormulaConfig,
  TripDirection,
} from '../types';
import { DEFAULT_LAND_FORMULA } from '../utils/formatters';

type TopoShape = Topology<{
  'indonesia-38-prov-topo': GeometryCollection<ProvinceProperties>;
}>;

const SESSION_STORAGE_KEY = 'pbn.flight-estimate.session.v1';
const FORMULA_STORAGE_KEY = 'pbn.flight-estimate.formula.v1';

interface SavedSessionState {
  originKey: string;
  destKey: string;
  tripDirection: TripDirection;
  pax: number;
  targetDate: string;
  result: FlightEstimateCalculateResponse | null;
}

function readSavedSession(): Partial<SavedSessionState> {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<SavedSessionState>;
  } catch {
    return {};
  }
}

function writeSavedSession(state: SavedSessionState): void {
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function readSavedFormula(): LandFormulaConfig {
  try {
    const raw = window.localStorage.getItem(FORMULA_STORAGE_KEY);
    if (!raw) return DEFAULT_LAND_FORMULA;
    return { ...DEFAULT_LAND_FORMULA, ...(JSON.parse(raw) as Partial<LandFormulaConfig>) };
  } catch {
    return DEFAULT_LAND_FORMULA;
  }
}

function writeSavedFormula(formula: LandFormulaConfig): void {
  try {
    window.localStorage.setItem(FORMULA_STORAGE_KEY, JSON.stringify(formula));
  } catch {
    // Ignore storage errors
  }
}

export function getDefaultPlanningDateString(): string {
  const target = new Date();
  target.setDate(target.getDate() + 21);
  const offset = (3 - target.getDay() + 7) % 7;
  target.setDate(target.getDate() + offset);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(target.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function useFlightEstimate() {
  const [initialSession] = useState(() => readSavedSession());
  const [units, setUnits] = useState<FlightEstimateUnitItem[]>([]);
  const [quota, setQuota] = useState<FlightApiQuota | null>(null);
  const [provinces, setProvinces] = useState<FeatureCollection<Geometry, ProvinceProperties> | null>(null);
  const [originKey, setOriginKey] = useState(initialSession.originKey ?? '');
  const [destKey, setDestKey] = useState(initialSession.destKey ?? '');
  const [tripDirection, setTripDirection] = useState<TripDirection>(
    initialSession.tripDirection ?? 'one_way',
  );
  const [pax, setPax] = useState(initialSession.pax ?? 1);
  const [targetDate, setTargetDate] = useState<string>(
    initialSession.targetDate || getDefaultPlanningDateString(),
  );
  const [result, setResult] = useState<FlightEstimateCalculateResponse | null>(
    initialSession.result ?? null,
  );
  const [landFormula, setLandFormula] = useState<LandFormulaConfig>(() => readSavedFormula());
  const [cacheItems, setCacheItems] = useState<FlightPriceCacheItem[]>([]);
  const [staleCacheCount, setStaleCacheCount] = useState(0);
  const [historyItems, setHistoryItems] = useState<FlightEstimateHistoryItem[]>([]);
  const [refreshingCacheId, setRefreshingCacheId] = useState<number | null>(null);
  const [isLoadingUnits, setIsLoadingUnits] = useState(true);
  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    writeSavedFormula(landFormula);
  }, [landFormula]);

  useEffect(() => {
    writeSavedSession({
      originKey,
      destKey,
      tripDirection,
      pax,
      targetDate,
      result,
    });
  }, [originKey, destKey, tripDirection, pax, targetDate, result]);

  useEffect(() => {
    let active = true;
    const topoUrl = '/maps/indonesia-38-provinces.topo.json';

    const applyTopo = (topo: TopoShape) => {
      const obj = topo.objects['indonesia-38-prov-topo'] ?? Object.values(topo.objects)[0];
      if (obj) {
        setProvinces(feature(topo, obj) as FeatureCollection<Geometry, ProvinceProperties>);
      }
    };

    void readCachedTopoJson<TopoShape>(topoUrl).then((cached) => {
      if (!active) return;
      if (cached) {
        applyTopo(cached);
        return;
      }
      void fetch(topoUrl)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json() as Promise<TopoShape>;
        })
        .then((topo) => {
          if (!active) return;
          applyTopo(topo);
          void writeCachedTopoJson(topoUrl, topo);
        })
        .catch(() => {
          // Pins and route arcs still render without province polygons.
        });
    });

    return () => {
      active = false;
    };
  }, []);

  const reloadCacheAndHistory = useCallback(async () => {
    const [cacheRes, histRes] = await Promise.allSettled([
      fetchFlightPriceCache(),
      fetchFlightEstimateHistory(),
    ]);
    if (cacheRes.status === 'fulfilled') {
      setCacheItems(cacheRes.value.items);
      setStaleCacheCount(cacheRes.value.stale_count);
      setQuota(cacheRes.value.quota);
    }
    if (histRes.status === 'fulfilled') {
      setHistoryItems(histRes.value.items);
    }
  }, []);

  useEffect(() => {
    let active = true;
    setIsLoadingUnits(true);
    void fetchFlightEstimateUnits()
      .then((res) => {
        if (!active) return;
        setUnits(res.units);
        setQuota(res.quota);
        if (res.units.length >= 2) {
          setOriginKey((prev) => prev || res.units[0].unit_key);
          const defaultDest =
            res.units.find((u) => u.nearest_airport_iata === 'UPG')
            ?? res.units.find((u) => u.unit_key !== res.units[0].unit_key)
            ?? res.units[1];
          setDestKey((prev) => prev || defaultDest.unit_key);
        }
      })
      .catch((err: Error) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setIsLoadingUnits(false);
      });

    void reloadCacheAndHistory();

    return () => {
      active = false;
    };
  }, [reloadCacheAndHistory]);

  const handleSwap = useCallback(() => {
    setOriginKey(destKey);
    setDestKey(originKey);
    setError(null);
  }, [originKey, destKey]);

  const handleCalculate = useCallback(
    async (options?: {
      forceMode?: ForceMode;
      forceRefresh?: boolean;
      overrideFormula?: LandFormulaConfig;
    }) => {
      if (!originKey || !destKey) {
        setError('Pilih Unit Asal dan Unit Tujuan terlebih dahulu.');
        return;
      }
      if (originKey === destKey) {
        setError('Unit Asal dan Unit Tujuan tidak boleh sama.');
        return;
      }

      setError(null);
      setIsCalculating(true);
      try {
        const res = await calculateFlightEstimate({
          origin_unit_key: originKey,
          dest_unit_key: destKey,
          trip_direction: tripDirection,
          pax,
          target_date: targetDate || null,
          force_mode: options?.forceMode ?? 'auto',
          force_refresh: options?.forceRefresh ?? false,
          save_history: true,
          land_formula: options?.overrideFormula ?? landFormula,
        });
        setResult(res);
        setQuota(res.quota);
        void reloadCacheAndHistory();
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Gagal menghitung estimasi.');
      } finally {
        setIsCalculating(false);
      }
    },
    [originKey, destKey, tripDirection, pax, targetDate, landFormula, reloadCacheAndHistory],
  );

  const handleRefreshCacheEntry = useCallback(
    async (cacheId: number) => {
      setError(null);
      setRefreshingCacheId(cacheId);
      try {
        const refreshed = await refreshFlightPriceCacheEntry(cacheId);
        setQuota(refreshed.quota);
        if (refreshed.fallback_notice) {
          setError(refreshed.fallback_notice);
        }
        await reloadCacheAndHistory();
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Gagal memperbarui cache tarif.');
      } finally {
        setRefreshingCacheId(null);
      }
    },
    [reloadCacheAndHistory],
  );

  const handleDeleteCacheEntry = useCallback(
    async (cacheId: number) => {
      setError(null);
      try {
        await deleteFlightPriceCacheEntry(cacheId);
        await reloadCacheAndHistory();
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Gagal menghapus entri cache.');
      }
    },
    [reloadCacheAndHistory],
  );

  const handleRestoreHistory = useCallback((item: FlightEstimateHistoryItem) => {
    setError(null);
    setOriginKey(item.origin_unit_key);
    setDestKey(item.dest_unit_key);
    setTripDirection(item.trip_direction);
    setPax(item.pax);
    setTargetDate(item.target_date);
    setResult(item.snapshot);
  }, []);

  const handleDeleteHistoryItem = useCallback(
    async (historyId: number) => {
      setError(null);
      try {
        await deleteFlightEstimateHistoryItem(historyId);
        await reloadCacheAndHistory();
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Gagal menghapus riwayat.');
      }
    },
    [reloadCacheAndHistory],
  );

  const handleClearHistory = useCallback(async () => {
    setError(null);
    try {
      await clearFlightEstimateHistory();
      setHistoryItems([]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal membersihkan riwayat.');
    }
  }, []);

  return {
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
  };
}
