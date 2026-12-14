import { describe, expect, it } from 'vitest';
import type { PelantikanAgendaDetail, PelantikanAgendaPerson } from '../../../types';
import {
  buildDownloadableGroups,
  buildPreviewGroups,
  filterVisiblePeople,
  summarizeLookupCounts,
} from '../utils/pelantikanGrouping';
import {
  agendaFields,
  choicesFromAgenda,
  daysUntilPelantikan,
  formatDate,
  hasSelectedPendamping,
  isPendamping,
  isSelectablePerson,
  lookupClass,
  lookupLabel,
} from '../utils/pelantikanHelpers';
import {
  clampColumnWidth,
  computeVisibleColumnWidths,
  getBaseColumnWidth,
  getVisibleRosterColumnKeys,
  isRosterColumnWidths,
  MAX_ROSTER_COLUMN_WIDTH,
  ROSTER_COLUMN_MIN_WIDTHS,
  ROSTER_COLUMN_WIDTHS,
} from '../utils/rosterColumns';

function makePerson(overrides: Partial<PelantikanAgendaPerson> = {}): PelantikanAgendaPerson {
  return {
    id: 1,
    row_number: 1,
    source_no: '1',
    source_sheet: 'Sheet1',
    source_row_number: 4,
    source_nama_nip: 'Budi Santoso / 199001012015011001',
    source_jabatan_saat_ini: 'Pelaksana',
    source_usul_jabatan_baru: 'Kepala Seksi',
    nip: '199001012015011001',
    nama: 'Budi Santoso',
    jabatan: 'Analis Anggaran',
    unit_eselon_ii: 'Direktorat Pelaksanaan Anggaran',
    unit_kerja_id: 10,
    unit_city: 'Jakarta',
    eselon: 'III',
    lookup_status: 'matched',
    selected: true,
    modality: 'daring',
    ...overrides,
  };
}

function makeAgenda(overrides: Partial<PelantikanAgendaDetail> = {}): PelantikanAgendaDetail {
  return {
    id: 'agenda-1',
    tanggal_pelantikan: '2026-08-17T00:00:00+07:00',
    hari_pelantikan: 'Senin',
    nd_undangan_pelantikan: 'ND-100/PB/2026',
    tanggal_nd_undangan_pelantikan: '2026-08-10T00:00:00+07:00',
    jam_pelantikan: '09:00',
    dresscode: 'Wastra Nusantara',
    level_jabatan: 'Administrator',
    status: 'ready',
    workflow_mode: 'all_sheets',
    import_strategy: 'all_sheets',
    uploaded_filename: 'roster.xlsx',
    uploaded_sheet: 'Semua sheet',
    last_generated_at: null,
    created_at: '2026-08-01T00:00:00Z',
    updated_at: '2026-08-01T00:00:00Z',
    people: [],
    ...overrides,
  };
}

