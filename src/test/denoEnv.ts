// The Deno global the shared edge-function code reads secrets from. setup.ts installs the default instance's values for every test;
// a test changes or removes one with setDenoEnv (undefined removes) and puts them back with resetDenoEnv.
import mpm from '../../supabase/functions/_shared/instances/myprofessionalme';

const DEFAULTS: Record<string, string | undefined> = { INSTANCE_ORG_PHRASE: mpm.orgPhrase, INSTANCE_APP_NAME: mpm.appName };
let env: Record<string, string | undefined> = { ...DEFAULTS };

export function installDenoEnv() { (globalThis as { Deno?: unknown }).Deno = { env: { get: (key: string) => env[key] } }; }
export const setDenoEnv = (values: Record<string, string | undefined>) => { env = { ...env, ...values }; };
export const resetDenoEnv = () => { env = { ...DEFAULTS }; };
