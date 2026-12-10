import {
  STATUS_COLORS,
  ZONA_COLORS,
  ZONA_LABELS,
  type HorizonMode,
  type StandardMode,
  type StatusFilter,
  type StatusKey,
  type ThresholdScheme,
  type ZonaFilter,
  type ZonaKey,
} from './abkMapHelpers';

export type MapExportTheme = 'dark' | 'light';

export interface AbkMapExportMetadata {
  regionLabel: string;
  regionKey: string;
  mode: StandardMode;
  horizon: HorizonMode;
  scheme: ThresholdScheme;
  statusFilter: StatusFilter;
  zonaFilter: ZonaFilter;
  kelasFilter: string;
  search: string;
  overallLabel: string;
  overallPct: number | null;
  overallBez: number;
  overallStd: number;
  statusCounts: Record<StatusKey, number>;
  schemeLabels: Record<StatusKey, string>;
  zonaCounts: Record<ZonaKey, number>;
}

interface ThemePalette {
  bg: string;
  panelBg: string;
  panelBorder: string;
  title: string;
  subtitle: string;
  muted: string;
  ocean: string;
  land: string;
  border: string;
  hoverStroke: string;
  markerStroke: string;
  accent: string;
}

const PALETTES: Record<MapExportTheme, ThemePalette> = {
  dark: {
    bg: '#020617',
    panelBg: '#0f172a',
    panelBorder: '#1e293b',
    title: '#f8fafc',
    subtitle: '#cbd5e1',
    muted: '#94a3b8',
    ocean: '#07111e',
    land: '#16263d',
    border: '#2a4365',
    hoverStroke: '#38bdf8',
    markerStroke: '#020617',
    accent: '#38bdf8',
  },
  light: {
    bg: '#f8fafc',
    panelBg: '#ffffff',
    panelBorder: '#cbd5e1',
    title: '#0f172a',
    subtitle: '#334155',
    muted: '#64748b',
    ocean: '#e0f2fe',
    land: '#e2e8f0',
    border: '#94a3b8',
    hoverStroke: '#0284c7',
    markerStroke: '#ffffff',
    accent: '#0284c7',
  },
};

