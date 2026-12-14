import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import { select } from 'd3-selection';
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { MobileAbkUnitCards } from '../../features/insight/components/MobileAbkUnitCards';
import { MobileAbkUnitSheet } from '../../features/insight/components/MobileAbkUnitSheet';
import { useViewport } from '../../hooks/useViewport';
import * as apiClient from '../../services/api';
import { ResponsiveDataView } from '../mobile/ResponsiveDataView';
import { TouchMapGuard } from '../mobile/TouchMapGuard';
import {
  buildFilterCacheKey,
  readAbkMapUiPrefs,
  readCachedTopoJson,
  readInsightCache,
  writeAbkMapUiPrefs,
  writeCachedTopoJson,
  writeInsightCache,
} from '../../services/insightCache';
import type { PbnAbkMapResponse, PbnAbkUnitItem, PbnDashboardFilters } from '../../types';
import {
  classifyStatus,
  classifyZona,
  computeMetric,
  getSchemeLabels,
  REGION_PRESETS,
  STATUS_COLORS,
  UNIT_ZONA_OPTIONS,
  unitMatchesRegionPreset,
  ZONA_BADGE_CLASSES,
  ZONA_COLORS,
  ZONA_LABELS,
  ZONA_SORT_ORDER,
  type HorizonMode,
  type ProvinceProperties,
  type RegionPreset,
  type StandardMode,
  type StatusFilter,
  type ThresholdScheme,
  type UnitSortMode,
  type ZonaFilter,
  type ZonaKey,
} from './abkMapHelpers';
import { exportAbkMapToPng, type MapExportTheme } from './abkMapExport';
import { AbkMapSummaryStrip } from './AbkMapSummaryStrip';
import { MutationSimulationPanel } from './MutationSimulationPanel';

const SVG_WIDTH = 920;
const SVG_HEIGHT = 380;

interface AbkMapPanelProps {
  filters: PbnDashboardFilters;
  canManageStandards?: boolean;
  canSimulateMutation?: boolean;
  refreshNonce?: number;
  onOpenStandards?: () => void;
}

