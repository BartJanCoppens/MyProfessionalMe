// Imports a module fresh while `#instance` points at one instance file, so a test can see how the app reads another company's settings.
// Only for modules that do not need React: for a screen test, mock '#instance' at the top of the file instead.
import { vi } from 'vitest';

export async function importUnderInstance<T>(id: 'myprofessionalme' | 'clearstream', load: () => Promise<T>): Promise<T> {
  vi.resetModules();
  vi.doMock('#instance', async () => ({ default: (await import(`../../supabase/functions/_shared/instances/${id}.ts`)).default }));
  try { return await load(); } finally { vi.doUnmock('#instance'); }
}
