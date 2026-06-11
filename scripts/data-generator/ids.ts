// Cheap, deterministic, collision-free id generator so the generator can
// pre-assign foreign keys in memory before any database round-trip.
const counters = new Map<string, number>();

export function genId(prefix: string): string {
  const n = (counters.get(prefix) ?? 0) + 1;
  counters.set(prefix, n);
  return `${prefix}_${n.toString(36).padStart(7, '0')}`;
}

export function resetIds(): void {
  counters.clear();
}