describe('pelantikanHelpers', () => {
  it('extracts form fields from agenda detail with normalized ISO dates', () => {
    const agenda = makeAgenda();
    expect(agendaFields(agenda)).toEqual({
      tanggal_pelantikan: '2026-08-17',
      nd_undangan_pelantikan: 'ND-100/PB/2026',
      tanggal_nd_undangan_pelantikan: '2026-08-10',
      jam_pelantikan: '09:00',
      dresscode: 'Wastra Nusantara',
      level_jabatan: 'Administrator',
    });
  });

  it('detects pendamping rows case-insensitively and blocks selection', () => {
    const pendamping = makePerson({ source_no: 'Pendamping I', selected: true, modality: 'luring' });
    const regular = makePerson({ source_no: '2', lookup_status: 'duplicate' });
    const missingUnit = makePerson({ unit_eselon_ii: '   ' });
    const notFound = makePerson({ lookup_status: 'not_found' });

    expect(isPendamping(pendamping)).toBe(true);
    expect(isPendamping(regular)).toBe(false);
    expect(isSelectablePerson(pendamping)).toBe(false);
    expect(isSelectablePerson(regular)).toBe(true);
    expect(isSelectablePerson(missingUnit)).toBe(false);
    expect(isSelectablePerson(notFound)).toBe(false);
  });

  it('normalizes pendamping choices to unselected/null and detects stale pendamping selection', () => {
    const agenda = makeAgenda({
      people: [
        makePerson({ id: 1, selected: true, modality: 'luring' }),
        makePerson({ id: 2, source_no: 'Pendamping II', selected: true, modality: 'daring' }),
      ],
    });

    expect(hasSelectedPendamping(agenda)).toBe(true);
    expect(choicesFromAgenda(agenda)).toEqual({
      1: { selected: true, modality: 'luring' },
      2: { selected: false, modality: null },
    });
  });

  it('formats dates and computes Jakarta-timezone day countdowns accurately', () => {
    expect(formatDate('2026-08-17')).toContain('2026');
    const jakartaMorning = new Date('2026-08-15T20:00:00Z'); // 2026-08-16 03:00 WIB
    expect(daysUntilPelantikan('2026-08-17', jakartaMorning)).toBe(1);
    expect(daysUntilPelantikan('2026-08-16', jakartaMorning)).toBe(0);
    expect(daysUntilPelantikan('2026-08-15', jakartaMorning)).toBe(-1);
  });

  it('returns expected lookup labels and classes', () => {
    expect(lookupLabel('matched')).toBe('Cocok');
    expect(lookupLabel('duplicate')).toBe('NIP duplikat');
    expect(lookupLabel('not_found')).toBe('Tidak ditemukan');
    expect(lookupLabel('missing_nip')).toBe('NIP kosong');
    expect(lookupClass('matched')).toContain('emerald');
    expect(lookupClass('duplicate')).toContain('amber');
  });
});

describe('pelantikanGrouping', () => {
  const people: PelantikanAgendaPerson[] = [
    makePerson({
      id: 1,
      unit_eselon_ii: 'Unit B',
      unit_kerja_id: 20,
      source_sheet: 'Mutasi',
      lookup_status: 'matched',
    }),
    makePerson({
      id: 2,
      unit_eselon_ii: 'Unit A',
      unit_kerja_id: 5,
      source_sheet: 'Promosi',
      lookup_status: 'duplicate',
    }),
    makePerson({
      id: 3,
      source_no: 'Pendamping',
      unit_eselon_ii: 'Unit A',
      unit_kerja_id: 5,
      lookup_status: 'matched',
    }),
    makePerson({
      id: 4,
      unit_eselon_ii: 'Unit A',
      unit_kerja_id: 5,
      lookup_status: 'not_found',
    }),
    makePerson({
      id: 5,
      unit_eselon_ii: 'Unit A',
      unit_kerja_id: 5,
      source_sheet: 'Mutasi',
      lookup_status: 'matched',
    }),
  ];

  const choices = {
    1: { selected: true, modality: 'daring' as const },
    2: { selected: true, modality: 'luring' as const },
    3: { selected: false, modality: null },
    4: { selected: false, modality: null },
    5: { selected: true, modality: 'daring' as const },
  };

  it('filters people by matching and modality filters while isolating pendamping', () => {
    expect(filterVisiblePeople(people, choices, 'pendamping', 'all').map((p) => p.id)).toEqual([3]);
    expect(filterVisiblePeople(people, choices, 'matched', 'all').map((p) => p.id)).toEqual([1, 5]);
    expect(filterVisiblePeople(people, choices, 'all', 'luring').map((p) => p.id)).toEqual([2]);
    expect(filterVisiblePeople(people, choices, 'all', 'unselected').map((p) => p.id)).toEqual([3, 4]);
    expect(summarizeLookupCounts(people)).toEqual({
      matchedCount: 3,
      duplicateCount: 1,
      unmatchedCount: 1,
    });
  });

  it('groups preview and downloadable documents by unit (and sheet when isolated_sheets)', () => {
    const mergedAgenda = makeAgenda({
      workflow_mode: 'all_sheets',
      import_strategy: 'all_sheets',
      people,
    });
    const mergedPreview = buildPreviewGroups(mergedAgenda, choices);
    expect(mergedPreview.map((g) => g.unit)).toEqual(['Unit A', 'Unit B']);
    expect(mergedPreview[0].modalityCounts).toEqual({ daring: 1, luring: 1 });
    expect(mergedPreview[0].sourceSheet).toBeNull();

    const mergedDownloads = buildDownloadableGroups(mergedPreview, choices);
    expect(mergedDownloads).toHaveLength(3);
    expect(mergedDownloads.map((d) => `${d.unit}:${d.modality}:${d.personIds.join(',')}`)).toEqual([
      'Unit A:daring:5',
      'Unit A:luring:2',
      'Unit B:daring:1',
    ]);

    const isolatedAgenda = makeAgenda({
      workflow_mode: 'all_sheets',
      import_strategy: 'isolated_sheets',
      people,
    });
    const isolatedPreview = buildPreviewGroups(isolatedAgenda, choices);
    expect(isolatedPreview).toHaveLength(3);
    expect(isolatedPreview.map((g) => `${g.unit}:${g.sourceSheet}`)).toEqual([
      'Unit A:Mutasi',
      'Unit A:Promosi',
      'Unit B:Mutasi',
    ]);
  });
});

