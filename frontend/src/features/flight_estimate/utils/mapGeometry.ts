import { geoMercator, type GeoProjection } from 'd3-geo';
import { zoomIdentity, type ZoomTransform } from 'd3-zoom';
import type { FeatureCollection, Geometry } from 'geojson';
import type { ProvinceProperties } from '../../../components/insight/abkMapHelpers';

export interface CurvedArcGeometry {
  pathD: string;
  midX: number;
  midY: number;
  angleDeg: number;
}

export function buildCurvedArc(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): CurvedArcGeometry {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);

  if (dist < 1) {
    return {
      pathD: `M ${x1} ${y1} L ${x2} ${y2}`,
      midX: x1,
      midY: y1,
      angleDeg: 0,
    };
  }

  let nx = -dy / dist;
  let ny = dx / dist;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }

  const lift = Math.min(95, Math.max(22, dist * 0.24));
  const cx = (x1 + x2) / 2 + nx * lift;
  const cy = (y1 + y2) / 2 + ny * lift;

  const midX = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
  const midY = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  return {
    pathD: `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
    midX,
    midY,
    angleDeg,
  };
}

export function buildGroundPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  gentleInland = false,
): CurvedArcGeometry {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  if (!gentleInland || dist < 20) {
    return {
      pathD: `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`,
      midX: (x1 + x2) / 2,
      midY: (y1 + y2) / 2,
      angleDeg,
    };
  }

  // Keep Java rail routes inland (southward/+y bias) instead of arcing over the Java Sea
  let nx = -dy / dist;
  let ny = dx / dist;
  if (ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const sag = Math.min(14, dist * 0.06);
  const cx = (x1 + x2) / 2 + nx * sag;
  const cy = (y1 + y2) / 2 + ny * sag;

  return {
    pathD: `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
    midX: 0.25 * x1 + 0.5 * cx + 0.25 * x2,
    midY: 0.25 * y1 + 0.5 * cy + 0.25 * y2,
    angleDeg,
  };
}

export function createIndonesiaProjection(
  provinces: FeatureCollection<Geometry, ProvinceProperties> | null,
  width: number,
  height: number,
): GeoProjection {
  const proj = geoMercator();
  if (provinces && provinces.features.length > 0) {
    proj.fitExtent(
      [
        [16, 14],
        [width - 16, height - 14],
      ],
      provinces,
    );
    return proj;
  }
  return proj.center([118.0, -2.5]).scale(980).translate([width / 2, height / 2]);
}

export function computeRouteZoomTransform(
  projectedPoints: Array<[number, number]>,
  width: number,
  height: number,
): ZoomTransform {
  if (projectedPoints.length < 2) {
    return zoomIdentity;
  }

  const xs = projectedPoints.map(([x]) => x);
  const ys = projectedPoints.map(([, y]) => y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const dx = Math.max(40, maxX - minX);
  const dy = Math.max(30, maxY - minY);
  const scale = Math.max(1, Math.min(8, Math.min((width * 0.72) / dx, (height * 0.68) / dy)));
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  return zoomIdentity
    .translate(width / 2, height / 2)
    .scale(scale)
    .translate(-cx, -cy);
}
