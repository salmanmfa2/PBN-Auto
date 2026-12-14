import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { geoPath } from 'd3-geo';
import { select } from 'd3-selection';
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import type { FeatureCollection, Geometry } from 'geojson';
import type { ProvinceProperties } from '../../../components/insight/abkMapHelpers';
import { TouchMapGuard } from '../../../components/mobile/TouchMapGuard';
import { useViewport } from '../../../hooks/useViewport';
import type { FlightEstimateCalculateResponse, FlightEstimateUnitItem } from '../types';
import {
  buildCurvedArc,
  buildGroundPath,
  computeRouteZoomTransform,
  createIndonesiaProjection,
} from '../utils/mapGeometry';
import { RouteArcSvgLayers, type ProjectedRoutePoints } from './RouteArcSvgLayers';

const MAP_WIDTH = 760;
const MAP_HEIGHT = 400;

interface RouteArcMapProps {
  provinces: FeatureCollection<Geometry, ProvinceProperties> | null;
  selectedOrigin: FlightEstimateUnitItem | null;
  selectedDest: FlightEstimateUnitItem | null;
  result: FlightEstimateCalculateResponse | null;
}

export function RouteArcMap({
  provinces,
  selectedOrigin,
  selectedDest,
  result,
}: RouteArcMapProps) {
  const { isMobile } = useViewport();
  const [mapInteractive, setMapInteractive] = useState(false);
  const [transform, setTransform] = useState<ZoomTransform>(zoomIdentity);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomBehaviorRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  const projection = useMemo(
    () => createIndonesiaProjection(provinces, MAP_WIDTH, MAP_HEIGHT),
    [provinces],
  );

  const pathGenerator = useMemo(() => geoPath().projection(projection), [projection]);

  const projected = useMemo<ProjectedRoutePoints>(() => {
    const project = (lat: number, lon: number) => projection([lon, lat]) ?? null;
    if (result) {
      return {
        originUnit: project(result.origin_unit.latitude, result.origin_unit.longitude),
        destUnit: project(result.dest_unit.latitude, result.dest_unit.longitude),
        originAp:
          result.mode === 'flight'
            ? project(result.origin_airport.latitude, result.origin_airport.longitude)
            : null,
        destAp:
          result.mode === 'flight'
            ? project(result.dest_airport.latitude, result.dest_airport.longitude)
            : null,
      };
    }
    return {
      originUnit: selectedOrigin ? project(selectedOrigin.latitude, selectedOrigin.longitude) : null,
      destUnit: selectedDest ? project(selectedDest.latitude, selectedDest.longitude) : null,
      originAp: null,
      destAp: null,
    };
  }, [projection, result, selectedOrigin, selectedDest]);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const behavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 16])
      .translateExtent([
        [-160, -120],
        [MAP_WIDTH + 160, MAP_HEIGHT + 120],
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

  const fitRoute = useCallback(() => {
    const svgEl = svgRef.current;
    const behavior = zoomBehaviorRef.current;
    if (!svgEl || !behavior) return;
    const pts = [
      projected.originUnit,
      projected.destUnit,
      projected.originAp,
      projected.destAp,
    ].filter((pt): pt is [number, number] => pt !== null);
    const next = computeRouteZoomTransform(pts, MAP_WIDTH, MAP_HEIGHT);
    select(svgEl).call(behavior.transform, next);
  }, [projected]);

  const resetIndonesiaView = useCallback(() => {
    const svgEl = svgRef.current;
    const behavior = zoomBehaviorRef.current;
    if (!svgEl || !behavior) return;
    select(svgEl).call(behavior.transform, zoomIdentity);
  }, []);

  const stepZoom = useCallback((factor: number) => {
    const svgEl = svgRef.current;
    const behavior = zoomBehaviorRef.current;
    if (!svgEl || !behavior) return;
    select(svgEl).call(behavior.scaleBy, factor);
  }, []);

  useEffect(() => {
    if (result) {
      fitRoute();
    } else {
      resetIndonesiaView();
    }
  }, [result, provinces, fitRoute, resetIndonesiaView]);

  const flightArc = useMemo(() => {
    if (result?.mode !== 'flight' || !projected.originAp || !projected.destAp) return null;
    return buildCurvedArc(
      projected.originAp[0],
      projected.originAp[1],
      projected.destAp[0],
      projected.destAp[1],
    );
  }, [result?.mode, projected.originAp, projected.destAp]);

  const directArc = useMemo(() => {
    if (!result || result.mode === 'flight' || !projected.originUnit || !projected.destUnit) return null;
    return buildGroundPath(
      projected.originUnit[0],
      projected.originUnit[1],
      projected.destUnit[0],
      projected.destUnit[1],
      result.mode === 'train',
    );
  }, [result, projected.originUnit, projected.destUnit]);

  return (
    <section className="ih-panel flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-100">Peta Rute Perjalanan</h3>
          <p className="text-[11px] text-slate-400">
            Scroll / drag untuk zoom · Lengkung biru = terbang · Jalur rel/darat = rute daratan
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {result && (
            <span className="rounded-full border border-sky-500/35 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase text-sky-300">
              Moda: {result.mode === 'flight' ? 'Pesawat' : result.mode === 'train' ? 'Kereta Api' : 'Darat / Mobil'}
            </span>
          )}
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950/80 p-0.5 text-[11px]">
            <button
              type="button"
              aria-label="Perbesar peta"
              onClick={() => stepZoom(1.45)}
              className="rounded-lg px-2 py-1 font-bold text-slate-200 hover:bg-slate-800"
            >
              +
            </button>
            <button
              type="button"
              aria-label="Perkecil peta"
              onClick={() => stepZoom(1 / 1.45)}
              className="rounded-lg px-2 py-1 font-bold text-slate-200 hover:bg-slate-800"
            >
              −
            </button>
            <button
              type="button"
              onClick={fitRoute}
              className="rounded-lg px-2 py-1 font-semibold text-sky-300 hover:bg-slate-800"
            >
              Fokus Rute
            </button>
            <button
              type="button"
              onClick={resetIndonesiaView}
              className="rounded-lg px-2 py-1 font-semibold text-slate-300 hover:bg-slate-800"
            >
              Indonesia
            </button>
          </div>
        </div>
      </div>

      <TouchMapGuard
        isMobile={isMobile}
        isInteractive={mapInteractive}
        onToggleInteractive={() => setMapInteractive((v) => !v)}
        onZoomIn={() => stepZoom(1.45)}
        onZoomOut={() => stepZoom(1 / 1.45)}
        onReset={resetIndonesiaView}
        extraControls={
          result ? (
            <button
              type="button"
              onClick={fitRoute}
              className="pointer-events-auto min-h-[44px] rounded-xl border border-sky-400/50 bg-slate-950/90 px-3 py-2 text-xs font-semibold text-sky-200 shadow-lg"
            >
              Fokus Rute
            </button>
          ) : undefined
        }
      >
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/90">
          <RouteArcSvgLayers
            svgRef={svgRef}
            transform={transform}
            width={MAP_WIDTH}
            height={MAP_HEIGHT}
            provinces={provinces}
            pathGenerator={pathGenerator}
            projected={projected}
            flightArc={flightArc}
            directArc={directArc}
            result={result}
          />
        </div>
      </TouchMapGuard>

      {result && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <a
            href={result.google_maps_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
          >
            Buka Rute di Google Maps ↗
          </a>
          {result.google_flights_url && (
            <a
              href={result.google_flights_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
            >
              Cek di Google Flights ↗
            </a>
          )}
        </div>
      )}
    </section>
  );
}
