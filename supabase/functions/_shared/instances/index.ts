// The one list of instances (vite.config.ts, scripts/bundle-scan.mjs, scripts/check-instance.ts and the tests read it). A new instance is added here and as <id>.ts and <id>.seed.ts.
import type { Instance } from './types.ts';

export const INSTANCE_IDS = ['myprofessionalme', 'clearstream'] as const;
export type InstanceId = (typeof INSTANCE_IDS)[number];

// The lines and stages that `others` name and `instance` does not (shared words such as Analyst and Director are left out).
export function namesOnlyInOthers(instance: Pick<Instance, 'lines' | 'stages'>, others: readonly Pick<Instance, 'lines' | 'stages'>[]): string[] {
  const own = new Set([...instance.lines, ...instance.stages]);
  return [...new Set(others.flatMap((o) => [...o.lines, ...o.stages]).filter((n) => !own.has(n)))];
}