export function resolveExportSvgMarkup(svgEl: SVGSVGElement, theme: MapExportTheme): string {
  const palette = PALETTES[theme];
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', '920');
  clone.setAttribute('height', '380');

  const raw = new XMLSerializer().serializeToString(clone);
  return raw
    .replaceAll('var(--ih-map-ocean)', palette.ocean)
    .replaceAll('var(--ih-map-land)', palette.land)
    .replaceAll('var(--ih-map-border)', palette.border)
    .replaceAll('var(--ih-map-hover-stroke)', palette.hoverStroke)
    .replaceAll('var(--ih-map-marker-stroke)', palette.markerStroke);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function exportAbkMapToPng(
  svgEl: SVGSVGElement,
  theme: MapExportTheme,
  meta: AbkMapExportMetadata,
): Promise<void> {
  const palette = PALETTES[theme];
  const svgMarkup = resolveExportSvgMarkup(svgEl, theme);

  const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = window.URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Gagal merender SVG peta ke gambar.'));
      image.src = svgUrl;
    });

    const scale = 2;
    const width = 1000;
    const height = 560;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context tidak tersedia.');
    ctx.scale(scale, scale);

    // Outer background
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, height);

    // Main panel
    drawRoundedRect(ctx, 16, 16, width - 32, height - 32, 16);
    ctx.fillStyle = palette.panelBg;
    ctx.fill();
    ctx.strokeStyle = palette.panelBorder;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Header
    const isZonaMode = meta.scheme === 'zona';
    ctx.fillStyle = palette.title;
    ctx.font = 'bold 16px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(
      isZonaMode
        ? 'Peta Klasifikasi Zona Unit Kerja'
        : 'Peta Pemenuhan Standar Pegawai (Bezetting vs ABK)',
      36,
      46,
    );

    const filterParts = isZonaMode
      ? [`Wilayah: ${meta.regionLabel}`, 'Skema: Zona Unit']
      : [
          `Wilayah: ${meta.regionLabel}`,
          meta.mode === 'total' ? 'Mode: Total Standar' : 'Mode: Staf (Es. 5,7,8,9,10)',
          meta.horizon === 'current' ? 'Horizon: Saat Ini' : 'Horizon: Proyeksi -1 Th Pensiun',
          meta.scheme === 'exact' ? 'Skema: Tepat 100%' : 'Skema: Ideal 75–125%',
        ];
    if (meta.kelasFilter !== 'all') filterParts.push(`Tipe: ${meta.kelasFilter}`);
    if (meta.zonaFilter !== 'all') filterParts.push(`Zona: ${ZONA_LABELS[meta.zonaFilter]}`);
    if (!isZonaMode && meta.statusFilter !== 'all') filterParts.push(`Status: ${meta.schemeLabels[meta.statusFilter]}`);
    if (meta.search.trim()) filterParts.push(`Cari: "${meta.search.trim()}"`);

    ctx.fillStyle = palette.muted;
    ctx.font = '11px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(filterParts.join('  ·  '), 36, 66);

    // Compact KPI Cards Strip (5 cards)
    const cards: Array<{ label: string; value: string; sub: string; color: string }> = isZonaMode
      ? [
          {
            label: ZONA_LABELS.Perintis,
            value: String(meta.zonaCounts.Perintis),
            sub: 'Klasifikasi zona',
            color: ZONA_COLORS.Perintis,
          },
          {
            label: ZONA_LABELS.Berkembang,
            value: String(meta.zonaCounts.Berkembang),
            sub: 'Klasifikasi zona',
            color: ZONA_COLORS.Berkembang,
          },
          {
            label: ZONA_LABELS.Mapan,
            value: String(meta.zonaCounts.Mapan),
            sub: 'Klasifikasi zona',
            color: ZONA_COLORS.Mapan,
          },
          {
            label: ZONA_LABELS.Strategis,
            value: String(meta.zonaCounts.Strategis),
            sub: 'Klasifikasi zona',
            color: ZONA_COLORS.Strategis,
          },
          {
            label: ZONA_LABELS.unset,
            value: String(meta.zonaCounts.unset),
            sub: 'Belum diatur',
            color: ZONA_COLORS.unset,
          },
        ]
      : [
          {
            label: meta.overallLabel,
            value: meta.overallPct !== null ? `${meta.overallPct}%` : '—',
            sub: `${meta.overallBez.toLocaleString()} / ${meta.overallStd.toLocaleString()}`,
            color: palette.accent,
          },
          {
            label: meta.schemeLabels.under,
            value: String(meta.statusCounts.under),
            sub: 'Unit prioritas',
            color: STATUS_COLORS.under,
          },
          {
            label: meta.schemeLabels.ideal,
            value: String(meta.statusCounts.ideal),
            sub: 'Sesuai ABK',
            color: STATUS_COLORS.ideal,
          },
          {
            label: meta.schemeLabels.over,
            value: String(meta.statusCounts.over),
            sub: 'Redistribusi',
            color: STATUS_COLORS.over,
          },
          {
            label: meta.schemeLabels.unset,
            value: String(meta.statusCounts.unset),
            sub: 'Belum diatur',
            color: STATUS_COLORS.unset,
          },
        ];

    const cardGap = 10;
    const cardTotalW = width - 72;
    const cardW = (cardTotalW - cardGap * 4) / 5;
    const cardY = 80;
    const cardH = 56;

    cards.forEach((card, idx) => {
      const cx = 36 + idx * (cardW + cardGap);
      drawRoundedRect(ctx, cx, cardY, cardW, cardH, 10);
      ctx.fillStyle = theme === 'dark' ? '#0b1220' : '#f1f5f9';
      ctx.fill();
      ctx.strokeStyle = palette.panelBorder;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Color dot + label
      ctx.fillStyle = card.color;
      ctx.beginPath();
      ctx.arc(cx + 12, cardY + 15, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.muted;
      ctx.font = 'bold 9.5px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText(card.label.toUpperCase().slice(0, 22), cx + 20, cardY + 18);

      ctx.fillStyle = card.color;
      ctx.font = 'bold 16px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(card.value, cx + 12, cardY + 38);

      ctx.fillStyle = palette.muted;
      ctx.font = '10px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText(card.sub, cx + 12, cardY + 50);
    });

    // Map Frame
    const mapX = 36;
    const mapY = 148;
    const mapW = width - 72;
    const mapH = 382;
    drawRoundedRect(ctx, mapX, mapY, mapW, mapH, 12);
    ctx.fillStyle = palette.ocean;
    ctx.fill();
    ctx.strokeStyle = palette.panelBorder;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.save();
    drawRoundedRect(ctx, mapX, mapY, mapW, mapH, 12);
    ctx.clip();
    ctx.drawImage(img, mapX + 4, mapY + 2, mapW - 8, mapH - 4);
    ctx.restore();

    // Footer timestamp
    const stamp = new Date().toLocaleString('id-ID');
    ctx.fillStyle = palette.muted;
    ctx.font = '10px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(`Diekspor dari Insight Hub · ${stamp}`, 36, height - 22);

    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = isZonaMode
      ? `peta-zona-${meta.regionKey}-${theme}.png`
      : `peta-abk-${meta.regionKey}-${meta.mode}-${theme}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    window.URL.revokeObjectURL(svgUrl);
  }
}
