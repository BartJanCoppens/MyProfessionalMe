// Runs before every test file: the Supabase client is always the in-memory fake, so no test can reach a real project.
import { vi } from 'vitest';
import { installDenoEnv } from './denoEnv';

vi.mock('@supabase/supabase-js', async () => { const { db } = await import('./fakeSupabase'); return { createClient: () => db.client }; });

// The edge functions' shared code reads its instance secrets from Deno.env; tests get the default instance's values.
installDenoEnv();
