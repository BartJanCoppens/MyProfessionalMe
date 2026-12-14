// Imports a module fresh while `#instance` and `#instance-seed` point at one instance's files, so a test can see how the app reads another company's settings.
// Only for modules that do not need React: for a screen test, mock '#instance' and '#instance-seed' at the top of the file instead.
import { vi } from 'vitest';

const SETTINGS = {
  myprofessionalme: () => import('../../supabase/functions/_shared/instances/myprofessionalme.ts'),
  clearstream: () => import('../../supabase/functions/_shared/instances/clearstream.ts'),
};
const SEEDS = {
  myprofessionalme: () => import('../../supabase/functions/_shared/instances/myprofessionalme.seed.ts'),
  clearstream: () => import('../../supabase/functions/_shared/instances/clearstream.seed.ts'),
};

export async function importUnderInstance<T>(id: keyof typeof SETTINGS, load: () => Promise<T>): Promise<T> {
  vi.resetModules();
  vi.doMock('#instance', async () => ({ default: (await SETTINGS[id]()).default }));
  vi.doMock('#instance-seed', async () => ({ seed: (await SEEDS[id]()).seed }));
  try { return await load(); } finally { vi.doUnmock('#instance'); vi.doUnmock('#instance-seed'); }
}
