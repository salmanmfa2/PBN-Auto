import { describe, expect, it } from 'vitest';
import {
  areRecordQueriesEqual,
  normalizeRecordFilters,
  serializeRecordQuery,
} from '../recordQueryState';

describe('recordQueryState', () => {
  it('normalizes filters by trimming values, dropping blanks and sorting keys', () => {
    expect(
      normalizeRecordFilters({
        eselon: ' III.A ',
        unit_eselon_ii: '',
        status: '   ',
        nama: 'Budi',
      }),
    ).toEqual([
      ['eselon', 'III.A'],
      ['nama', 'Budi'],
    ]);
  });

  it('treats equivalent applied and draft queries as equal', () => {
    expect(
      areRecordQueriesEqual(
        'Budi',
        { eselon: ' III.A ', unit_eselon_ii: '' },
        'Budi',
        { eselon: 'III.A' },
      ),
    ).toBe(true);
    expect(
      areRecordQueriesEqual('Budi', { eselon: 'III.A' }, 'Budi', {
        eselon: 'III.A',
        status: 'Tinggi',
      }),
    ).toBe(false);
  });

  it('distinguishes search terms', () => {
    expect(serializeRecordQuery('Budi', {})).not.toBe(
      serializeRecordQuery('Budi S', {}),
    );
  });
});