export function AbkMapPanel({
  filters,
  canManageStandards = false,
  canSimulateMutation = false,
  refreshNonce = 0,
  onOpenStandards,
}: AbkMapPanelProps) {
  const { isMobile } = useViewport();
  const [mapInteractive, setMapInteractive] = useState(false);
  const [unitViewMode, setUnitViewMode] = useState<'cards' | 'table'>('cards');
  const [initialPrefs] = useState(() => readAbkMapUiPrefs());
  const [data, setData] = useState<PbnAbkMapResponse | null>(null);
  const [provinces, setProvinces] = useState<FeatureCollection<Geometry, ProvinceProperties> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<StandardMode>(initialPrefs.mode ?? 'total');
  const [horizon, setHorizon] = useState<HorizonMode>(initialPrefs.horizon ?? 'current');
  const [scheme, setScheme] = useState<ThresholdScheme>(initialPrefs.scheme ?? 'ideal_range');
  const [sortMode, setSortMode] = useState<UnitSortMode>(initialPrefs.sortMode ?? 'pct_asc');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [zonaFilter, setZonaFilter] = useState<ZonaFilter>(
    (initialPrefs.zonaFilter as ZonaFilter) ?? 'all',
  );
  const [viewportKey, setViewportKey] = useState(initialPrefs.viewportKey ?? 'all');
  const [kelasFilter, setKelasFilter] = useState(initialPrefs.kelasFilter ?? 'all');
  const [showInactive, setShowInactive] = useState(false);
  const [showSimulation, setShowSimulation] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [isExportingImage, setIsExportingImage] = useState(false);
  const [togglingUnitId, setTogglingUnitId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState<number | null>(null);
  const [hoveredUnitId, setHoveredUnitId] = useState<number | null>(null);
  const [hoveredProvince, setHoveredProvince] = useState<string | null>(null);
  const [transform, setTransform] = useState<ZoomTransform>(zoomIdentity);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomBehaviorRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showExportMenu) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setShowExportMenu(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowExportMenu(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [showExportMenu]);

  useEffect(() => {
    writeAbkMapUiPrefs({ mode, horizon, scheme, sortMode, kelasFilter, zonaFilter, viewportKey });
  }, [mode, horizon, scheme, sortMode, kelasFilter, zonaFilter, viewportKey]);

  useEffect(() => {
    let active = true;
    const topoUrl = '/maps/indonesia-38-provinces.topo.json';
    type TopoShape = Topology<{ 'indonesia-38-prov-topo': GeometryCollection<ProvinceProperties> }>;
    const applyTopo = (topo: TopoShape) => {
      const obj = topo.objects['indonesia-38-prov-topo'] ?? Object.values(topo.objects)[0];
      if (obj) {
        const fc = feature(topo, obj) as FeatureCollection<Geometry, ProvinceProperties>;
        setProvinces(fc);
      }
    };

    void readCachedTopoJson<TopoShape>(topoUrl).then((cached) => {
      if (active && cached) {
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
          // Non-fatal: pins still render if TopoJSON fails to load
        });
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const cacheKey = buildFilterCacheKey('abk-map', filters);
    let hasCached = false;

    setError(null);
    if (refreshNonce === 0) {
      void readInsightCache<PbnAbkMapResponse>(cacheKey).then((cached) => {
        if (active && cached) {
          hasCached = true;
          setData(cached);
          setIsLoading(false);
        }
      });
    }

    if (!hasCached) setIsLoading(true);
    void apiClient
      .getPbnOpenDatabaseAbkMap(filters)
      .then((res) => {
        if (!active) return;
        setData(res);
        void writeInsightCache(cacheKey, res);
      })
      .catch((err: Error) => {
        if (active && !hasCached) setError(err.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters, refreshNonce]);

  const projection = useMemo(() => {
    const proj = geoMercator();
    if (provinces && provinces.features.length > 0) {
      proj.fitExtent(
        [
          [16, 14],
          [SVG_WIDTH - 16, SVG_HEIGHT - 14],
        ],
        provinces,
      );
    } else {
      proj.center([118.0, -2.5]).scale(980).translate([SVG_WIDTH / 2, SVG_HEIGHT / 2]);
    }
    return proj;
  }, [provinces]);

  const pathGenerator = useMemo(() => geoPath().projection(projection), [projection]);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const behavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 14])
      .translateExtent([
        [-120, -80],
        [SVG_WIDTH + 120, SVG_HEIGHT + 80],
      ])
      .on('zoom', (event) => {
        setTransform(event.transform);
      });
    zoomBehaviorRef.current = behavior;
    select(svgEl).call(behavior);
    return () => {
      select(svgEl).on('.zoom', null);
    };
  }, []);

  const applyPreset = useCallback(
    (preset: RegionPreset) => {
      setViewportKey(preset.key);
      setSelectedUnitId((prev) => {
        if (prev === null) return null;
        const current = data?.units.find((u) => u.id === prev);
        return current && !unitMatchesRegionPreset(current, preset.key) ? null : prev;
      });
      const svgEl = svgRef.current;
      const behavior = zoomBehaviorRef.current;
      if (!svgEl || !behavior) return;
      if (preset.key === 'all') {
        select(svgEl).call(behavior.transform, zoomIdentity);
        return;
      }
      const projected = projection([preset.lon, preset.lat]);
      if (!projected) return;
      const [px, py] = projected;
      const next = zoomIdentity
        .translate(SVG_WIDTH / 2, SVG_HEIGHT / 2)
        .scale(preset.scale)
        .translate(-px, -py);
      select(svgEl).call(behavior.transform, next);
    },
    [projection, data?.units],
  );

  const stepZoom = useCallback((factor: number) => {
    const svgEl = svgRef.current;
    const behavior = zoomBehaviorRef.current;
    if (!svgEl || !behavior) return;
    select(svgEl).call(behavior.scaleBy, factor);
  }, []);

  const kelasOptions = useMemo(() => {
    if (!data) return [];
    const values = new Set<string>();
    for (const u of data.units) {
      const tipe = (u.kelas || u.unit_type || '').trim();
      if (tipe) values.add(tipe);
    }
    return Array.from(values).sort((a, b) => a.localeCompare(b));
  }, [data]);

  const schemeLabels = useMemo(() => getSchemeLabels(scheme), [scheme]);
  const isZonaMode = scheme === 'zona';

  const baseUnitsWithoutZona = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.units.filter((u) => {
      if (!showInactive && u.is_active === false) return false;
      if (!unitMatchesRegionPreset(u, viewportKey)) return false;
      if (kelasFilter !== 'all') {
        const tipe = (u.kelas || u.unit_type || '').trim();
        if (tipe !== kelasFilter) return false;
      }
      if (!q) return true;
      return [u.unit_name, u.kode_unit, u.provinsi, u.region, u.zona]
        .some((v) => v?.toLowerCase().includes(q));
    });
  }, [data, showInactive, viewportKey, kelasFilter, search]);

  const baseFilteredUnits = useMemo(() => {
    if (zonaFilter === 'all') return baseUnitsWithoutZona;
    return baseUnitsWithoutZona.filter(
      (u) => u.is_active !== false && classifyZona(u.zona) === zonaFilter,
    );
  }, [baseUnitsWithoutZona, zonaFilter]);

  const activeBaseUnits = useMemo(
    () => baseFilteredUnits.filter((unit) => unit.is_active !== false),
    [baseFilteredUnits],
  );

  const filteredUnits = useMemo(() => {
    const statusFiltered = isZonaMode || statusFilter === 'all'
      ? baseFilteredUnits
      : baseFilteredUnits.filter((unit) => {
        if (unit.is_active === false) return false;
        const m = computeMetric(unit, mode, horizon);
        return classifyStatus(m.bezetting, m.standard, m.pct, scheme) === statusFilter;
      });
    if (sortMode === 'template') {
      return [...statusFiltered].sort((a, b) => a.id - b.id);
    }
    if (isZonaMode) {
      return [...statusFiltered].sort((a, b) => {
        const za = ZONA_SORT_ORDER[classifyZona(a.zona)];
        const zb = ZONA_SORT_ORDER[classifyZona(b.zona)];
        if (za === zb) return a.id - b.id;
        return sortMode === 'pct_asc' ? za - zb : zb - za;
      });
    }
    return [...statusFiltered].sort((a, b) => {
      const ma = computeMetric(a, mode, horizon);
      const mb = computeMetric(b, mode, horizon);
      if (ma.pct === null && mb.pct === null) return a.id - b.id;
      if (ma.pct === null) return 1;
      if (mb.pct === null) return -1;
      return sortMode === 'pct_asc' ? ma.pct - mb.pct : mb.pct - ma.pct;
    });
  }, [baseFilteredUnits, isZonaMode, statusFilter, sortMode, mode, horizon, scheme]);

  // Project unit coordinates and spiderfy co-located units (e.g. Kanwil + KPPN in same compound)
  const projectedMarkers = useMemo(() => {
    const raw: Array<{ unit: PbnAbkUnitItem; x: number; y: number }> = [];
    for (const unit of filteredUnits) {
      if (unit.latitude === null || unit.longitude === null) continue;
      const pt = projection([unit.longitude, unit.latitude]);
      if (!pt) continue;
      raw.push({ unit, x: pt[0], y: pt[1] });
    }
    const buckets = new Map<string, typeof raw>();
    for (const item of raw) {
      const key = `${Math.round(item.x / 3)}_${Math.round(item.y / 3)}`;
      const group = buckets.get(key) ?? [];
      group.push(item);
      buckets.set(key, group);
    }
    const result: Array<{ unit: PbnAbkUnitItem; x: number; y: number; baseX: number; baseY: number }> = [];
    const spreadRadius = 4.2 / Math.sqrt(transform.k);
    for (const group of buckets.values()) {
      if (group.length === 1) {
        const only = group[0];
        result.push({ ...only, baseX: only.x, baseY: only.y });
      } else {
        group.forEach((item, idx) => {
          const angle = (2 * Math.PI * idx) / group.length - Math.PI / 2;
          result.push({
            unit: item.unit,
            x: item.x + Math.cos(angle) * spreadRadius,
            y: item.y + Math.sin(angle) * spreadRadius,
            baseX: item.x,
            baseY: item.y,
          });
        });
      }
    }
    return result;
  }, [filteredUnits, projection, transform.k]);

  const markerById = useMemo(
    () => new Map(projectedMarkers.map((m) => [m.unit.id, m])),
    [projectedMarkers],
  );

  // Province fulfillment lookup for subtle choropleth shading (neutral in Zona Unit mode)
  const provinceStatusMap = useMemo(() => {
    const statusMap = new Map<string, string>();
    if (isZonaMode) return statusMap;
    const byProv = new Map<string, { bez: number; std: number }>();
    for (const unit of activeBaseUnits) {
      if (!unit.provinsi) continue;
      const key = unit.provinsi.trim().toLowerCase();
      const m = computeMetric(unit, mode, horizon);
      if (m.standard === null || m.standard <= 0) continue;
      const cur = byProv.get(key) ?? { bez: 0, std: 0 };
      cur.bez += m.bezetting;
      cur.std += m.standard;
      byProv.set(key, cur);
    }
    for (const [k, v] of byProv.entries()) {
      if (v.std > 0) {
        const pct = Math.round((v.bez * 1000) / v.std) / 10;
        statusMap.set(k, STATUS_COLORS[classifyStatus(v.bez, v.std, pct, scheme)]);
      }
    }
    return statusMap;
  }, [activeBaseUnits, isZonaMode, mode, horizon, scheme]);

  const statusCounts = useMemo(() => {
    const counts = { under: 0, ideal: 0, over: 0, unset: 0 };
    for (const unit of activeBaseUnits) {
      const m = computeMetric(unit, mode, horizon);
      counts[classifyStatus(m.bezetting, m.standard, m.pct, scheme)] += 1;
    }
    return counts;
  }, [activeBaseUnits, mode, horizon, scheme]);

  const zonaCounts = useMemo(() => {
    const counts: Record<ZonaKey, number> = {
      Perintis: 0,
      Berkembang: 0,
      Mapan: 0,
      Strategis: 0,
      unset: 0,
    };
    for (const unit of baseUnitsWithoutZona) {
      if (unit.is_active === false) continue;
      counts[classifyZona(unit.zona)] += 1;
    }
    return counts;
  }, [baseUnitsWithoutZona]);

  const selectedUnit = useMemo(
    () => data?.units.find((u) => u.id === selectedUnitId) ?? null,
    [data, selectedUnitId],
  );
  const hoveredUnit = useMemo(
    () => data?.units.find((u) => u.id === hoveredUnitId) ?? null,
    [data, hoveredUnitId],
  );

  // Supervisory arcs from selected Kanwil to same-province KPPNs (or from selected KPPN to its Kanwil)
  const hierarchyArcs = useMemo(() => {
    if (!selectedUnit || !selectedUnit.provinsi) return [];
    const selectedMarker = markerById.get(selectedUnit.id);
    if (!selectedMarker) return [];
    const provKey = selectedUnit.provinsi.trim().toLowerCase();
    if (selectedUnit.unit_type === 'Kantor Wilayah') {
      return projectedMarkers
        .filter((m) => m.unit.id !== selectedUnit.id && m.unit.provinsi?.trim().toLowerCase() === provKey)
        .map((target) => ({ from: selectedMarker, to: target }));
    }
    const kanwil = projectedMarkers.find(
      (m) => m.unit.unit_type === 'Kantor Wilayah' && m.unit.provinsi?.trim().toLowerCase() === provKey,
    );
    return kanwil ? [{ from: kanwil, to: selectedMarker }] : [];
  }, [selectedUnit, markerById, projectedMarkers]);

  const overallMetrics = useMemo(() => {
    if (!data) return { bez: 0, std: 0, pct: null as number | null };
    let bez = 0;
    let std = 0;
    for (const unit of activeBaseUnits) {
      const m = computeMetric(unit, mode, horizon);
      if (m.standard !== null && m.standard > 0) {
        bez += m.bezetting;
        std += m.standard;
      }
    }
    const pct = std > 0 ? Math.round((bez * 1000) / std) / 10 : null;
    return { bez, std, pct };
  }, [data, activeBaseUnits, mode, horizon]);

  const activeRegionPreset = useMemo(
    () => REGION_PRESETS.find((p) => p.key === viewportKey) ?? REGION_PRESETS[0],
    [viewportKey],
  );

  const activeRegionLabel = useMemo(() => {
    if (viewportKey === 'all') return 'Pemenuhan Nasional';
    return `Pemenuhan ${activeRegionPreset.label}`;
  }, [viewportKey, activeRegionPreset]);

  const handleExportMapImage = useCallback(
    async (theme: MapExportTheme) => {
      const svgEl = svgRef.current;
      if (!svgEl) return;
      setShowExportMenu(false);
      setIsExportingImage(true);
      setError(null);
      try {
        await exportAbkMapToPng(svgEl, theme, {
          regionLabel: activeRegionPreset.label,
          regionKey: activeRegionPreset.key,
          mode,
          horizon,
          scheme,
          statusFilter,
          zonaFilter,
          kelasFilter,
          search,
          overallLabel: activeRegionLabel,
          overallPct: overallMetrics.pct,
          overallBez: overallMetrics.bez,
          overallStd: overallMetrics.std,
          statusCounts,
          schemeLabels,
          zonaCounts,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal mengekspor gambar peta.');
      } finally {
        setIsExportingImage(false);
      }
    },
    [
      activeRegionPreset,
      activeRegionLabel,
      mode,
      horizon,
      scheme,
      statusFilter,
      zonaFilter,
      kelasFilter,
      search,
      overallMetrics,
      statusCounts,
      schemeLabels,
      zonaCounts,
    ],
  );

  const inactiveCount = useMemo(
    () => (data ? data.units.filter((u) => u.is_active === false).length : 0),
    [data],
  );

  const handleToggleUnitActive = useCallback(async (unit: PbnAbkUnitItem) => {
    const nextActive = unit.is_active === false;
    setTogglingUnitId(unit.id);
    setError(null);
    try {
      await apiClient.setUnitStandardActive(unit.id, nextActive);
      const refreshed = await apiClient.getPbnOpenDatabaseAbkMap(filters);
      setData(refreshed);
      void writeInsightCache(buildFilterCacheKey('abk-map', filters), refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status aktif unit.');
    } finally {
      setTogglingUnitId(null);
    }
  }, [filters]);

  const invScale = 1 / Math.sqrt(transform.k);

  return (
    <section className="ih-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-100">
            {isZonaMode
              ? 'Peta Klasifikasi Zona Unit Kerja'
              : 'Peta Pemenuhan Standar Pegawai (Bezetting vs ABK)'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            {isZonaMode
              ? `Klasifikasi Zona Unit 38 provinsi Indonesia (${data?.units.filter((u) => u.is_active !== false && Boolean(u.zona)).length ?? 0} unit memiliki Zona)`
              : `Pemetaan geografis 38 provinsi Indonesia (${data?.summary.configured_total_units ?? 0} unit total · ${data?.summary.configured_staff_units ?? 0} unit staf terisi)`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canSimulateMutation && (
            <button
              type="button"
              aria-pressed={showSimulation}
              onClick={() => setShowSimulation((open) => !open)}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                showSimulation
                  ? 'border-sky-400 bg-sky-500 text-white shadow-sm'
                  : 'border-sky-500/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
              }`}
            >
              {showSimulation ? 'Tutup Simulasi Mutasi' : 'Simulasi Mutasi'}
            </button>
          )}
          {canManageStandards && onOpenStandards && (
            <button
              type="button"
              onClick={onOpenStandards}
              className="btn-primary !rounded-xl !px-3 !py-2 text-xs font-semibold"
            >
              Kelola Standar Unit
            </button>
          )}
          <div className="inline-flex rounded-xl border border-slate-700 bg-slate-950/60 p-0.5">
            <button
              type="button"
              onClick={() => setMode('total')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                mode === 'total' ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Total Standar
            </button>
            <button
              type="button"
              onClick={() => setMode('staff')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                mode === 'staff' ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Staf (Es. 5,7,8,9,10)
            </button>
          </div>

          <div className="inline-flex rounded-xl border border-slate-700 bg-slate-950/60 p-0.5">
            <button
              type="button"
              onClick={() => setHorizon('current')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                horizon === 'current' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Saat Ini
            </button>
            <button
              type="button"
              onClick={() => setHorizon('post_1y')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                horizon === 'post_1y' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Proyeksi -1 Th Pensiun
            </button>
          </div>

          <div className="inline-flex rounded-xl border border-slate-700 bg-slate-950/60 p-0.5" role="group" aria-label="Skema standar ABK">
            <button
              type="button"
              aria-pressed={scheme === 'ideal_range'}
              onClick={() => setScheme('ideal_range')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                scheme === 'ideal_range' ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Ideal (75–125%)
            </button>
            <button
              type="button"
              aria-pressed={scheme === 'exact'}
              onClick={() => setScheme('exact')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                scheme === 'exact' ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Tepat Standar (100%)
            </button>
            <button
              type="button"
              aria-pressed={scheme === 'zona'}
              onClick={() => setScheme('zona')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                scheme === 'zona' ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Zona Unit
            </button>
          </div>
        </div>
      </div>

      {/* Summary Strip (Interactive Status / Zona Filters) */}
      {showSimulation && canSimulateMutation ? (
        <MutationSimulationPanel
          units={data?.units ?? []}
          provinces={provinces}
          mode={mode}
          horizon={horizon}
          scheme={scheme === 'zona' ? 'ideal_range' : scheme}
          onClose={() => setShowSimulation(false)}
        />
      ) : (
        <>
      <AbkMapSummaryStrip
        scheme={scheme}
        activeRegionLabel={activeRegionLabel}
        overallMetrics={overallMetrics}
        statusFilter={statusFilter}
        statusCounts={statusCounts}
        schemeLabels={schemeLabels}
        onSelectStatus={setStatusFilter}
        zonaFilter={zonaFilter}
        zonaCounts={zonaCounts}
        onToggleZona={(key) => setZonaFilter((cur) => (cur === key ? 'all' : key))}
      />

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-rose-700/50 bg-rose-900/20 px-4 py-2.5 text-xs text-rose-200">
          {error}
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        {/* Interactive Indonesia Map */}
        <div className="flex flex-col rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="no-scrollbar flex flex-nowrap gap-1 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0">
              {REGION_PRESETS.map((vp) => (
                <button
                  key={vp.key}
                  type="button"
                  onClick={() => applyPreset(vp)}
                  className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-medium transition sm:min-h-0 sm:px-2 sm:py-0.5 ${
                    viewportKey === vp.key
                      ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                      : 'border-slate-800 text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                  }`}
                >
                  {vp.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <div ref={exportMenuRef} className="relative">
                <button
                  type="button"
                  disabled={isExportingImage || isLoading}
                  aria-haspopup="menu"
                  aria-expanded={showExportMenu}
                  onClick={() => setShowExportMenu((open) => !open)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-3"
                  >
                    <path d="M12 3v12m0 0-4-4m4 4 4-4" />
                    <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                  </svg>
                  <span>{isExportingImage ? 'Mengekspor…' : 'Download PNG'}</span>
                </button>
                {showExportMenu && (
                  <div
                    role="menu"
                    aria-label="Pilih tema gambar peta"
                    className="absolute right-0 z-30 mt-1 w-44 overflow-hidden rounded-xl border border-slate-700 bg-slate-900 p-1 shadow-xl"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleExportMapImage('dark')}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-200 transition hover:bg-slate-800"
                    >
                      <span className="size-2.5 rounded-full border border-slate-500 bg-slate-950" />
                      <span>Mode Gelap (Dark)</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleExportMapImage('light')}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-200 transition hover:bg-slate-800"
                    >
                      <span className="size-2.5 rounded-full border border-slate-400 bg-sky-100" />
                      <span>Mode Terang (Light)</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="inline-flex overflow-hidden rounded-lg border border-slate-800 bg-slate-900 text-xs">
                <button
                  type="button"
                  onClick={() => stepZoom(1.4)}
                  title="Perbesar peta"
                  className="px-2 py-0.5 text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => stepZoom(1 / 1.4)}
                  title="Perkecil peta"
                  className="border-l border-slate-800 px-2 py-0.5 text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(REGION_PRESETS[0])}
                  title="Reset zoom"
                  className="border-l border-slate-800 px-2 py-0.5 text-[10px] text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>

          <div className="mb-2 flex min-h-[26px] items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              {hoveredUnit ? (
                <span className="inline-block max-w-full truncate rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200">
                  {hoveredUnit.unit_name}: {(() => {
                    const m = computeMetric(hoveredUnit, mode, horizon);
                    if (isZonaMode) {
                      return `Zona ${ZONA_LABELS[classifyZona(hoveredUnit.zona)]} · ${m.bezetting} peg.`;
                    }
                    return m.pct !== null ? `${m.bezetting}/${m.standard} (${m.pct}%)` : `${m.bezetting} peg. (Belum diatur)`;
                  })()}
                </span>
              ) : hoveredProvince ? (
                <span className="inline-block max-w-full truncate rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[11px] text-slate-200">
                  Provinsi: {hoveredProvince}
                </span>
              ) : (
                <span className="inline-block rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-0.5 text-[11px] text-slate-500">
                  Unselected
                </span>
              )}
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <label htmlFor="abk-map-tipe-filter" className="text-[11px] text-slate-400">
                  Tipe:
                </label>
                <select
                  id="abk-map-tipe-filter"
                  value={kelasFilter}
                  onChange={(e) => setKelasFilter(e.target.value)}
                  className="input py-0.5 pl-2 pr-6 text-[11px]"
                >
                  <option value="all">Semua Tipe</option>
                  {kelasOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <label htmlFor="abk-map-zona-filter" className="text-[11px] text-slate-400">
                  Zona:
                </label>
                <select
                  id="abk-map-zona-filter"
                  value={zonaFilter}
                  onChange={(e) => setZonaFilter(e.target.value as ZonaFilter)}
                  className="input py-0.5 pl-2 pr-6 text-[11px]"
                >
                  <option value="all">Semua Zona</option>
                  {UNIT_ZONA_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                  <option value="unset">{ZONA_LABELS.unset}</option>
                </select>
              </div>
            </div>
          </div>

          <TouchMapGuard
            isMobile={isMobile}
            isInteractive={mapInteractive}
            onToggleInteractive={() => setMapInteractive((v) => !v)}
            onZoomIn={() => stepZoom(1.4)}
            onZoomOut={() => stepZoom(1 / 1.4)}
            onReset={() => applyPreset(REGION_PRESETS[0])}
          >
            <div
              className="relative w-full overflow-hidden rounded-lg border border-slate-800/80"
              style={{ backgroundColor: 'var(--ih-map-ocean)' }}
            >
            {isLoading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/60 text-xs text-slate-300">
                Memuat peta standar unit…
              </div>
            )}
            <svg
              ref={svgRef}
              viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
              className="h-[320px] w-full cursor-grab select-none active:cursor-grabbing sm:h-[360px]"
              role="img"
              aria-label="Peta Indonesia Pemenuhan Standar Unit Kerja"
            >
              <g transform={transform.toString()}>
                {/* 38 Province Vector Geometry */}
                {provinces?.features.map((feat, idx) => {
                  const provName = feat.properties?.PROVINSI ?? '';
                  const provFill = provinceStatusMap.get(provName.trim().toLowerCase()) ?? null;
                  const isHovered = hoveredProvince === provName;
                  const fillColor = provFill ?? 'var(--ih-map-land)';
                  return (
                    <path
                      key={feat.properties?.KODE_PROV ?? idx}
                      d={pathGenerator(feat) ?? undefined}
                      fill={fillColor}
                      fillOpacity={provFill !== null ? (isHovered ? 0.35 : 0.22) : (isHovered ? 0.95 : 0.88)}
                      stroke={isHovered ? 'var(--ih-map-hover-stroke)' : 'var(--ih-map-border)'}
                      strokeWidth={(isHovered ? 1.2 : 0.65) / transform.k}
                      onMouseEnter={() => setHoveredProvince(provName || null)}
                      onMouseLeave={() => setHoveredProvince(null)}
                    />
                  );
                })}

                {/* Kanwil <-> KPPN Supervisory Arcs */}
                {hierarchyArcs.map(({ from, to }) => {
                  const mx = (from.x + to.x) / 2;
                  const my = (from.y + to.y) / 2 - Math.hypot(to.x - from.x, to.y - from.y) * 0.16;
                  return (
                    <path
                      key={`arc-${from.unit.id}-${to.unit.id}`}
                      d={`M ${from.x} ${from.y} Q ${mx} ${my} ${to.x} ${to.y}`}
                      fill="none"
                      stroke="#38bdf8"
                      strokeOpacity={0.55}
                      strokeWidth={1.1 * invScale}
                      strokeDasharray={`${3 * invScale} ${2 * invScale}`}
                      pointerEvents="none"
                    />
                  );
                })}

                {/* Unit Markers */}
                {projectedMarkers.map(({ unit, x, y }) => {
                  const isUnitActive = unit.is_active !== false;
                  const metric = computeMetric(unit, mode, horizon);
                  const statusKey = classifyStatus(metric.bezetting, metric.standard, metric.pct, scheme);
                  const zonaKey = classifyZona(unit.zona);
                  const fill = !isUnitActive
                    ? '#475569'
                    : isZonaMode
                      ? ZONA_COLORS[zonaKey]
                      : STATUS_COLORS[statusKey];
                  const isSelected = unit.id === selectedUnitId;
                  const isHovered = unit.id === hoveredUnitId;
                  const isKanwil = unit.unit_type === 'Kantor Wilayah';
                  const baseRadius = isSelected || isHovered ? 6.5 : isKanwil ? 4.8 : 3.3;
                  const radius = baseRadius * invScale;

                  return (
                    <g
                      key={unit.id}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredUnitId(unit.id)}
                      onMouseLeave={() => setHoveredUnitId(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedUnitId(unit.id);
                      }}
                    >
                      {isSelected && (
                        <circle
                          cx={x}
                          cy={y}
                          r={10 * invScale}
                          fill="none"
                          stroke="#38bdf8"
                          strokeWidth={1.6 * invScale}
                        />
                      )}
                      <circle
                        cx={x}
                        cy={y}
                        r={radius}
                        fill={fill}
                        fillOpacity={0.94}
                        stroke="var(--ih-map-marker-stroke)"
                        strokeWidth={(isKanwil ? 1.2 : 0.8) * invScale}
                      />
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>
          </TouchMapGuard>

          {/* Selected Unit Detail Bar (Desktop inline; Mobile opens BottomSheet) */}
          {!isMobile && selectedUnit ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs">
              <div>
                <p className="font-bold text-slate-100">
                  {selectedUnit.kode_unit ? `[${selectedUnit.kode_unit}] ` : ''}
                  {selectedUnit.unit_name}
                  <span
                    className={`ml-2 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      ZONA_BADGE_CLASSES[classifyZona(selectedUnit.zona)]
                    }`}
                  >
                    {ZONA_LABELS[classifyZona(selectedUnit.zona)]}
                  </span>
                  {selectedUnit.is_active === false && (
                    <span className="ml-2 rounded-full border border-slate-600 bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                      Nonaktif
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-slate-300">
                  {selectedUnit.unit_type ?? 'Unit'} {selectedUnit.kelas ? `(${selectedUnit.kelas})` : ''} · {selectedUnit.provinsi ?? '—'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 font-mono text-[11px]">
                <div>
                  <span className="text-slate-400">Total: </span>
                  <strong className="text-slate-100">
                    {selectedUnit.total_bezetting} / {selectedUnit.total_standard ?? '—'}
                  </strong>
                  {selectedUnit.total_fulfillment_pct !== null && (
                    <span className="ml-1 text-sky-300">({selectedUnit.total_fulfillment_pct}%)</span>
                  )}
                </div>
                <div>
                  <span className="text-slate-400">Staf: </span>
                  <strong className="text-slate-100">
                    {selectedUnit.staff_bezetting} / {selectedUnit.staff_standard ?? '—'}
                  </strong>
                  {selectedUnit.staff_fulfillment_pct !== null && (
                    <span className="ml-1 text-emerald-300">({selectedUnit.staff_fulfillment_pct}%)</span>
                  )}
                </div>
                <div>
                  <span className="text-slate-400">Pensiun 1 Th: </span>
                  <strong className="text-amber-300">
                    {mode === 'total' ? selectedUnit.retiring_1y_total : selectedUnit.retiring_1y_staff}
                  </strong>
                </div>
                {canManageStandards && (
                  <button
                    type="button"
                    disabled={togglingUnitId === selectedUnit.id}
                    onClick={() => void handleToggleUnitActive(selectedUnit)}
                    className={`rounded-lg border px-2.5 py-1 font-sans text-[11px] font-semibold transition disabled:opacity-50 ${
                      selectedUnit.is_active === false
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                        : 'border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                    }`}
                  >
                    {togglingUnitId === selectedUnit.id
                      ? 'Menyimpan…'
                      : selectedUnit.is_active === false
                        ? 'Aktifkan Unit'
                        : 'Nonaktifkan Unit'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-2.5 text-[11px] text-slate-400">
              {isMobile
                ? 'Ketuk titik unit kerja untuk detail. Gunakan "Aktifkan Geser/Zoom Peta" untuk menggeser/memperbesar peta.'
                : 'Scroll untuk zoom, drag untuk geser peta, atau klik titik unit kerja untuk melihat detail & relasi Kanwil–KPPN.'}
            </p>
          )}
        </div>

        {/* Unit Fulfillment Table */}
        <div className="flex flex-col rounded-xl border border-slate-800 bg-slate-950/50 md:max-h-[450px]">
          <div className="space-y-2 border-b border-slate-800 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari unit, kode, provinsi…"
                className="input min-w-0 flex-1 py-1.5 text-xs"
              />
              {!isZonaMode && (
                <select
                  aria-label="Filter status unit"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                  className="input w-auto py-1.5 pl-2 pr-6 text-xs"
                >
                  <option value="all">Semua Status</option>
                  <option value="under">{schemeLabels.under}</option>
                  <option value="ideal">{schemeLabels.ideal}</option>
                  <option value="over">{schemeLabels.over}</option>
                  <option value="unset">{schemeLabels.unset}</option>
                </select>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900/70 p-0.5" role="group" aria-label="Urutan daftar unit">
                <button
                  type="button"
                  aria-pressed={sortMode === 'template'}
                  onClick={() => setSortMode('template')}
                  className={`rounded-md px-2 py-0.5 font-semibold transition ${
                    sortMode === 'template' ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Urutan Template
                </button>
                <button
                  type="button"
                  aria-pressed={sortMode !== 'template'}
                  onClick={() => setSortMode((cur) => (cur === 'pct_asc' ? 'pct_desc' : 'pct_asc'))}
                  className={`rounded-md px-2 py-0.5 font-semibold transition ${
                    sortMode !== 'template' ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {isZonaMode ? 'Zona' : '%'} {sortMode === 'pct_desc' ? '↓' : '↑'}
                </button>
              </div>
              <label className="flex cursor-pointer items-center gap-1.5 text-slate-300">
                <input
                  type="checkbox"
                  checked={showInactive}
                  onChange={(e) => setShowInactive(e.target.checked)}
                  className="accent-sky-400"
                />
                <span>Nonaktif ({inactiveCount})</span>
              </label>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-auto">
            {(() => {
              const renderUnitTable = () => (
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-slate-800 bg-slate-950/95 text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-3 py-2 font-semibold">
                    <button
                      type="button"
                      onClick={() => setSortMode('template')}
                      className="inline-flex items-center gap-1 hover:text-slate-200"
                      title="Urutkan sesuai urutan template"
                    >
                      <span>Unit Kerja</span>
                      {sortMode === 'template' && <span className="text-sky-400">↑</span>}
                    </button>
                  </th>
                  {isZonaMode ? (
                    <>
                      <th className="px-2 py-2 text-right font-semibold">Bezetting</th>
                      <th className="px-3 py-2 text-right font-semibold">
                        <button
                          type="button"
                          onClick={() => setSortMode((cur) => (cur === 'pct_asc' ? 'pct_desc' : 'pct_asc'))}
                          className="inline-flex items-center gap-1 hover:text-slate-200"
                          title="Urutkan berdasarkan Zona"
                        >
                          <span>Zona</span>
                          {sortMode !== 'template' && (
                            <span className="text-sky-400">{sortMode === 'pct_desc' ? '↓' : '↑'}</span>
                          )}
                        </button>
                      </th>
                    </>
                  ) : (
                    <>
                      <th className="px-2 py-2 text-right font-semibold">Bez/ABK</th>
                      <th
                        className="px-2 py-2 text-right font-semibold"
                        title="Selisih pegawai terhadap standar 100% (Bezetting - ABK)"
                      >
                        +/-
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        <button
                          type="button"
                          onClick={() => setSortMode((cur) => (cur === 'pct_asc' ? 'pct_desc' : 'pct_asc'))}
                          className="inline-flex items-center gap-1 hover:text-slate-200"
                          title="Urutkan berdasarkan persentase"
                        >
                          <span>%</span>
                          {sortMode !== 'template' && (
                            <span className="text-sky-400">{sortMode === 'pct_desc' ? '↓' : '↑'}</span>
                          )}
                        </button>
                      </th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredUnits.map((unit) => {
                  const isUnitActive = unit.is_active !== false;
                  const m = computeMetric(unit, mode, horizon);
                  const statusKey = classifyStatus(m.bezetting, m.standard, m.pct, scheme);
                  const zonaKey = classifyZona(unit.zona);
                  const color = isUnitActive ? STATUS_COLORS[statusKey] : '#64748b';
                  const isSelected = unit.id === selectedUnitId;
                  return (
                    <tr
                      key={unit.id}
                      className={`transition hover:bg-slate-800/50 ${
                        isSelected ? 'bg-sky-500/15' : ''
                      } ${!isUnitActive ? 'opacity-65' : ''}`}
                    >
                      <td className="max-w-[165px] px-3 py-2">
                        <button
                          type="button"
                          onClick={() => setSelectedUnitId(unit.id)}
                          className="w-full text-left"
                        >
                          <p className="truncate font-semibold text-slate-100" title={unit.unit_name}>
                            {unit.unit_name}
                            {!isUnitActive && (
                              <span className="ml-1.5 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                                Nonaktif
                              </span>
                            )}
                          </p>
                          <p className="truncate text-[11px] text-slate-400">
                            {isZonaMode
                              ? `${unit.kode_unit ?? '—'} · ${unit.provinsi ?? '—'}`
                              : `${unit.kode_unit ?? '—'} · ${unit.provinsi ?? '—'} · ${isUnitActive ? schemeLabels[statusKey] : 'Nonaktif'}${unit.zona ? ` · Zona ${unit.zona}` : ''}`}
                          </p>
                        </button>
                      </td>
                      {isZonaMode ? (
                        <>
                          <td className="whitespace-nowrap px-2 py-2 text-right font-mono text-[11px] text-slate-300">
                            {m.bezetting}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-right">
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                isUnitActive
                                  ? ZONA_BADGE_CLASSES[zonaKey]
                                  : 'border-slate-700 bg-slate-800 text-slate-400'
                              }`}
                            >
                              {isUnitActive ? ZONA_LABELS[zonaKey] : 'Nonaktif'}
                            </span>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="whitespace-nowrap px-2 py-2 text-right font-mono text-[11px] text-slate-300">
                            {m.bezetting} / {m.standard ?? '—'}
                          </td>
                          <td
                            className={`whitespace-nowrap px-2 py-2 text-right font-mono text-[11px] font-semibold ${
                              m.gap === null
                                ? 'text-slate-500'
                                : m.gap > 0
                                  ? 'text-emerald-400'
                                  : m.gap < 0
                                    ? 'text-rose-400'
                                    : 'text-amber-300'
                            }`}
                          >
                            {m.gap === null ? '—' : m.gap > 0 ? `+${m.gap}` : `${m.gap}`}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-right font-mono font-bold" style={{ color }}>
                            {m.pct !== null ? `${m.pct}%` : '—'}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
                {filteredUnits.length === 0 && (
                  <tr>
                    <td colSpan={isZonaMode ? 3 : 4} className="px-4 py-8 text-center text-xs text-slate-500">
                      Tidak ada unit kerja yang cocok.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
              );
              if (isMobile) {
                return (
                  <div className="p-2.5">
                    <ResponsiveDataView
                      mode={unitViewMode}
                      onChangeMode={setUnitViewMode}
                      countLabel={`${filteredUnits.length} unit`}
                      cardContent={(
                        <MobileAbkUnitCards
                          units={filteredUnits}
                          mode={mode}
                          horizon={horizon}
                          scheme={scheme}
                          isZonaMode={isZonaMode}
                          schemeLabels={schemeLabels}
                          selectedUnitId={selectedUnitId}
                          onSelectUnit={setSelectedUnitId}
                        />
                      )}
                      tableContent={<div className="overflow-x-auto">{renderUnitTable()}</div>}
                    />
                  </div>
                );
              }
              return renderUnitTable();
            })()}
          </div>
        </div>
      </div>

      {isMobile && (
        <MobileAbkUnitSheet
          unit={selectedUnit}
          mode={mode}
          horizon={horizon}
          scheme={scheme}
          isZonaMode={isZonaMode}
          schemeLabels={schemeLabels}
          canManageStandards={canManageStandards}
          togglingUnitId={togglingUnitId}
          onToggleUnitActive={(unit) => void handleToggleUnitActive(unit)}
          onClose={() => setSelectedUnitId(null)}
        />
      )}
        </>
      )}
    </section>
  );
}
