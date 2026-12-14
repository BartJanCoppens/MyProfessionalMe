// The pure part of check-instance: does a database's reference rows equal an instance file? No I/O, so Vitest can import it.
export type ReferenceRow = { name: string; position: number };
export type Reference = { lines: ReferenceRow[]; stages: ReferenceRow[] };

const names = (rows: ReferenceRow[]) => [...rows].sort((a, b) => a.position - b.position).map((r) => r.name);

// One message per table that differs; an empty list means the database matches the instance.
export function compareReference(instance: { lines: readonly string[]; stages: readonly string[] }, found: Reference): string[] {
  const tables: [string, readonly string[], string[]][] = [
    ['business_lines', instance.lines, names(found.lines)],
    ['career_stages', instance.stages, names(found.stages)],
  ];
  return tables
    .filter(([, expected, actual]) => expected.join('\u0000') !== actual.join('\u0000'))
    .map(([table, expected, actual]) => `${table}: expected ${expected.join(', ')} but found ${actual.join(', ') || 'no rows'}`);
}
