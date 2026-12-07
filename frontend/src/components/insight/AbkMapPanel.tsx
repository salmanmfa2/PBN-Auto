import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import { select } from 'd3-selection';
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import * as apiClient from '../../services/api';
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

type StandardMode = 'total' | 'staff';
type HorizonMode = 'current' | 'post_1y';

interface ProvinceProperties {
  KODE_PROV?: string;
  PROVINSI?: string;
}

interface RegionPreset {
  key: string;
  label: string;
  lon: number;
  lat: number;
  scale: number;
}

const REGION_PRESETS: RegionPreset[] = [
  { key: 'all', label: 'Indonesia', lon: 118.0, lat: -2.5, scale: 1 },
  { key: 'sumatera', label: 'Sumatera', lon: 101.5, lat: 0.2, scale: 2.8 },
  { key: 'jawa', label: 'Jawa', lon: 110.0, lat: -7.2, scale: 4.5 },
  { key: 'kalimantan', label: 'Kalimantan', lon: 114.0, lat: 0.2, scale: 3.4 },
  { key: 'sulawesi', label: 'Sulawesi', lon: 121.8, lat: -1.8, scale: 3.8 },
  { key: 'balinusra', label: 'Bali & Nusra', lon: 119.5, lat: -9.2, scale: 4.0 },
  { key: 'malukupapua', label: 'Maluku & Papua', lon: 133.5, lat: -3.2, scale: 2.6 },
];

const SVG_WIDTH = 920;
const SVG_HEIGHT = 380;

function getStatusColor(pct: number | null): string {
  if (pct === null) return '#64748b';
  if (pct < 75) return '#f43f5e';
  if (pct <= 125) return '#f59e0b';
  return '#10b981';
}

function getStatusLabel(pct: number | null): string {
  if (pct === null) return 'Belum Diatur';
  if (pct < 75) return 'Kurang (<75%)';
  if (pct <= 125) return 'Ideal (75–125%)';
  return 'Berlebih (>125%)';
}

function computeMetric(unit: PbnAbkUnitItem, mode: StandardMode, horizon: HorizonMode) {
  const baseBez = mode === 'total' ? unit.total_bezetting : unit.staff_bezetting;
  const retiring = mode === 'total' ? unit.retiring_1y_total : unit.retiring_1y_staff;
  const bezetting = horizon === 'current' ? baseBez : Math.max(0, baseBez - retiring);
  const standard = mode === 'total' ? unit.total_standard : unit.staff_standard;
  const pct = standard && standard > 0 ? Math.round((bezetting * 1000) / standard) / 10 : null;
  const gap = standard !== null ? bezetting - standard : null;
  return { bezetting, standard, pct, gap, retiring };
}

interface AbkMapPanelProps {
  filters: PbnDashboardFilters;
  canManageStandards?: boolean;
  onOpenStandards?: () => void;
}

