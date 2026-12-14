import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import { select } from 'd3-selection';
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import type { FeatureCollection, Geometry } from 'geojson';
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
} from '../../../../components/insight/abkMapHelpers';
import { BottomSheet } from '../../../../components/mobile/BottomSheet';
import { TouchMapGuard } from '../../../../components/mobile/TouchMapGuard';
import type { AbkMutationImpactedUnit, PbnAbkUnitItem } from '../../../../types';

interface MobileBeforeAfterMapProps {
  provinces: FeatureCollection<Geometry, ProvinceProperties> | null;
  units: PbnAbkUnitItem[];
  impactedUnits: AbkMutationImpactedUnit[];
  mode: StandardMode;
  horizon: HorizonMode;
  scheme: AbkThresholdScheme;
}

const SVG_WIDTH = 920;
const SVG_HEIGHT = 400;

export function MobileBeforeAfterMap({
  provinces,
  units,
  impactedUnits,
  mode,
  horizon,
  scheme,
}: MobileBeforeAfterMapProps) {
  const [layer, setLayer] = useState<'before' | 'after'>('after');
  const [viewportKey, setViewportKey] = useState('all');
  const [mapInteractive, setMapInteractive] = useState(false);
  const [selectedUnitId, setSelectedUnitId] = useState<number | null>(null);
  const [transform, setTransform] = useState<ZoomTransform>(zoomIdentity);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomBehaviorRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const schemeLabels = useMemo(() => getSchemeLabels(scheme), [scheme]);

  const impactedById = useMemo(() => {
    const map = new Map<number, AbkMutationImpactedUnit>();
    impactedUnits.forEach((item) => { if (item.unit_id !== null) map.set(item.unit_id, item); });
    return map;
  }, [impactedUnits]);

  const activeUnits = useMemo(() => units.filter((u) => u.is_active !== false), [units]);
  const afterUnits = useMemo(
    () => activeUnits.map((u) => {
      const imp = impactedById.get(u.id);
      return imp ? {
        ...u,
        total_bezetting: imp.after_total_bezetting,
        staff_bezetting: imp.after_staff_bezetting,
        retiring_1y_total: imp.after_retiring_1y_total,
        retiring_1y_staff: imp.after_retiring_1y_staff,
      } : u;
    }),
    [activeUnits, impactedById],
  );

  const projection = useMemo(() => {
    const proj = geoMercator();
    if (provinces && provinces.features.length > 0) {
      proj.fitExtent([[16, 14], [SVG_WIDTH - 16, SVG_HEIGHT - 14]], provinces);
    } else {
      proj.center([118.0, -2.5]).scale(980).translate([SVG_WIDTH / 2, SVG_HEIGHT / 2]);
    }
    return proj;
  }, [provinces]);

  const provincePaths = useMemo(() => {
    if (!provinces) return [];
    const pathGen = geoPath().projection(projection);
    return provinces.features.map((feat, idx) => ({ key: feat.properties?.KODE_PROV ?? idx, d: pathGen(feat) ?? '' }));
  }, [provinces, projection]);

  const basePositions = useMemo(() => {
    const coords = new Map<number, { x: number; y: number }>();
    activeUnits.forEach((unit) => {
      if (unit.latitude === null || unit.longitude === null) return;
      const pt = projection([unit.longitude, unit.latitude]);
      if (pt) coords.set(unit.id, { x: pt[0], y: pt[1] });
    });
    return coords;
  }, [activeUnits, projection]);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const behavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 14])
      .translateExtent([[-120, -80], [SVG_WIDTH + 120, SVG_HEIGHT + 80]])
      .on('zoom', (event) => setTransform(event.transform));
    zoomBehaviorRef.current = behavior;
    select(svgEl).call(behavior);
    return () => { select(svgEl).on('.zoom', null); };
  }, []);

  const applyPreset = useCallback((preset: RegionPreset) => {
    setViewportKey(preset.key);
    const svgEl = svgRef.current;
    const behavior = zoomBehaviorRef.current;
    if (!svgEl || !behavior) return;
    if (preset.key === 'all') {
      select(svgEl).call(behavior.transform, zoomIdentity);
      return;
    }
    const pt = projection([preset.lon, preset.lat]);
    if (!pt) return;
    const next = zoomIdentity.translate(SVG_WIDTH / 2, SVG_HEIGHT / 2).scale(preset.scale).translate(-pt[0], -pt[1]);
    select(svgEl).call(behavior.transform, next);
  }, [projection]);

  const stepZoom = (factor: number) => {
    if (svgRef.current && zoomBehaviorRef.current) select(svgRef.current).call(zoomBehaviorRef.current.scaleBy, factor);
  };

  const displayUnits = layer === 'before' ? activeUnits : afterUnits;
  const invScale = 1 / Math.sqrt(transform.k);
  const selectedBefore = activeUnits.find((u) => u.id === selectedUnitId) ?? null;
  const selectedAfter = afterUnits.find((u) => u.id === selectedUnitId) ?? null;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-800 bg-slate-900 p-1">
        {([['before', 'Sebelum Mutasi'], ['after', 'Sesudah Mutasi']] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={layer === key}
            onClick={() => setLayer(key)}
            className={`min-h-[42px] rounded-xl text-xs font-bold transition ${
              layer === key ? 'bg-sky-500 text-white shadow-xs' : 'text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="no-scrollbar flex flex-nowrap gap-1 overflow-x-auto pb-1">
        {REGION_PRESETS.map((vp) => (
          <button
            key={vp.key}
            type="button"
            onClick={() => applyPreset(vp)}
            className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-lg border px-2.5 text-[11px] font-medium ${
              viewportKey === vp.key ? 'border-sky-400/60 bg-sky-500/20 text-sky-200' : 'border-slate-800 text-slate-400'
            }`}
          >
            {vp.label}
          </button>
        ))}
      </div>

      <TouchMapGuard
        isMobile={true}
        isInteractive={mapInteractive}
        onToggleInteractive={() => setMapInteractive((v) => !v)}
        onZoomIn={() => stepZoom(1.4)}
        onZoomOut={() => stepZoom(1 / 1.4)}
        onReset={() => applyPreset(REGION_PRESETS[0])}
      >
        <div className="relative w-full overflow-hidden rounded-xl border border-slate-800" style={{ backgroundColor: 'var(--ih-map-ocean)' }}>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="h-[320px] w-full select-none"
            role="img"
            aria-label={layer === 'before' ? 'Peta ABK Sebelum Simulasi Mutasi' : 'Peta ABK Sesudah Simulasi Mutasi'}
          >
            <g transform={transform.toString()}>
              {provincePaths.map((p) => (
                <path key={p.key} d={p.d} fill="var(--ih-map-land)" stroke="var(--ih-map-border)" strokeWidth={0.65 / transform.k} />
              ))}
              {displayUnits.map((unit) => {
                const pos = basePositions.get(unit.id);
                if (!pos) return null;
                const m = computeMetric(unit, mode, horizon);
                const statusKey = classifyStatus(m.bezetting, m.standard, m.pct, scheme);
                const isImpacted = impactedById.has(unit.id);
                return (
                  <g key={unit.id} onClick={() => setSelectedUnitId(unit.id)}>
                    {isImpacted && <circle cx={pos.x} cy={pos.y} r={9 * invScale} fill="none" stroke="#38bdf8" strokeWidth={1.6 * invScale} />}
                    <circle cx={pos.x} cy={pos.y} r={(isImpacted ? 5.5 : 3.4) * invScale} fill={STATUS_COLORS[statusKey]} stroke="var(--ih-map-marker-stroke)" strokeWidth={invScale} />
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      </TouchMapGuard>

      <BottomSheet
        isOpen={Boolean(selectedBefore && selectedAfter)}
        onClose={() => setSelectedUnitId(null)}
        title={selectedBefore?.unit_name ?? 'Detail Unit'}
        subtitle={selectedBefore?.provinsi ?? undefined}
      >
        {selectedBefore && selectedAfter && (() => {
          const mb = computeMetric(selectedBefore, mode, horizon);
          const ma = computeMetric(selectedAfter, mode, horizon);
          const sb = classifyStatus(mb.bezetting, mb.standard, mb.pct, scheme);
          const sa = classifyStatus(ma.bezetting, ma.standard, ma.pct, scheme);
          return (
            <div className="grid grid-cols-2 gap-3 font-mono text-xs">
              <div className="mobile-subcard rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <p className="font-sans text-[10px] uppercase text-slate-400">Sebelum</p>
                <p className="mt-1 text-base font-bold">{mb.bezetting} / {mb.standard ?? '—'}</p>
                <p className="text-[11px] text-slate-400">{mb.pct !== null ? `${mb.pct}%` : '—'} · {schemeLabels[sb]}</p>
              </div>
              <div className="mobile-subcard rounded-xl border border-sky-500/40 bg-sky-500/10 p-3">
                <p className="font-sans text-[10px] uppercase text-sky-300">Sesudah</p>
                <p className="mt-1 text-base font-bold">{ma.bezetting} / {ma.standard ?? '—'}</p>
                <p className="text-[11px] text-sky-200">{ma.pct !== null ? `${ma.pct}%` : '—'} · {schemeLabels[sa]}</p>
              </div>
            </div>
          );
        })()}
      </BottomSheet>
    </div>
  );
}
