import type { RefObject } from 'react';
import type { GeoPath } from 'd3-geo';
import type { ZoomTransform } from 'd3-zoom';
import type { FeatureCollection, Geometry } from 'geojson';
import type { PbnAbkUnitItem } from '../../../../types';
import { TouchMapGuard } from '../../../../components/mobile/TouchMapGuard';
import {
  REGION_PRESETS,
  type HorizonMode,
  type ProvinceProperties,
  type RegionPreset,
  type StandardMode,
  type ThresholdScheme,
  type ZonaFilter,
} from '../../../../components/insight/abkMapHelpers';
import type { MapExportTheme } from '../../../../components/insight/abkMapExport';
import { AbkMapCanvasControls } from './AbkMapCanvasControls';
import { AbkMapSelectedUnitBar } from './AbkMapSelectedUnitBar';
import { AbkMapSvg, type HierarchyArc, type ProjectedMarker } from './AbkMapSvg';

interface AbkMapCanvasProps {
  svgRef: RefObject<SVGSVGElement | null>;
  exportMenuRef: RefObject<HTMLDivElement | null>;
  provinces: FeatureCollection<Geometry, ProvinceProperties> | null;
  pathGenerator: GeoPath;
  transform: ZoomTransform;
  projectedMarkers: ProjectedMarker[];
  provinceStatusMap: Map<string, string>;
  hierarchyArcs: HierarchyArc[];
  selectedUnit: PbnAbkUnitItem | null;
  selectedUnitId: number | null;
  onSelectUnit: (unitId: number) => void;
  hoveredUnit: PbnAbkUnitItem | null;
  hoveredUnitId: number | null;
  onHoverUnit: (unitId: number | null) => void;
  hoveredProvince: string | null;
  onHoverProvince: (province: string | null) => void;
  viewportKey: string;
  onApplyPreset: (preset: RegionPreset) => void;
  onStepZoom: (factor: number) => void;
  isLoading: boolean;
  isExportingImage: boolean;
  showExportMenu: boolean;
  onToggleExportMenu: () => void;
  onExportImage: (theme: MapExportTheme) => void;
  mode: StandardMode;
  horizon: HorizonMode;
  scheme: ThresholdScheme;
  isZonaMode: boolean;
  kelasFilter: string;
  kelasOptions: string[];
  onChangeKelasFilter: (value: string) => void;
  zonaFilter: ZonaFilter;
  onChangeZonaFilter: (value: ZonaFilter) => void;
  isMobile: boolean;
  mapInteractive: boolean;
  onToggleInteractive: () => void;
  canManageStandards: boolean;
  togglingUnitId: number | null;
  onToggleUnitActive: (unit: PbnAbkUnitItem) => void;
}

export function AbkMapCanvas({
  svgRef,
  exportMenuRef,
  provinces,
  pathGenerator,
  transform,
  projectedMarkers,
  provinceStatusMap,
  hierarchyArcs,
  selectedUnit,
  selectedUnitId,
  onSelectUnit,
  hoveredUnit,
  hoveredUnitId,
  onHoverUnit,
  hoveredProvince,
  onHoverProvince,
  viewportKey,
  onApplyPreset,
  onStepZoom,
  isLoading,
  isExportingImage,
  showExportMenu,
  onToggleExportMenu,
  onExportImage,
  mode,
  horizon,
  scheme,
  isZonaMode,
  kelasFilter,
  kelasOptions,
  onChangeKelasFilter,
  zonaFilter,
  onChangeZonaFilter,
  isMobile,
  mapInteractive,
  onToggleInteractive,
  canManageStandards,
  togglingUnitId,
  onToggleUnitActive,
}: AbkMapCanvasProps) {
  return (
    <div className="flex flex-col rounded-xl border border-slate-800 bg-slate-950/70 p-3">
      <AbkMapCanvasControls
        viewportKey={viewportKey}
        onApplyPreset={onApplyPreset}
        onStepZoom={onStepZoom}
        isExportingImage={isExportingImage}
        isLoading={isLoading}
        showExportMenu={showExportMenu}
        onToggleExportMenu={onToggleExportMenu}
        exportMenuRef={exportMenuRef}
        onExportImage={onExportImage}
        hoveredUnit={hoveredUnit}
        hoveredProvince={hoveredProvince}
        mode={mode}
        horizon={horizon}
        isZonaMode={isZonaMode}
        kelasFilter={kelasFilter}
        kelasOptions={kelasOptions}
        onChangeKelasFilter={onChangeKelasFilter}
        zonaFilter={zonaFilter}
        onChangeZonaFilter={onChangeZonaFilter}
      />

      <TouchMapGuard
        isMobile={isMobile}
        isInteractive={mapInteractive}
        onToggleInteractive={onToggleInteractive}
        onZoomIn={() => onStepZoom(1.4)}
        onZoomOut={() => onStepZoom(1 / 1.4)}
        onReset={() => onApplyPreset(REGION_PRESETS[0])}
      >
        <AbkMapSvg
          svgRef={svgRef}
          isLoading={isLoading}
          provinces={provinces}
          pathGenerator={pathGenerator}
          transform={transform}
          provinceStatusMap={provinceStatusMap}
          hierarchyArcs={hierarchyArcs}
          projectedMarkers={projectedMarkers}
          selectedUnitId={selectedUnitId}
          hoveredUnitId={hoveredUnitId}
          hoveredProvince={hoveredProvince}
          onSelectUnit={onSelectUnit}
          onHoverUnit={onHoverUnit}
          onHoverProvince={onHoverProvince}
          mode={mode}
          horizon={horizon}
          scheme={scheme}
          isZonaMode={isZonaMode}
        />
      </TouchMapGuard>

      <AbkMapSelectedUnitBar
        isMobile={isMobile}
        selectedUnit={selectedUnit}
        mode={mode}
        canManageStandards={canManageStandards}
        togglingUnitId={togglingUnitId}
        onToggleUnitActive={onToggleUnitActive}
      />
    </div>
  );
}
