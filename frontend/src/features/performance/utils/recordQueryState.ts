export function normalizeRecordFilters(
  filters: Record<string, string>,
): Array<[string, string]> {
  return Object.entries(filters)
    .map(([key, value]): [string, string] => [key, value.trim()])
    .filter(([, value]) => value.length > 0)
    .sort(([left], [right]) => left.localeCompare(right));
}

export function serializeRecordQuery(
  search: string,
  filters: Record<string, string>,
): string {
  return JSON.stringify([search, normalizeRecordFilters(filters)]);
}

export function areRecordQueriesEqual(
  search: string,
  filters: Record<string, string>,
  otherSearch: string,
  otherFilters: Record<string, string>,
): boolean {
  return serializeRecordQuery(search, filters)
    === serializeRecordQuery(otherSearch, otherFilters);
}
