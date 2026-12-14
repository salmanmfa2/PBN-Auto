import type { RefObject } from 'react';
import type { GeoPath, GeoPermissibleObjects } from 'd3-geo';
import type { ZoomTransform } from 'd3-zoom';
import type { FeatureCollection, Geometry } from 'geojson';
import type { ProvinceProperties } from '../../../components/insight/abkMapHelpers';
import type { FlightEstimateCalculateResponse } from '../types';
import { formatKm } from '../utils/formatters';
import type { CurvedArcGeometry } from '../utils/mapGeometry';

export interface ProjectedRoutePoints {
  originUnit: [number, number] | null;
  destUnit: [number, number] | null;
  originAp: [number, number] | null;
  destAp: [number, number] | null;
}

interface RouteArcSvgLayersProps {
  svgRef: RefObject<SVGSVGElement | null>;
  transform: ZoomTransform;
  width: number;
  height: number;
  provinces: FeatureCollection<Geometry, ProvinceProperties> | null;
  pathGenerator: GeoPath<unknown, GeoPermissibleObjects>;
  projected: ProjectedRoutePoints;
  flightArc: CurvedArcGeometry | null;
  directArc: CurvedArcGeometry | null;
  result: FlightEstimateCalculateResponse | null;
}

export function RouteArcSvgLayers({
  svgRef,
  transform,
  width,
  height,
  provinces,
  pathGenerator,
  projected,
  flightArc,
  directArc,
  result,
}: RouteArcSvgLayersProps) {
  const k = Math.max(1, transform.k);
  const inv = 1 / k;
  const flightLeg = result?.legs.find((leg) => leg.kind === 'flight');
  const directLeg = result?.legs[0];

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full select-none cursor-grab active:cursor-grabbing"
      role="img"
      aria-label="Peta rute unit ke unit"
    >
      <defs>
        <marker
          id="flight-arrow"
          viewBox="0 0 12 12"
          refX="10"
          refY="6"
          markerWidth="8"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 12 6 L 0 11 z" fill="#38bdf8" />
        </marker>
        <marker
          id="land-arrow"
          viewBox="0 0 12 12"
          refX="10"
          refY="6"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 12 6 L 0 11 z" fill="#34d399" />
        </marker>
      </defs>

      <g transform={transform.toString()}>
        <g>
          {provinces?.features.map((feat, idx) => (
            <path
              key={feat.properties?.KODE_PROV ?? idx}
              d={pathGenerator(feat) ?? ''}
              fill="#1e293b"
              stroke="#334155"
              strokeWidth={0.8 * inv}
            />
          ))}
        </g>

        {result?.mode === 'flight' && projected.originUnit && projected.originAp && (
          <line
            x1={projected.originUnit[0]}
            y1={projected.originUnit[1]}
            x2={projected.originAp[0]}
            y2={projected.originAp[1]}
            stroke="#fbbf24"
            strokeWidth={2.2 * inv}
            strokeDasharray={`${5 * inv} ${4 * inv}`}
          />
        )}
        {result?.mode === 'flight' && projected.destAp && projected.destUnit && (
          <line
            x1={projected.destAp[0]}
            y1={projected.destAp[1]}
            x2={projected.destUnit[0]}
            y2={projected.destUnit[1]}
            stroke="#fbbf24"
            strokeWidth={2.2 * inv}
            strokeDasharray={`${5 * inv} ${4 * inv}`}
          />
        )}

        {flightArc && (
          <g>
            <path
              d={flightArc.pathD}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={3.2 * inv}
              markerEnd="url(#flight-arrow)"
            />
            <g transform={`translate(${flightArc.midX}, ${flightArc.midY}) scale(${inv})`}>
              <g transform={`rotate(${flightArc.angleDeg})`}>
                <circle r={13} fill="#0c4a6e" stroke="#38bdf8" strokeWidth={1.6} />
                <path
                  d="M-6,-1 L0,-1 L3,-6 L5,-6 L3,-1 L7,-1 L9,-3 L10,-3 L9,0 L10,3 L9,3 L7,1 L3,1 L5,6 L3,6 L0,1 L-6,1 Z"
                  fill="#e0f2fe"
                />
              </g>
              {flightLeg && (
                <text y={-18} textAnchor="middle" fill="#bae6fd" fontSize="11" fontWeight="700">
                  {formatKm(flightLeg.distance_km)}
                </text>
              )}
            </g>
          </g>
        )}

        {directArc && (
          <g>
            {result?.mode === 'train' ? (
              <>
                <path
                  d={directArc.pathD}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth={3.6 * inv}
                  strokeLinecap="round"
                  markerEnd="url(#land-arrow)"
                />
                <path
                  d={directArc.pathD}
                  fill="none"
                  stroke="#064e3b"
                  strokeWidth={1.6 * inv}
                  strokeDasharray={`${3 * inv} ${4 * inv}`}
                />
              </>
            ) : (
              <path
                d={directArc.pathD}
                fill="none"
                stroke="#34d399"
                strokeWidth={2.8 * inv}
                strokeDasharray={`${6 * inv} ${4 * inv}`}
                markerEnd="url(#land-arrow)"
              />
            )}
            {directLeg && (
              <g transform={`translate(${directArc.midX}, ${directArc.midY}) scale(${inv})`}>
                <text y={-10} textAnchor="middle" fill="#a7f3d0" fontSize="11" fontWeight="700">
                  {formatKm(directLeg.distance_km)}
                </text>
              </g>
            )}
          </g>
        )}

        {!result && projected.originUnit && projected.destUnit && (
          <line
            x1={projected.originUnit[0]}
            y1={projected.originUnit[1]}
            x2={projected.destUnit[0]}
            y2={projected.destUnit[1]}
            stroke="#64748b"
            strokeWidth={1.8 * inv}
            strokeDasharray={`${4 * inv} ${4 * inv}`}
          />
        )}

        {projected.originAp && result && (
          <g transform={`translate(${projected.originAp[0]}, ${projected.originAp[1]}) scale(${inv})`}>
            <rect x={-18} y={-24} width={36} height={16} rx={5} fill="#0284c7" />
            <text y={-13} textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700">
              {result.origin_airport.iata_code}
            </text>
            <circle r={5} fill="#38bdf8" stroke="#0f172a" strokeWidth={1.5} />
          </g>
        )}
        {projected.destAp && result && (
          <g transform={`translate(${projected.destAp[0]}, ${projected.destAp[1]}) scale(${inv})`}>
            <rect x={-18} y={-24} width={36} height={16} rx={5} fill="#0284c7" />
            <text y={-13} textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700">
              {result.dest_airport.iata_code}
            </text>
            <circle r={5} fill="#38bdf8" stroke="#0f172a" strokeWidth={1.5} />
          </g>
        )}

        {projected.originUnit && (
          <g transform={`translate(${projected.originUnit[0]}, ${projected.originUnit[1]}) scale(${inv})`}>
            <circle r={6.5} fill="#10b981" stroke="#0f172a" strokeWidth={2} />
            <text y={18} textAnchor="middle" fill="#ecfdf5" fontSize="10" fontWeight="700">
              Asal
            </text>
          </g>
        )}
        {projected.destUnit && (
          <g transform={`translate(${projected.destUnit[0]}, ${projected.destUnit[1]}) scale(${inv})`}>
            <circle r={6.5} fill="#f43f5e" stroke="#0f172a" strokeWidth={2} />
            <text y={18} textAnchor="middle" fill="#ffe4e6" fontSize="10" fontWeight="700">
              Tujuan
            </text>
          </g>
        )}
      </g>
    </svg>
  );
}
