import {
  classifyStatus,
  type AbkThresholdScheme,
  type HorizonMode,
  type StandardMode,
  type StatusKey,
} from '../../../components/insight/abkMapHelpers';
import type {
  AbkMutationEmployeeLookupItem,
  AbkMutationImpactedUnit,
  AbkMutationSimulationDetailResponse,
  PbnAbkUnitItem,
} from '../../../types';

export type SimulationTab = 'moves' | 'impact' | 'map' | 'info';

export interface StagedManualMove {
  employee: AbkMutationEmployeeLookupItem;
  targetUnit: PbnAbkUnitItem;
  notes: string;
}

export interface ComputedPair {
  beforeBez: number;
  afterBez: number;
  standard: number | null;
  beforePct: number | null;
  afterPct: number | null;
  beforeGap: number | null;
  afterGap: number | null;
  beforeStatus: StatusKey;
  afterStatus: StatusKey;
  incoming: number;
  outgoing: number;
  net: number;
}

export function computeImpactedMetric(
  unit: AbkMutationImpactedUnit,
  mode: StandardMode,
  horizon: HorizonMode,
  scheme: AbkThresholdScheme,
): ComputedPair {
  const baseBefore = mode === 'total' ? unit.before_total_bezetting : unit.before_staff_bezetting;
  const baseAfter = mode === 'total' ? unit.after_total_bezetting : unit.after_staff_bezetting;
  const retBefore = mode === 'total' ? unit.before_retiring_1y_total : unit.before_retiring_1y_staff;
  const retAfter = mode === 'total' ? unit.after_retiring_1y_total : unit.after_retiring_1y_staff;

  const beforeBez = horizon === 'current' ? baseBefore : Math.max(0, baseBefore - retBefore);
  const afterBez = horizon === 'current' ? baseAfter : Math.max(0, baseAfter - retAfter);
  const standard = mode === 'total' ? unit.total_standard : unit.staff_standard;

  const beforePct = standard && standard > 0 ? Math.round((beforeBez * 1000) / standard) / 10 : null;
  const afterPct = standard && standard > 0 ? Math.round((afterBez * 1000) / standard) / 10 : null;
  const beforeGap = standard !== null ? beforeBez - standard : null;
  const afterGap = standard !== null ? afterBez - standard : null;
  const beforeStatus = classifyStatus(beforeBez, standard, beforePct, scheme);
  const afterStatus = classifyStatus(afterBez, standard, afterPct, scheme);

  const incoming = mode === 'total' ? unit.incoming_total : unit.incoming_staff;
  const outgoing = mode === 'total' ? unit.outgoing_total : unit.outgoing_staff;
  const net = afterBez - beforeBez;

  return {
    beforeBez,
    afterBez,
    standard,
    beforePct,
    afterPct,
    beforeGap,
    afterGap,
    beforeStatus,
    afterStatus,
    incoming,
    outgoing,
    net,
  };
}

export function formatGap(gap: number | null): string {
  if (gap === null) return '—';
  return gap > 0 ? `+${gap}` : `${gap}`;
}

export function getScenarioStatusMeta(detail: AbkMutationSimulationDetailResponse | null): {
  label: string;
  shortLabel: string;
  tone: 'emerald' | 'amber' | 'slate';
} {
  if (!detail) {
    return { label: 'Pilih Skenario', shortLabel: 'Kosong', tone: 'slate' };
  }
  if (detail.is_finalized && !detail.has_pending_changes) {
    return { label: 'Finalized', shortLabel: 'Final', tone: 'emerald' };
  }
  if (detail.is_finalized && detail.has_pending_changes) {
    return { label: 'Draft (Ada Perubahan Belum Final)', shortLabel: 'Draft Pending', tone: 'amber' };
  }
  return { label: 'Draft (Belum Difinalisasi)', shortLabel: 'Draft Baru', tone: 'slate' };
}
