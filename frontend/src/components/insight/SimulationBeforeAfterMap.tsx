import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import { select } from 'd3-selection';
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import type { FeatureCollection, Geometry } from 'geojson';
import type { AbkMutationImpactedUnit, PbnAbkUnitItem } from '../../types';
import {
  classifyStatus,
  computeMetric,
  getSchemeLabels,
  REGION_PRESETS,
  STATUS_COLORS,
  type AbkThresholdScheme,
  type HorizonMode,
  type ProvinceProperties,
  type RegionPreset,
  type StandardMode,
} from './abkMapHelpers';

interface SimulationBeforeAfterMapProps {
  provinces: FeatureCollection<Geometry, ProvinceProperties> | null;
  units: PbnAbkUnitItem[];
  impactedUnits: AbkMutationImpactedUnit[];
  mode: StandardMode;
  horizon: HorizonMode;
  scheme: AbkThresholdScheme;
}

const SVG_WIDTH = 920;
const SVG_HEIGHT = 380;

export function SimulationBeforeAfterMap({
  provinces,
  units,
  impactedUnits,
  mode,
  horizon,
  scheme,
}: SimulationBeforeAfterMapProps) {
  const [viewportKey, setViewportKey] = useState('all');
  const [hoveredUnitId, setHoveredUnitId] = useState<number | null>(null);
  const [transform, setTransform] = useState<ZoomTransform>(zoomIdentity);

  const beforeSvgRef = useRef<SVGSVGElement | null>(null);
  const afterSvgRef = useRef<SVGSVGElement | null>(null);
  const zoomBehaviorsRef = useRef<Array<ZoomBehavior<SVGSVGElement, unknown>>>([]);
  const syncingRef = useRef(false);

  const schemeLabels = useMemo(() => getSchemeLabels(scheme), [scheme]);

  const impactedById = useMemo(() => {
    const map = new Map<number, AbkMutationImpactedUnit>();
    for (const item of impactedUnits) {
      if (item.unit_id !== null) {
        map.set(item.unit_id, item);
      }
    }
    return map;
  }, [impactedUnits]);

  const activeUnits = useMemo(
    () => units.filter((u) => u.is_active !== false),
    [units],
  );

  const afterUnits = useMemo(() => {
    return activeUnits.map((u) => {
      const imp = impactedById.get(u.id);
      if (!imp) return u;
      return {
        ...u,
        total_bezetting: imp.after_total_bezetting,
        staff_bezetting: imp.after_staff_bezetting,
        retiring_1y_total: imp.after_retiring_1y_total,
        retiring_1y_staff: imp.after_retiring_1y_staff,
      };
    });
  }, [activeUnits, impactedById]);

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

  const provincePaths = useMemo(() => {
    if (!provinces) return [];
    const pathGen = geoPath().projection(projection);
    return provinces.features.map((feat, idx) => ({
      key: feat.properties?.KODE_PROV ?? idx,
      d: pathGen(feat) ?? '',
    }));
  }, [provinces, projection]);

  const basePositions = useMemo(() => {
    const raw: Array<{ id: number; x: number; y: number }> = [];
    for (const unit of activeUnits) {
      if (unit.latitude === null || unit.longitude === null) continue;
      const pt = projection([unit.longitude, unit.latitude]);
      if (!pt) continue;
      raw.push({ id: unit.id, x: pt[0], y: pt[1] });
    }
    const buckets = new Map<string, typeof raw>();
    for (const item of raw) {
      const key = `${Math.round(item.x / 3)}_${Math.round(item.y / 3)}`;
      const group = buckets.get(key) ?? [];
      group.push(item);
      buckets.set(key, group);
    }
    const coords = new Map<number, { x: number; y: number }>();
    for (const group of buckets.values()) {
      if (group.length === 1) {
        coords.set(group[0].id, { x: group[0].x, y: group[0].y });
      } else {
        group.forEach((item, idx) => {
          const angle = (2 * Math.PI * idx) / group.length;
          coords.set(item.id, {
            x: item.x + Math.cos(angle) * 3.5,
            y: item.y + Math.sin(angle) * 3.5,
          });
        });
      }
    }
    return coords;
  }, [activeUnits, projection]);

  // Attach synchronized d3-zoom to both SVGs
  useEffect(() => {
    const svgEls = [beforeSvgRef.current, afterSvgRef.current].filter(
      (el): el is SVGSVGElement => el !== null,
    );
    if (svgEls.length === 0) return;

    const behaviors: Array<ZoomBehavior<SVGSVGElement, unknown>> = [];
    svgEls.forEach((el, idx) => {
      const behavior = zoom<SVGSVGElement, unknown>()
        .scaleExtent([1, 14])
        .translateExtent([
          [-120, -80],
          [SVG_WIDTH + 120, SVG_HEIGHT + 80],
        ])
        .on('zoom', (event) => {
          if (syncingRef.current) return;
          syncingRef.current = true;
          setTransform(event.transform);
          svgEls.forEach((otherEl, otherIdx) => {
            if (otherIdx !== idx && behaviors[otherIdx]) {
              select(otherEl).call(behaviors[otherIdx].transform, event.transform);
            }
          });
          syncingRef.current = false;
        });
      behaviors[idx] = behavior;
      select(el).call(behavior);
    });
    zoomBehaviorsRef.current = behaviors;

    return () => {
      svgEls.forEach((el) => {
        select(el).on('.zoom', null);
      });
      zoomBehaviorsRef.current = [];
    };
  }, []);

  const syncTransformToBoth = useCallback((next: ZoomTransform) => {
    const svgEls = [beforeSvgRef.current, afterSvgRef.current].filter(
      (el): el is SVGSVGElement => el !== null,
    );
    syncingRef.current = true;
    setTransform(next);
    svgEls.forEach((el, idx) => {
      const behavior = zoomBehaviorsRef.current[idx];
      if (behavior) select(el).call(behavior.transform, next);
    });
    syncingRef.current = false;
  }, []);

  const applyPreset = useCallback(
    (preset: RegionPreset) => {
      setViewportKey(preset.key);
      if (preset.key === 'all') {
        syncTransformToBoth(zoomIdentity);
        return;
      }
      const projected = projection([preset.lon, preset.lat]);
      if (!projected) return;
      const [px, py] = projected;
      const next = zoomIdentity
        .translate(SVG_WIDTH / 2, SVG_HEIGHT / 2)
        .scale(preset.scale)
        .translate(-px, -py);
      syncTransformToBoth(next);
    },
    [projection, syncTransformToBoth],
  );

  const stepZoom = useCallback(
    (factor: number) => {
      const svgEl = beforeSvgRef.current;
      const behavior = zoomBehaviorsRef.current[0];
      if (!svgEl || !behavior) return;
      select(svgEl).call(behavior.scaleBy, factor);
    },
    [],
  );

  const hoveredBefore = useMemo(
    () => activeUnits.find((u) => u.id === hoveredUnitId) ?? null,
    [activeUnits, hoveredUnitId],
  );
  const hoveredAfter = useMemo(
    () => afterUnits.find((u) => u.id === hoveredUnitId) ?? null,
    [afterUnits, hoveredUnitId],
  );

  const invScale = 1 / Math.sqrt(transform.k);

  const renderMapCard = (
    title: string,
    subtitle: string,
    svgRef: React.RefObject<SVGSVGElement | null>,
    mapUnits: PbnAbkUnitItem[],
    ariaLabel: string,
  ) => (
    <div className="flex flex-col rounded-xl border border-slate-800 bg-slate-950/70 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <h5 className="text-xs font-bold text-slate-100">{title}</h5>
          <p className="text-[11px] text-slate-400">{subtitle}</p>
        </div>
      </div>
      <div
        className="relative w-full overflow-hidden rounded-lg border border-slate-800/80"
        style={{ backgroundColor: 'var(--ih-map-ocean)' }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="h-[260px] w-full cursor-grab select-none active:cursor-grabbing sm:h-[300px]"
          role="img"
          aria-label={ariaLabel}
        >
          <g transform={transform.toString()}>
            {provincePaths.map((p) => (
              <path
                key={p.key}
                d={p.d}
                fill="var(--ih-map-land)"
                fillOpacity={0.88}
                stroke="var(--ih-map-border)"
                strokeWidth={0.65 / transform.k}
              />
            ))}
            {mapUnits.map((unit) => {
              const pos = basePositions.get(unit.id);
              if (!pos) return null;
              const metric = computeMetric(unit, mode, horizon);
              const statusKey = classifyStatus(metric.bezetting, metric.standard, metric.pct, scheme);
              const fill = STATUS_COLORS[statusKey];
              const isImpacted = impactedById.has(unit.id);
              const isHovered = unit.id === hoveredUnitId;
              const isKanwil = unit.unit_type === 'Kantor Wilayah';
              const radius = (isHovered ? 6.8 : isImpacted ? 5.2 : isKanwil ? 4.2 : 3.0) * invScale;

              return (
                <g
                  key={unit.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredUnitId(unit.id)}
                  onMouseLeave={() => setHoveredUnitId(null)}
                >
                  {isImpacted && (
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={(isHovered ? 10 : 8) * invScale}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth={1.5 * invScale}
                      strokeOpacity={0.85}
                    />
                  )}
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={radius}
                    fill={fill}
                    fillOpacity={isImpacted ? 1 : 0.72}
                    stroke="var(--ih-map-marker-stroke)"
                    strokeWidth={(isImpacted ? 1.2 : 0.7) * invScale}
                  />
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      {/* Shared Region Presets, Zoom & Hover Readout */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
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

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="min-w-0 flex-1">
            {hoveredBefore && hoveredAfter ? (
              (() => {
                const mb = computeMetric(hoveredBefore, mode, horizon);
                const ma = computeMetric(hoveredAfter, mode, horizon);
                const net = ma.bezetting - mb.bezetting;
                return (
                  <span className="inline-block max-w-full truncate rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 font-semibold text-sky-200">
                    {hoveredBefore.unit_name}:{' '}
                    {mb.pct !== null ? `${mb.bezetting}/${mb.standard} (${mb.pct}%)` : `${mb.bezetting} peg.`}
                    {' → '}
                    {ma.pct !== null ? `${ma.bezetting}/${ma.standard} (${ma.pct}%)` : `${ma.bezetting} peg.`}
                    {net !== 0 ? ` [${net > 0 ? `+${net}` : net}]` : ''}
                  </span>
                );
              })()
            ) : (
              <span className="inline-block rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-0.5 text-slate-400">
                Arahkan kursor ke pin unit untuk membandingkan Sebelum &amp; Sesudah (lingkaran biru = unit terdampak)
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[10px]">
            {(['under', 'ideal', 'over', 'unset'] as const).map((k) => (
              <span key={k} className="inline-flex items-center gap-1 text-slate-300">
                <span className="size-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[k] }} />
                {schemeLabels[k]}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Side-by-Side Maps */}
      <div className="grid gap-4 lg:grid-cols-2">
        {renderMapCard(
          'Peta Sebelum Mutasi',
          'Kondisi bezetting aktual saat ini',
          beforeSvgRef,
          activeUnits,
          'Peta ABK Sebelum Simulasi Mutasi',
        )}
        {renderMapCard(
          'Peta Sesudah Mutasi (Final)',
          `${impactedUnits.length} unit terdampak disorot lingkaran biru`,
          afterSvgRef,
          afterUnits,
          'Peta ABK Sesudah Simulasi Mutasi',
        )}
      </div>
    </div>
  );
}
