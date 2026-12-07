import { describe, expect, it } from 'vitest';
import { filterTableRows } from './filterUtils.ts';

describe('filterTableRows', () => {
  it('applies exact and contains matches case insensitively', () => {
    const rows = [
      { Name: 'Alice', Status: 'Active' },
      { Name: 'Bob', Status: 'Inactive' },
      { Name: 'Charlie', Status: 'Active' },
    ];

    expect(filterTableRows(rows, { Name: 'ali' }, 'contains')).toEqual([rows[0]]);
    expect(filterTableRows(rows, { Status: 'active' }, 'equals')).toEqual([rows[0], rows[2]]);
  });

  it('includes any checked value and supports blank cells', () => {
    const rows = [
      { Name: 'Alice', Status: 'Active' },
      { Name: 'Bob', Status: 'Inactive' },
      { Name: 'Cara', Status: 'Active' },
      { Name: '', Status: 'Inactive' },
    ];

    expect(filterTableRows(rows, { Name: ['alice', 'CARA'] })).toEqual([rows[0], rows[2]]);
    expect(filterTableRows(rows, { Name: [''] })).toEqual([rows[3]]);
    expect(filterTableRows(rows, { Name: [] })).toEqual([]);
  });
});
