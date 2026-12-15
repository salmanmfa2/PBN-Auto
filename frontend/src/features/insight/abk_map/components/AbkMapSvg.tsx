import type { RefObject } from 'react';
import type { GeoPath } from 'd3-geo';
import type { ZoomTransform } from 'd3-zoom';
import type { FeatureCollection, Geometry } from 'geojson';
import type { PbnAbkUnitItem } from '../../../../types';
import {
  classifyStatus,
  classifyZona,
  computeMetric,
  STATUS_COLORS,
  ZONA_COLORS,
  type HorizonMode,
  type ProvinceProperties,
  type StandardMode,
  type ThresholdScheme,
} from '../../../../components/insight/abkMapHelpers';
import { ABK_MAP_SVG_HEIGHT, ABK_MAP_SVG_WIDTH } from '../constants';

export interface ProjectedMarker {
  unit: PbnAbkUnitItem;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
}

export interface HierarchyArc {
  from: ProjectedMarker;
  to: ProjectedMarker;
}

interface AbkMapSvgProps {
  svgRef: RefObject<SVGSVGElement | null>;
  isLoading: boolean;
  provinces: FeatureCollection<Geometry, ProvinceProperties> | null;
  pathGenerator: GeoPath;
  transform: ZoomTransform;
  provinceStatusMap: Map<string, string>;
  hierarchyArcs: HierarchyArc[];
  projectedMarkers: ProjectedMarker[];
  selectedUnitId: number | null;
  hoveredUnitId: number | null;
  hoveredProvince: string | null;
  onSelectUnit: (unitId: number) => void;
  onHoverUnit: (unitId: number | null) => void;
  onHoverProvince: (province: string | null) => void;
  mode: StandardMode;
  horizon: HorizonMode;
  scheme: ThresholdScheme;
  isZonaMode: boolean;
}

export function AbkMapSvg({
  svgRef,
  isLoading,
  provinces,
  pathGenerator,
  transform,
  provinceStatusMap,
  hierarchyArcs,
  projectedMarkers,
  selectedUnitId,
  hoveredUnitId,
  hoveredProvince,
  onSelectUnit,
  onHoverUnit,
  onHoverProvince,
  mode,
  horizon,
  scheme,
  isZonaMode,
}: AbkMapSvgProps) {
  const invScale = 1 / Math.sqrt(transform.k);

  return (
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
        viewBox={`0 0 ${ABK_MAP_SVG_WIDTH} ${ABK_MAP_SVG_HEIGHT}`}
        className="h-[320px] w-full cursor-grab select-none active:cursor-grabbing sm:h-[360px]"
        role="img"
        aria-label="Peta Indonesia Pemenuhan Standar Unit Kerja"
      >
        <g transform={transform.toString()}>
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
                onMouseEnter={() => onHoverProvince(provName || null)}
                onMouseLeave={() => onHoverProvince(null)}
              />
            );
          })}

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
                onMouseEnter={() => onHoverUnit(unit.id)}
                onMouseLeave={() => onHoverUnit(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectUnit(unit.id);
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
  );
}