export function AbkMapPanel({
  filters,
  canManageStandards = false,
  onOpenStandards,
}: AbkMapPanelProps) {
  const [initialPrefs] = useState(() => readAbkMapUiPrefs());
  const [data, setData] = useState<PbnAbkMapResponse | null>(null);
  const [provinces, setProvinces] = useState<FeatureCollection<Geometry, ProvinceProperties> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<StandardMode>(initialPrefs.mode ?? 'total');
  const [horizon, setHorizon] = useState<HorizonMode>(initialPrefs.horizon ?? 'current');
  const [viewportKey, setViewportKey] = useState(initialPrefs.viewportKey ?? 'all');
  const [kelasFilter, setKelasFilter] = useState(initialPrefs.kelasFilter ?? 'all');
  const [showInactive, setShowInactive] = useState(false);
  const [togglingUnitId, setTogglingUnitId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState<number | null>(null);
  const [hoveredUnitId, setHoveredUnitId] = useState<number | null>(null);
  const [hoveredProvince, setHoveredProvince] = useState<string | null>(null);
  const [transform, setTransform] = useState<ZoomTransform>(zoomIdentity);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomBehaviorRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  useEffect(() => {
    writeAbkMapUiPrefs({ mode, horizon, kelasFilter, viewportKey });
  }, [mode, horizon, kelasFilter, viewportKey]);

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
    void readInsightCache<PbnAbkMapResponse>(cacheKey).then((cached) => {
      if (active && cached) {
        hasCached = true;
        setData(cached);
        setIsLoading(false);
      }
    });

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
  }, [filters]);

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
    [projection],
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

  const filteredUnits = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    const list = data.units.filter((u) => {
      if (!showInactive && u.is_active === false) return false;
      if (kelasFilter !== 'all') {
        const tipe = (u.kelas || u.unit_type || '').trim();
        if (tipe !== kelasFilter) return false;
      }
      if (!q) return true;
      return [u.unit_name, u.kode_unit, u.provinsi, u.region]
        .some((v) => v?.toLowerCase().includes(q));
    });
    return [...list].sort((a, b) => {
      const ma = computeMetric(a, mode, horizon);
      const mb = computeMetric(b, mode, horizon);
      if (ma.pct === null && mb.pct === null) return a.unit_name.localeCompare(b.unit_name);
      if (ma.pct === null) return 1;
      if (mb.pct === null) return -1;
      return ma.pct - mb.pct;
    });
  }, [data, showInactive, kelasFilter, search, mode, horizon]);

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

  const activeFilteredUnits = useMemo(
    () => filteredUnits.filter((unit) => unit.is_active !== false),
    [filteredUnits],
  );

  // Province fulfillment lookup for subtle choropleth shading
  const provinceStatusMap = useMemo(() => {
    const byProv = new Map<string, { bez: number; std: number }>();
    for (const unit of activeFilteredUnits) {
      if (!unit.provinsi) continue;
      const key = unit.provinsi.trim().toLowerCase();
      const m = computeMetric(unit, mode, horizon);
      if (m.standard === null || m.standard <= 0) continue;
      const cur = byProv.get(key) ?? { bez: 0, std: 0 };
      cur.bez += m.bezetting;
      cur.std += m.standard;
      byProv.set(key, cur);
    }
    const pctMap = new Map<string, number>();
    for (const [k, v] of byProv.entries()) {
      if (v.std > 0) pctMap.set(k, Math.round((v.bez * 1000) / v.std) / 10);
    }
    return pctMap;
  }, [activeFilteredUnits, mode, horizon]);

  const statusCounts = useMemo(() => {
    const counts = { under: 0, ideal: 0, over: 0, unset: 0 };
    for (const unit of activeFilteredUnits) {
      const { pct } = computeMetric(unit, mode, horizon);
      if (pct === null) counts.unset += 1;
      else if (pct < 75) counts.under += 1;
      else if (pct <= 125) counts.ideal += 1;
      else counts.over += 1;
    }
    return counts;
  }, [activeFilteredUnits, mode, horizon]);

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
    const s = data.summary;
    const bez = mode === 'total' ? s.overall_total_bezetting : s.overall_staff_bezetting;
    const std = mode === 'total' ? s.overall_total_standard : s.overall_staff_standard;
    const pct = mode === 'total' ? s.overall_total_fulfillment_pct : s.overall_staff_fulfillment_pct;
    return { bez, std, pct };
  }, [data, mode]);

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
            Peta Pemenuhan Standar Pegawai (Bezetting vs ABK)
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Pemetaan geografis 38 provinsi Indonesia ({data?.summary.configured_total_units ?? 0} unit total · {data?.summary.configured_staff_units ?? 0} unit staf terisi)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
        </div>
      </div>

      {/* Summary Strip */}
      <div className="mb-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Pemenuhan Nasional</p>
          <p className="mt-1 font-mono text-lg font-bold text-sky-300">
            {overallMetrics.pct !== null ? `${overallMetrics.pct}%` : '—'}
          </p>
          <p className="text-[11px] text-slate-400">
            {overallMetrics.bez.toLocaleString()} / {overallMetrics.std.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-300">Kurang (&lt;75%)</p>
          <p className="mt-1 font-mono text-lg font-bold text-rose-200">{statusCounts.under}</p>
          <p className="text-[11px] text-rose-300/80">Unit prioritas pemenuhan</p>
        </div>
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">Ideal (75–125%)</p>
          <p className="mt-1 font-mono text-lg font-bold text-amber-200">{statusCounts.ideal}</p>
          <p className="text-[11px] text-amber-300/80">Sesuai standar ABK</p>
        </div>
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">Berlebih (&gt;125%)</p>
          <p className="mt-1 font-mono text-lg font-bold text-emerald-200">{statusCounts.over}</p>
          <p className="text-[11px] text-emerald-300/80">Potensi redistribusi</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Belum Diatur</p>
          <p className="mt-1 font-mono text-lg font-bold text-slate-300">{statusCounts.unset}</p>
          <p className="text-[11px] text-slate-400">Kelola standar pada tab ini</p>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-rose-700/50 bg-rose-900/20 px-4 py-2.5 text-xs text-rose-200">
          {error}
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        {/* Interactive Indonesia Map */}
        <div className="flex flex-col rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              {REGION_PRESETS.map((vp) => (
                <button
                  key={vp.key}
                  type="button"
                  onClick={() => applyPreset(vp)}
                  className={`rounded-lg border px-2 py-0.5 text-[11px] font-medium transition ${
                    viewportKey === vp.key
                      ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                      : 'border-slate-800 text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                  }`}
                >
                  {vp.label}
                </button>
              ))}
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

          <div className="mb-2 flex min-h-[26px] items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              {hoveredUnit ? (
                <span className="inline-block max-w-full truncate rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200">
                  {hoveredUnit.unit_name}: {(() => {
                    const m = computeMetric(hoveredUnit, mode, horizon);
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
            <div className="flex shrink-0 items-center gap-1.5">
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
          </div>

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
                  const provPct = provinceStatusMap.get(provName.trim().toLowerCase()) ?? null;
                  const isHovered = hoveredProvince === provName;
                  const fillColor = provPct !== null
                    ? getStatusColor(provPct)
                    : 'var(--ih-map-land)';
                  return (
                    <path
                      key={feat.properties?.KODE_PROV ?? idx}
                      d={pathGenerator(feat) ?? undefined}
                      fill={fillColor}
                      fillOpacity={provPct !== null ? (isHovered ? 0.35 : 0.22) : (isHovered ? 0.95 : 0.88)}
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
                  const fill = isUnitActive ? getStatusColor(metric.pct) : '#475569';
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

          {/* Selected Unit Detail Bar */}
          {selectedUnit ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs">
              <div>
                <p className="font-bold text-slate-100">
                  {selectedUnit.kode_unit ? `[${selectedUnit.kode_unit}] ` : ''}
                  {selectedUnit.unit_name}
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
              Scroll untuk zoom, drag untuk geser peta, atau klik titik unit kerja untuk melihat detail &amp; relasi Kanwil–KPPN.
            </p>
          )}
        </div>

        {/* Unit Fulfillment List */}
        <div className="flex max-h-[450px] flex-col rounded-xl border border-slate-800 bg-slate-950/50">
          <div className="space-y-2 border-b border-slate-800 p-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari unit, kode, provinsi…"
              className="input w-full py-1.5 text-xs"
            />
            <label className="flex cursor-pointer items-center justify-between gap-2 text-[11px] text-slate-300">
              <span>Tampilkan unit nonaktif ({inactiveCount})</span>
              <input
                type="checkbox"
                checked={showInactive}
                onChange={(e) => setShowInactive(e.target.checked)}
                className="accent-sky-400"
              />
            </label>
          </div>
          <div className="min-h-0 flex-1 overflow-auto divide-y divide-slate-800/60">
            {filteredUnits.map((unit) => {
              const isUnitActive = unit.is_active !== false;
              const m = computeMetric(unit, mode, horizon);
              const color = isUnitActive ? getStatusColor(m.pct) : '#64748b';
              const isSelected = unit.id === selectedUnitId;
              return (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => setSelectedUnitId(unit.id)}
                  className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs transition hover:bg-slate-800/50 ${
                    isSelected ? 'bg-sky-500/15' : ''
                  } ${!isUnitActive ? 'opacity-65' : ''}`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-100" title={unit.unit_name}>
                      {unit.unit_name}
                      {!isUnitActive && (
                        <span className="ml-1.5 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                          Nonaktif
                        </span>
                      )}
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      {unit.kode_unit ?? '—'} · {unit.provinsi ?? '—'} · {isUnitActive ? getStatusLabel(m.pct) : 'Nonaktif'}
                    </p>
                  </div>
                  <div className="shrink-0 text-right font-mono">
                    <p className="font-bold" style={{ color }}>
                      {m.pct !== null ? `${m.pct}%` : '—'}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {m.bezetting} / {m.standard ?? '—'}
                    </p>
                  </div>
                </button>
              );
            })}
            {filteredUnits.length === 0 && (
              <p className="px-4 py-8 text-center text-xs text-slate-500">
                Tidak ada unit kerja yang cocok.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
