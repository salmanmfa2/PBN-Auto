import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import { select } from 'd3-selection';
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import * as apiClient from '../../../../services/api';
import {
  buildFilterCacheKey,
  readAbkMapUiPrefs,
  readCachedTopoJson,
  readInsightCache,
  writeAbkMapUiPrefs,
  writeCachedTopoJson,
  writeInsightCache,
} from '../../../../services/insightCache';
import type { PbnAbkMapResponse, PbnAbkUnitItem, PbnDashboardFilters } from '../../../../types';
import { exportAbkMapToPng, type MapExportTheme } from '../../../../components/insight/abkMapExport';
import {
  classifyStatus,
  classifyZona,
  computeMetric,
  getSchemeLabels,
  REGION_PRESETS,
  STATUS_COLORS,
  unitMatchesRegionPreset,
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
} from '../../../../components/insight/abkMapHelpers';
import { ABK_MAP_SVG_HEIGHT, ABK_MAP_SVG_WIDTH } from '../constants';

interface UseAbkMapStateOptions {
  filters: PbnDashboardFilters;
  refreshNonce: number;
}

/**
 * Manages ABK map data fetching, TopoJSON caching, d3-geo/d3-zoom state, filtering, and PNG export.
 */
export function useAbkMapState({ filters, refreshNonce }: UseAbkMapStateOptions) {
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
          [ABK_MAP_SVG_WIDTH - 16, ABK_MAP_SVG_HEIGHT - 14],
        ],
        provinces,
      );
    } else {
      proj
        .center([118.0, -2.5])
        .scale(980)
        .translate([ABK_MAP_SVG_WIDTH / 2, ABK_MAP_SVG_HEIGHT / 2]);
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
        [ABK_MAP_SVG_WIDTH + 120, ABK_MAP_SVG_HEIGHT + 80],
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
        .translate(ABK_MAP_SVG_WIDTH / 2, ABK_MAP_SVG_HEIGHT / 2)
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

  return {
    data,
    provinces,
    isLoading,
    error,
    mode,
    setMode,
    horizon,
    setHorizon,
    scheme,
    setScheme,
    sortMode,
    setSortMode,
    statusFilter,
    setStatusFilter,
    zonaFilter,
    setZonaFilter,
    viewportKey,
    kelasFilter,
    setKelasFilter,
    showInactive,
    setShowInactive,
    showSimulation,
    setShowSimulation,
    showExportMenu,
    setShowExportMenu,
    isExportingImage,
    togglingUnitId,
    search,
    setSearch,
    selectedUnitId,
    setSelectedUnitId,
    hoveredProvince,
    setHoveredProvince,
    hoveredUnitId,
    setHoveredUnitId,
    transform,
    mapInteractive,
    setMapInteractive,
    unitViewMode,
    setUnitViewMode,
    svgRef,
    exportMenuRef,
    pathGenerator,
    applyPreset,
    stepZoom,
    kelasOptions,
    schemeLabels,
    isZonaMode,
    filteredUnits,
    projectedMarkers,
    provinceStatusMap,
    statusCounts,
    zonaCounts,
    selectedUnit,
    hoveredUnit,
    hierarchyArcs,
    overallMetrics,
    activeRegionLabel,
    handleExportMapImage,
    inactiveCount,
    handleToggleUnitActive,
  };
}