describe('rosterColumns', () => {
  it('validates stored column width objects strictly', () => {
    expect(isRosterColumnWidths({ ...ROSTER_COLUMN_WIDTHS })).toBe(true);
    expect(isRosterColumnWidths(null)).toBe(false);
    expect(isRosterColumnWidths([])).toBe(false);
    expect(isRosterColumnWidths({ ...ROSTER_COLUMN_WIDTHS, nip: 10 })).toBe(false);
    expect(
      isRosterColumnWidths({ ...ROSTER_COLUMN_WIDTHS, name: MAX_ROSTER_COLUMN_WIDTH + 1 }),
    ).toBe(false);
  });

  it('filters visible columns in Lite View and distributes extra width proportionally', () => {
    const fullKeys = getVisibleRosterColumnKeys(false);
    const liteKeys = getVisibleRosterColumnKeys(true);
    expect(fullKeys).toHaveLength(13);
    expect(liteKeys).toHaveLength(8);
    expect(liteKeys).not.toContain('nip');

    const baseSum = liteKeys.reduce((acc, key) => acc + ROSTER_COLUMN_WIDTHS[key], 0);
    const expanded = computeVisibleColumnWidths(
      ROSTER_COLUMN_WIDTHS,
      liteKeys,
      baseSum + 200,
      true,
    );
    expect(expanded.sourceName).toBeCloseTo(ROSTER_COLUMN_WIDTHS.sourceName + 40);
    expect(expanded.sourcePosition).toBeCloseTo(ROSTER_COLUMN_WIDTHS.sourcePosition + 80);
    expect(expanded.proposedPosition).toBeCloseTo(ROSTER_COLUMN_WIDTHS.proposedPosition + 80);

    const recoveredBase = getBaseColumnWidth(
      'sourcePosition',
      expanded.sourcePosition + 30,
      ROSTER_COLUMN_WIDTHS,
      liteKeys,
      baseSum + 200,
      true,
    );
    expect(recoveredBase).toBeCloseTo(ROSTER_COLUMN_WIDTHS.sourcePosition + 50);
  });

  it('clamps column widths between column minimum and max ceiling', () => {
    expect(clampColumnWidth('nip', 20)).toBe(ROSTER_COLUMN_MIN_WIDTHS.nip);
    expect(clampColumnWidth('nip', 999)).toBe(MAX_ROSTER_COLUMN_WIDTH);
    expect(clampColumnWidth('nip', 240.6)).toBe(241);
  });
});
